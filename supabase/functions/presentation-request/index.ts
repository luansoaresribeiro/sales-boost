// Pedido de apresentação comercial em vídeo (dono, 06/12): questionário grátis → fila que o dono aprova → vídeo entregue
// no painel. Sem IA e sem custo aqui: o vídeo é produzido fora, com aprovação de gasto do dono para cada um.
// Regras puras (perguntas, validação, estados): _shared/presentationForm.ts.
//
// CONTRATO (JWT obrigatório):
//  Cliente
//   · get                    → {request | null, company: {id, business_name} | null}. Só lê.
//   · submit {answers}       → {request}. Valida as respostas; cria a empresa se a conta ainda não tem (sem diagnóstico, sem
//                              trial); grava o pedido 'submitted'. Já existe pedido aberto: atualiza as respostas se ainda
//                              está 'submitted' (409 locked se já foi aprovado). Imagens só da pasta da própria conta.
//                              Avisa o dono por e-mail (melhor esforço; nada vai ao cliente).
//  Dono (user_roles.role = owner)
//   · list {status?}         → {requests: [...com nome e e-mail da conta]}
//   · set_status {id, status, note?} → transições de canTransition (aprovar, produzir, recusar).
//   · deliver {id, video_url} → só https; status delivered.
// Erros: 401 · 403 · 404 · 400 invalid (com `fields`) · 409 locked | bad_transition · 500.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { canTransition, clientCanEdit, deliveryUrlOk, isOpen, type RequestStatus, REQUEST_STATUSES, validateAnswers } from '../_shared/presentationForm.ts'
import { sendOwnerEmail } from '../_shared/ownerEmail.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, error: string, status: number, extra: Record<string, unknown> = {}) => json({ error, code, ...extra }, status)
const COLS = 'id, company_id, answers, status, video_url, owner_note, approved_at, delivered_at, declined_at, created_at, updated_at'
const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const bearer = req.headers.get('Authorization') ?? ''
    if (!bearer) return err('unauthorized', 'Unauthorized', 401)
    const { data: { user } } = await createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: bearer } } }).auth.getUser()
    if (!user) return err('unauthorized', 'Unauthorized', 401)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? '')

    // ── Dono ───────────────────────────────────────────────────────────────────────────────────────────────
    if (['list', 'set_status', 'deliver'].includes(action)) {
      const { data: roleRow } = await admin.from('user_roles').select('role').eq('email', user.email!).maybeSingle()
      if (roleRow?.role !== 'owner') return err('forbidden', 'Forbidden', 403)
      if (action === 'list') {
        let q = admin.from('presentation_requests').select(`${COLS}, user_id, companies(business_name, contact_email)`).order('created_at', { ascending: false }).limit(200)
        if (typeof body.status === 'string' && REQUEST_STATUSES.includes(body.status as RequestStatus)) q = q.eq('status', body.status)
        const { data, error } = await q
        if (error) throw error
        return json({ ok: true, requests: data ?? [] })
      }
      if (!isUuid(body.id)) return err('bad_request', 'Pedido inválido.', 400)
      const { data: cur } = await admin.from('presentation_requests').select('id, status').eq('id', body.id).maybeSingle()
      if (!cur) return err('not_found', 'Pedido não encontrado.', 404)
      const from = cur.status as RequestStatus
      const to: RequestStatus = action === 'deliver' ? 'delivered' : (body.status as RequestStatus)
      if (!canTransition(from, to)) return err('bad_transition', `Não dá para ir de "${from}" para "${to}".`, 409)
      const now = new Date().toISOString()
      const patch: Record<string, unknown> = { status: to, updated_at: now }
      if (typeof body.note === 'string') patch.owner_note = body.note.trim().slice(0, 600) || null
      if (to === 'approved') patch.approved_at = now
      if (to === 'declined') patch.declined_at = now
      if (to === 'delivered') {
        if (!deliveryUrlOk(body.video_url)) return err('bad_request', 'Cole um link https do vídeo.', 400)
        patch.video_url = body.video_url; patch.delivered_at = now
      }
      // Condicional no status atual: duas mudanças ao mesmo tempo não passam por cima uma da outra.
      const { data: row, error } = await admin.from('presentation_requests').update(patch).eq('id', cur.id).eq('status', from).select(COLS).maybeSingle()
      if (error) throw error
      if (!row) return err('bad_transition', 'O pedido mudou enquanto isso. Atualize a lista.', 409)
      return json({ ok: true, request: row })
    }

    // ── Cliente ────────────────────────────────────────────────────────────────────────────────────────────
    const { data: company } = await admin.from('companies').select('id, business_name, language').eq('user_id', user.id).maybeSingle()
    const latest = async (companyId: string) => (await admin.from('presentation_requests').select(COLS).eq('company_id', companyId).order('created_at', { ascending: false }).limit(1).maybeSingle()).data

    if (action === 'get') return json({ ok: true, company: company ? { id: company.id, business_name: company.business_name } : null, request: company ? await latest(company.id) : null })

    if (action !== 'submit') return err('bad_request', 'Ação desconhecida.', 400)
    const assetPrefix = `${url}/storage/v1/object/public/post-images/references/pedido/${user.id}/`
    const { answers, errors } = validateAnswers(body.answers, assetPrefix)
    if (Object.keys(errors).length) return err('invalid', 'Confira os campos marcados.', 400, { fields: errors })

    let companyId = company?.id as string | undefined
    if (!companyId) {
      const lang = answers.video_language === 'en' ? 'en' : 'pt'
      const { data: created, error: cErr } = await admin.from('companies').insert({
        user_id: user.id, business_name: answers.business_name, business_type: answers.segment ?? null, city: answers.city ?? null,
        website_url: answers.website ?? null, contact_email: user.email ?? null, business_description: answers.offer ?? null,
        ideal_customer: answers.audience ?? null, profile_type: 'profissional', plan: 'free',
      }).select('id').single()
      if (cErr || !created) throw cErr ?? new Error('empresa não criada')
      companyId = created.id as string
      await admin.from('companies').update({ language: lang }).eq('id', companyId)
    }

    const open = await latest(companyId)
    let row
    if (open && isOpen(open.status as RequestStatus)) {
      if (!clientCanEdit(open.status as RequestStatus)) return err('locked', 'Seu pedido já está em produção. Fale com a gente para mudar algo.', 409)
      const { data, error } = await admin.from('presentation_requests').update({ answers, updated_at: new Date().toISOString() }).eq('id', open.id).eq('status', 'submitted').select(COLS).maybeSingle()
      if (error) throw error
      if (!data) return err('locked', 'Seu pedido acabou de entrar em análise. Atualize a página.', 409)
      row = data
    } else {
      const { data, error } = await admin.from('presentation_requests').insert({ company_id: companyId, user_id: user.id, answers }).select(COLS).single()
      if (error) {
        if (String(error.code) === '23505') return json({ ok: true, request: await latest(companyId) })
        throw error
      }
      row = data
      // Aviso ao dono (só para ele; nada é enviado ao cliente).
      await sendOwnerEmail(admin, `Novo pedido de apresentação: ${String(answers.business_name)}`,
        `${String(answers.business_name)} (${String(answers.segment ?? '')}) pediu uma apresentação comercial.\nObjetivo: ${String(answers.goal ?? '')}\nVeja em getsaleboost.com/owner/pedidos`).catch(() => null)
    }
    return json({ ok: true, request: row })
  } catch (e) {
    console.error('presentation-request', e)
    return err('internal', 'Não consegui salvar agora. Tente de novo.', 500)
  }
})
