// Produção do tour virtual — só o DONO (dono, 08/12 (3); docs/TOUR-INTAKE.md §5). Pega o roteiro travado (tour_scenes),
// cria uma linha em video_tours por PARTE e deixa o motor que já existe trabalhar: a rotina de 5 em 5 min (item-videos tick)
// manda cada cena ao Higgsfield, acompanha e, com todas prontas, o estúdio monta o vídeo vertical. Nenhum cron novo.
// AQUI NADA É ENVIADO AO HIGGSFIELD: o gasto começa no próximo tick, depois do "Produzir" do dono, dentro do teto dele.
// actions:
//  - list: tours prontos para produzir ou em produção, com partes, cenas (situação, tentativas, erro), gasto e vídeos.
//  - produce {project_id, budget_usd, test?}: trava "ready/paid → producing" (uma vez só), confere o teto contra a estimativa,
//    cria as partes. Sem pagamento ainda (P3): só com test=true, para conta de teste.
//  - redo {project_id, part, scene}: reabre só a cena que falhou, se couber no teto; as prontas não são geradas de novo.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { canRedo, type Clip, estimateUsd, partState, partToClips, PART_PATH_PREFIX, projectState, redoClip, type SceneRow, spentUsd } from '../_shared/tourProduction.ts'
import { hfHeaders } from '../_shared/tourEngine.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, message: string, status = 400) => json({ ok: false, code, error: message }, status)
const LIGA = '7c7428cd-dd1d-4d82-aa37-70b0b78beafd' // Liga dos Sonhos: nunca tocar nem ler
const UUID = /^[0-9a-f-]{36}$/i
const MAX_BUDGET = 60
// deno-lint-ignore no-explicit-any
type Admin = any
interface PartRef { part: number; label: string; video_tour_id: string }
interface VRow { id: string; status: string; clips: Clip[]; video_path: string | null; error: string | null; updated_at: string }

async function partsOf(admin: Admin, refs: PartRef[]): Promise<Map<string, VRow>> {
  if (!refs.length) return new Map()
  const { data } = await admin.from('video_tours').select('id, status, clips, video_path, error, updated_at').in('id', refs.map(r => r.video_tour_id))
  return new Map(((data ?? []) as VRow[]).map(r => [r.id, r]))
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: { user } } = await createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }).auth.getUser()
    if (!user) return err('unauthorized', 'Unauthorized', 401)
    const { data: role } = await admin.from('user_roles').select('role').eq('email', user.email!).maybeSingle()
    if (role?.role !== 'owner') return err('forbidden', 'Forbidden', 403)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? '')
    const publicVideo = (p: string) => admin.storage.from('videos').getPublicUrl(p).data.publicUrl

    if (action === 'list') {
      const { data: projects, error } = await admin.from('tour_projects')
        .select('id, company_id, item_id, status, version, config_version, overview, budget_usd, redo_usd, parts, is_test, producing_at, updated_at, companies(business_name)')
        .neq('company_id', LIGA).in('status', ['ready', 'paid', 'producing', 'review', 'delivered']).order('updated_at', { ascending: false }).limit(50)
      if (error) throw error
      const out = []
      for (const p of projects ?? []) {
        const { data: scenes } = await admin.from('tour_scenes').select('position, part, kind, room_id, to_room_id, seconds, brief').eq('project_id', p.id).eq('config_version', p.config_version).order('position')
        const { data: rooms } = await admin.from('tour_rooms').select('id, name').eq('project_id', p.id)
        const rows = await partsOf(admin, p.parts as PartRef[])
        const parts = (p.parts as PartRef[]).map(ref => {
          const v = rows.get(ref.video_tour_id)
          const clips = (v?.clips ?? []) as Clip[]
          return { ...ref, status: v?.status ?? 'missing', state: v ? partState(v.status, clips) : 'falhou', error: v?.error ?? null, video_url: v?.video_path ? publicVideo(v.video_path) : null,
            clips: clips.map(c => ({ scene: c.scene, status: c.status, attempts: c.attempts, error: c.error ?? null, seconds: c.seconds })), spent: spentUsd(clips) }
        })
        const st = parts.length ? projectState(parts.map(x => x.state as never)) : null
        // Todas as partes prontas: o tour vai para a revisão do dono (entrega ao cliente é a etapa seguinte).
        if (st === 'review' && p.status === 'producing') { await admin.from('tour_projects').update({ status: 'review', updated_at: new Date().toISOString() }).eq('id', p.id).eq('status', 'producing'); p.status = 'review' }
        const seconds = (scenes ?? []).reduce((s: number, x: { seconds: number }) => s + x.seconds, 0)
        out.push({ ...p, company: (p as { companies?: { business_name?: string } }).companies?.business_name ?? '', scenes: scenes ?? [], rooms: rooms ?? [], parts,
          seconds, estimate_usd: estimateUsd(seconds), spent_usd: Math.round((parts.reduce((s, x) => s + x.spent, 0) + Number(p.redo_usd ?? 0)) * 100) / 100,
          state: st ?? p.status })
      }
      return json({ ok: true, projects: out, engine_ready: !!hfHeaders() })
    }

    const projectId = String(body.project_id ?? '')
    if (!UUID.test(projectId)) return err('bad_project', 'Tour inválido.')
    const { data: p } = await admin.from('tour_projects').select('id, company_id, item_id, status, version, config_version, overview, budget_usd, redo_usd, parts, is_test').eq('id', projectId).neq('company_id', LIGA).maybeSingle()
    if (!p) return err('not_found', 'Tour não encontrado.', 404)

    if (action === 'produce') {
      if (!hfHeaders()) return err('engine', 'O motor de vídeo está sem a chave do Higgsfield configurada.', 503)
      const test = body.test === true
      if (p.status !== 'paid' && !(test && p.status === 'ready')) return err('bad_status', p.status === 'ready' ? 'Este tour ainda não foi pago. Só dá para produzir como teste.' : 'Este tour já está em produção ou não está pronto.', 409)
      if (p.config_version !== p.version) return err('stale', 'O roteiro mudou depois de travado. Peça ao cliente para gerar o roteiro de novo.', 409)
      const budget = Number(body.budget_usd)
      if (!Number.isFinite(budget) || budget <= 0 || budget > MAX_BUDGET) return err('bad_budget', `Informe um teto entre US$ 1 e US$ ${MAX_BUDGET}.`)
      const { data: scenes } = await admin.from('tour_scenes').select('position, part, kind, seconds, start_photo_url, end_photo_url, brief').eq('project_id', p.id).eq('config_version', p.config_version).order('position')
      const list = (scenes ?? []) as SceneRow[]
      if (!list.length) return err('no_script', 'Sem roteiro travado.', 409)
      const est = estimateUsd(list.reduce((s, x) => s + x.seconds, 0))
      if (est > budget) return err('budget', `A estimativa (US$ ${est.toFixed(2)}) passa do teto (US$ ${budget.toFixed(2)}).`)
      // Trava: só uma chamada passa de ready/paid para producing (duas abas não criam partes em dobro).
      const { data: claimed } = await admin.from('tour_projects').update({ status: 'producing', budget_usd: budget, is_test: test, producing_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', p.id).eq('status', p.status).eq('version', p.version).select('id').maybeSingle()
      if (!claimed) return err('busy', 'Este tour acabou de ser enviado para produção.', 409)
      const nParts = Math.max(...list.map(s => s.part))
      const refs: PartRef[] = []
      try {
        for (let part = 1; part <= nParts; part++) {
          const mine = list.filter(s => s.part === part)
          if (!mine.length) continue
          const { photos, clips, seconds } = partToClips(mine)
          const label = nParts > 1 ? `Tour virtual — parte ${part} de ${nParts}` : 'Tour virtual'
          const { data: v, error } = await admin.from('video_tours').insert({
            company_id: p.company_id, kind: 'plan', item_id: p.item_id, status: 'generating', photos, clips,
            plan: { kind: 'tour', label, tour_project_id: p.id, part, source: 'tour-intake' }, cost_usd: estimateUsd(seconds),
          }).select('id').single()
          if (error) throw error
          refs.push({ part, label, video_tour_id: v.id })
        }
      } catch (e) {
        // Nada foi enviado ao Higgsfield ainda (isso só acontece no tick): desfaz as partes criadas e devolve o tour.
        if (refs.length) await admin.from('video_tours').update({ status: 'failed', error: 'cancelado: falha ao criar as partes' }).in('id', refs.map(r => r.video_tour_id))
        await admin.from('tour_projects').update({ status: p.status, parts: [] }).eq('id', p.id)
        throw e
      }
      await admin.from('tour_projects').update({ parts: refs }).eq('id', p.id)
      return json({ ok: true, parts: refs, estimate_usd: est, path_prefix: PART_PATH_PREFIX })
    }

    if (action === 'redo') {
      const part = Number(body.part), scene = Number(body.scene)
      const ref = (p.parts as PartRef[]).find(r => r.part === part)
      if (!ref) return err('bad_part', 'Parte não encontrada.')
      const rows = await partsOf(admin, p.parts as PartRef[])
      const v = rows.get(ref.video_tour_id)
      if (!v) return err('bad_part', 'Parte não encontrada.')
      const i = v.clips.findIndex(c => c.scene === scene)
      const spent = [...rows.values()].reduce((s, r) => s + spentUsd(r.clips), 0) + Number(p.redo_usd ?? 0)
      const can = canRedo(v.status, v.clips, i, spent, Number(p.budget_usd ?? 0))
      if (!can.ok) return err('cannot', can.why ?? 'Não dá para refazer.', 409)
      const prevCost = v.clips[i].job_ref ? estimateUsd(Number(v.clips[i].seconds) || 0) : 0
      // Condicional no updated_at: duas tentativas ao mesmo tempo não reabrem a cena duas vezes.
      const { data: got } = await admin.from('video_tours').update({ clips: redoClip(v.clips, i), status: 'generating', error: null, updated_at: new Date().toISOString() })
        .eq('id', v.id).eq('updated_at', v.updated_at).select('id').maybeSingle()
      if (!got) return err('busy', 'A parte mudou agora há pouco. Atualize e tente de novo.', 409)
      if (prevCost) await admin.from('tour_projects').update({ redo_usd: Math.round((Number(p.redo_usd ?? 0) + prevCost) * 100) / 100, status: 'producing' }).eq('id', p.id)
      return json({ ok: true })
    }

    return err('bad_action', 'Ação desconhecida.')
  } catch (e) {
    console.log('[tour-produce]', e instanceof Error ? e.message : String(e))
    return err('server', 'Não consegui agora. Tente de novo em instantes.', 500)
  }
})
