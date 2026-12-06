// Biblioteca do motion (dono, 07/12): estilos, storyboards e elementos visuais. Só o dono (user_roles.role = owner).
// Regras puras: _shared/motionLibrary.ts. Nada é apagado: item fora de uso vai para "arquivado".
//
// CONTRATO (dono)
//  · list                         → {items}
//  · save {id?, item}             → cria ou atualiza (valida; storyboard passa pela checagem de cenas e da regra de ouro)
//  · status {id, to}              → rascunho · proposto · aprovado · arquivado (só as mudanças permitidas)
// Erros: 400 invalid (com `fields`) · 401 · 403 · 404 · 409 bad_status · 500.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { canMove, type LibStatus, validateItem } from '../_shared/motionLibrary.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, error: string, status: number, extra: Record<string, unknown> = {}) => json({ error, code, ...extra }, status)
const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v)
const COLS = 'id, kind, name, style_key, video_type, status, data, media_url, preview_url, tags, credits, request_id, created_by, created_at, updated_at'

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
      const { data, error } = await admin.from('motion_library').select(COLS).order('updated_at', { ascending: false }).limit(1000)
      if (error) throw error
      return json({ ok: true, items: data ?? [] })
    }
    if (action === 'save') {
      const { item, errors } = validateItem(body.item)
      if (!item) return err('invalid', 'Confira os campos.', 400, { fields: errors })
      const now = new Date().toISOString()
      if (body.id !== undefined) {
        if (!isUuid(body.id)) return err('bad_request', 'Item inválido.', 400)
        const { data, error } = await admin.from('motion_library').update({ ...item, updated_at: now }).eq('id', body.id).select(COLS).maybeSingle()
        if (error) throw error
        if (!data) return err('not_found', 'Item não encontrado.', 404)
        return json({ ok: true, item: data })
      }
      const { data, error } = await admin.from('motion_library').insert({ ...item, created_by: user.email }).select(COLS).single()
      if (error) throw error
      return json({ ok: true, item: data })
    }
    if (action === 'status') {
      if (!isUuid(body.id)) return err('bad_request', 'Item inválido.', 400)
      const to = String(body.to) as LibStatus
      const { data: cur } = await admin.from('motion_library').select('status').eq('id', body.id).maybeSingle()
      if (!cur) return err('not_found', 'Item não encontrado.', 404)
      if (!canMove(cur.status as LibStatus, to)) return err('bad_status', 'Essa mudança não é permitida.', 409)
      const { data, error } = await admin.from('motion_library').update({ status: to, updated_at: new Date().toISOString() }).eq('id', body.id).eq('status', cur.status).select(COLS).maybeSingle()
      if (error) throw error
      if (!data) return err('bad_status', 'O item mudou enquanto isso. Atualize.', 409)
      return json({ ok: true, item: data })
    }
    return err('bad_request', 'Ação desconhecida.', 400)
  } catch (e) {
    console.error('motion-library', e instanceof Error ? e.message : e)
    return err('server', 'Erro no servidor.', 500)
  }
})
