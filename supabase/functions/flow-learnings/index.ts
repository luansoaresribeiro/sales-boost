// Aprendizado dos testes (dono, 09/12 (6)). Só o dono (user_roles.role = owner). Regras puras: _shared/flowLearning.ts.
// O agente grava testes e aprendizados direto no banco (flow_tests, flow_learnings, status "proposto"); aqui o dono lê e
// decide. Nada é apagado.
//
// CONTRATO (dono)
//  · list                      → {tests, learnings}
//  · decide {id, to}           → proposto → confirmado | descartado; confirmado/descartado → proposto (desfazer)
// Erros: 400 invalid · 401 · 403 · 404 · 409 bad_status · 500.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { canDecide, type LearningStatus } from '../_shared/flowLearning.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, error: string, status: number) => json({ error, code }, status)
const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v)
const STATUSES: LearningStatus[] = ['proposto', 'confirmado', 'descartado']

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

    if (action === 'list') {
      const [t, l] = await Promise.all([
        admin.from('flow_tests').select('id, family, video_type, scene, title, request, result_url, credits, verdict, analysis, scores, created_at').order('created_at', { ascending: false }).limit(500),
        admin.from('flow_learnings').select('id, family, video_type, kind, rule, why, test_id, status, decided_at, created_at').order('created_at', { ascending: false }).limit(1000),
      ])
      if (t.error) throw t.error
      if (l.error) throw l.error
      return json({ ok: true, tests: t.data ?? [], learnings: l.data ?? [] })
    }
    if (action === 'decide') {
      const to = body.to as LearningStatus
      if (!isUuid(body.id) || !STATUSES.includes(to)) return err('invalid', 'Pedido inválido', 400)
      const { data: cur, error } = await admin.from('flow_learnings').select('status').eq('id', body.id).maybeSingle()
      if (error) throw error
      if (!cur) return err('not_found', 'Não encontrado', 404)
      if (!canDecide(cur.status as LearningStatus, to)) return err('bad_status', 'Mudança não permitida', 409)
      const { error: e2 } = await admin.from('flow_learnings').update({ status: to, decided_at: to === 'proposto' ? null : new Date().toISOString() }).eq('id', body.id).eq('status', cur.status)
      if (e2) throw e2
      return json({ ok: true })
    }
    return err('invalid', 'Ação desconhecida', 400)
  } catch (e) {
    console.error('flow-learnings', e)
    return err('server', 'Erro no servidor', 500)
  }
})
