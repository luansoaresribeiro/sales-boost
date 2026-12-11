// Motor do vídeo do produto ligado ao Higgsfield (dono, 11/12 (20)). O estado do motor (src/lib/showcaseEngine.ts) fica
// no pedido (presentation_requests.engine). NADA é enviado sem a autorização do dono no pedido (engine_spend_ok) e tudo
// que gasta passa pelo livro (reserva ligada ao pedido, teto do dia e total) — e pelo teto de US$ 8 do motor.
// Quem chama:
//  - o DONO (login): get {request_id} · authorize {request_id} (libera o gasto até o teto) · revoke {request_id}
//  - o AGENTE (senha interna, x-bench-token): start {request_id} · tick {request_id} (consulta o que foi enviado e envia o
//    próximo, até 2 de cada vez) · gate {request_id, event} (portões A/B/C, com o que o agente viu nos quadros)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { advance, type EngineEvent, type EngineState, jobInput, nextJobs, type SceneChoice, SCENE_SETTINGS, startOrder } from '../_shared/showcaseEngine.ts'
import type { PlannedFilm } from '../_shared/showcaseVariety.ts'
import { agentAllowed, estimate, pollReservation, submitJob } from '../_shared/higgsfieldApi.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-bench-token' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
interface Stored { v: 1; product_id: string; state: EngineState; res: Record<string, string> }
// deno-lint-ignore no-explicit-any
type Admin = any

const seedOf = (id: string) => parseInt(id.replace(/-/g, '').slice(0, 7), 16) % 100000

async function save(admin: Admin, id: string, e: Stored) {
  const { error } = await admin.from('presentation_requests').update({ engine: e, engine_updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const url = Deno.env.get('SUPABASE_URL')!
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? '')
    const id = String(body.request_id ?? '')
    if (!UUID.test(id)) return json({ ok: false, error: 'pedido' }, 400)
    const isAgent = await agentAllowed(admin, req)
    if (!isAgent) {
      const auth = req.headers.get('Authorization')
      const { data: { user } } = auth ? await createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } }).auth.getUser() : { data: { user: null } }
      if (!user) return json({ ok: false, error: 'Unauthorized' }, 401)
      const { data: role } = await admin.from('user_roles').select('role').eq('email', user.email!).maybeSingle()
      if (role?.role !== 'owner') return json({ ok: false, error: 'Forbidden' }, 403)
      if (!['get', 'authorize', 'revoke'].includes(action)) return json({ ok: false, error: 'só o agente' }, 403)
    }
    const { data: r } = await admin.from('presentation_requests').select('id, company_id, answers, status, paid_at, engine, engine_spend_ok').eq('id', id).maybeSingle()
    if (!r) return json({ ok: false, error: 'pedido não encontrado' }, 404)
    const e = r.engine as Stored | null

    if (action === 'get') return json({ ok: true, engine: e?.state ?? null, spend_ok: r.engine_spend_ok })
    if (action === 'authorize' || action === 'revoke') {
      if (!e) return json({ ok: false, error: 'o motor ainda não montou a ficha deste pedido' }, 409)
      await admin.from('presentation_requests').update({ engine_spend_ok: action === 'authorize', engine_updated_at: new Date().toISOString() }).eq('id', id)
      return json({ ok: true, spend_ok: action === 'authorize' })
    }

    if (action === 'start') {
      if (e) return json({ ok: false, error: 'o motor já começou este pedido' }, 409)
      const a = (r.answers ?? {}) as Record<string, unknown>
      const pid = String(a.product_id ?? '')
      if (!UUID.test(pid)) return json({ ok: false, error: 'pedido sem produto do cadastro' }, 400)
      const { data: p } = await admin.from('company_products').select('id, name, specs, summary, photos, kind, material, applications').eq('id', pid).eq('company_id', r.company_id).maybeSingle()
      if (!p) return json({ ok: false, error: 'produto de outra conta ou apagado' }, 400)
      const scene = (Object.keys(SCENE_SETTINGS).includes(String(a.scene)) ? a.scene : 'auto') as SceneChoice
      // Memória da variedade: filmes anteriores do mesmo produto nesta conta.
      const { data: prev } = await admin.from('presentation_requests').select('engine').eq('company_id', r.company_id).neq('id', id).not('engine', 'is', null)
      const history: PlannedFilm[] = ((prev ?? []) as { engine: Stored }[]).filter(x => x.engine?.product_id === pid && x.engine.state.plan)
        .map(x => ({ approach: x.engine.state.plan!.brief.approach, shots: x.engine.state.plan!.shots, look: x.engine.state.plan!.brief.look }))
      const state = startOrder({ id, seed: seedOf(id), product: { name: p.name, specs: [p.summary, p.specs].filter(Boolean).join(' — ') || undefined, photos: (p.photos ?? []) as { url: string; role: string }[], kind: p.kind === 'material' ? 'material' : 'peca', material: p.material ?? undefined, applications: (p.applications ?? []) as string[] }, scene, history, envs: Array.isArray(a.applications) ? (a.applications as string[]) : [] })
      const stored: Stored = { v: 1, product_id: pid, state, res: {} }
      await save(admin, id, stored)
      return json({ ok: true, engine: state })
    }
    if (!e) return json({ ok: false, error: 'o motor ainda não começou este pedido' }, 409)

    if (action === 'gate') {
      const ev = body.event as EngineEvent
      if (!ev || !['portao_a', 'portao_b', 'portao_c'].includes(ev.type)) return json({ ok: false, error: 'evento' }, 400)
      e.state = advance(e.state, ev)
      await save(admin, id, e)
      return json({ ok: true, engine: e.state })
    }

    if (action === 'tick') {
      // 1) o que já foi enviado: pronto → guarda e avança; falhou → conta a tentativa.
      for (const j of e.state.jobs.filter(x => x.status === 'enviado')) {
        const rid = e.res[j.id]
        if (!rid) continue
        const p = await pollReservation(admin, rid, `engine/${id}`)
        if (p.state === 'concluido' && p.url) e.state = advance(e.state, { type: 'pronto', job: j.id, url: p.url })
        else if (p.state === 'falhou' || (p.state === 'concluido' && !p.url)) e.state = advance(e.state, { type: 'falhou', job: j.id, error: 'o provedor não entregou' })
      }
      // 2) envia o próximo — só com a autorização do dono.
      const sent: string[] = []
      if (r.engine_spend_ok) {
        for (const j of nextJobs(e.state)) {
          const input = jobInput(e.state, j)
          const usd = estimate(j.model, Number(input.duration ?? 0), false)
          if (usd === null || usd > j.usd + 1e-9) { e.state = { ...e.state, stage: 'segura', hold: `preço de ${j.model} diferente da tabela do motor`, log: [...e.state.log, `segura: preço de ${j.id}`] }; break }
          const out = await submitJob(admin, { model: j.model, input, usd, purpose: `vídeo do produto · ${j.id}`, company: r.company_id, orderId: id })
          if (!out.ok) { if (out.status === 429) break; e.state = { ...e.state, stage: 'segura', hold: `envio de ${j.id}: ${out.error}`, log: [...e.state.log, `segura: envio de ${j.id}`] }; break }
          e.res[j.id] = out.rid
          e.state = advance(e.state, { type: 'enviado', job: j.id })
          sent.push(j.id)
        }
      }
      await save(admin, id, e)
      return json({ ok: true, engine: e.state, sent, spend_ok: r.engine_spend_ok })
    }
    return json({ ok: false, error: 'ação desconhecida' }, 400)
  } catch (err) {
    return json({ ok: false, error: err instanceof Error ? err.message : String(err) }, 500)
  }
})
