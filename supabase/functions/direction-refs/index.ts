// Referências por direção visual (dono, 09/12 (7)). Só o dono (user_roles.role = owner). Regras: _shared/visualDirections.ts.
// O agente grava as referências direto no banco (direction_refs, status "proposto"); aqui o dono lê e aprova.
//
// CONTRATO (dono)
//  · list                      → {refs}
//  · decide {id, to}           → proposto → aprovado | descartado; aprovado/descartado → proposto (desfazer)
// Erros: 400 invalid · 401 · 403 · 404 · 409 bad_status · 500.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { canDecideRef, type RefStatus } from '../_shared/visualDirections.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, error: string, status: number) => json({ error, code }, status)
const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v)
const STATUSES: RefStatus[] = ['proposto', 'aprovado', 'descartado']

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
      const { data, error } = await admin.from('direction_refs').select('id, direction, ref_type, url, note, status, created_at').order('created_at', { ascending: false }).limit(1000)
      if (error) throw error
      return json({ ok: true, refs: data ?? [] })
    }
    if (action === 'decide') {
      const to = body.to as RefStatus
      if (!isUuid(body.id) || !STATUSES.includes(to)) return err('invalid', 'Pedido inválido', 400)
      const { data: cur, error } = await admin.from('direction_refs').select('status').eq('id', body.id).maybeSingle()
      if (error) throw error
      if (!cur) return err('not_found', 'Não encontrado', 404)
      if (!canDecideRef(cur.status as RefStatus, to)) return err('bad_status', 'Mudança não permitida', 409)
      const { error: e2 } = await admin.from('direction_refs').update({ status: to, decided_at: to === 'proposto' ? null : new Date().toISOString() }).eq('id', body.id).eq('status', cur.status)
      if (e2) throw e2
      return json({ ok: true })
    }
    return err('invalid', 'Ação desconhecida', 400)
  } catch (e) {
    console.error('direction-refs', e)
    return err('server', 'Erro no servidor', 500)
  }
})
