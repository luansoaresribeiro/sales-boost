// Jornada da apresentação comercial em vídeo — fase 1 (dono, 06/12). Regras puras: _shared/presentationFlow.ts (pacotes,
// etapas, prazo, cadastro, e-mails) e _shared/presentationForm.ts (perguntas do briefing). Operações: _shared/presentationOps.ts.
//
// CONTRATO
//  Público (chave anônima no Authorization, sem login)
//   · start {name, email, whatsapp, company, package, website_hp?, origin?, lang?}
//       Conta nova → cria a conta (sem senha), a empresa e o pedido 'started'; manda o e-mail "Sua solicitação foi iniciada"
//       (com link de acesso) e devolve {status:'ready', token_hash} para a tela entrar na hora.
//       E-mail que já tem conta → só manda o link de acesso por e-mail e devolve {status:'check_email'} (ninguém entra na
//       conta de outra pessoa). Limite: 5 cadastros por hora por rede; campo invisível contra robô.
//  Cliente (login)
//   · get                         → {company, request}
//   · save {answers, package?}    → salva o rascunho (respostas limpas, sem exigir obrigatórios). Só até pagar.
//   · submit {answers}            → briefing completo (valida tudo) → 'briefing_done'.
//   · checkout {package}          → sessão de pagamento do Stripe (preço do pacote, definido aqui); devolve {url}.
//  Dono (user_roles.role = owner)
//   · list                        → {requests, events} para o CRM e a Produção
//   · stage {id, to, video_url?, note?} → 'in_production' · 'delivered' (com link https; e-mail ao cliente) · 'cancelled'
//   · note {id, text}             → anotação no histórico
//   · step {id, step}             → passo da linha de produção (storyboard · storyboard_review · production · quality ·
//                                   final_review). Pedido pago que recebe o 1º passo entra em produção junto.
//   · job {id, job}               → registra um pedido ao Higgsfield/Claude (passo, ferramenta, cena, ref, créditos, link)
//   · job_update {job_id, job}    → muda situação, créditos, link ou nota de um pedido
// Erros: 400 invalid (com `fields`) · 401 · 403 · 404 · 409 locked|bad_stage · 429 rate · 500.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14?target=deno'
import { clientCanEditBriefing, isOpenStage, ownerCan, type PackageKey, PACKAGE_KEYS, PACKAGES, type Stage, validateStart } from '../_shared/presentationFlow.ts'
import { deliveryUrlOk, validateAnswers } from '../_shared/presentationForm.ts'
import { isProdStep, STEP_INFO, stepAllowed, validateJob } from '../_shared/motionProduction.ts'
import { journeyEmail, logEvent, sendClientEmail, siteUrl } from '../_shared/presentationOps.ts'
import { sendOwnerEmail } from '../_shared/ownerEmail.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, error: string, status: number, extra: Record<string, unknown> = {}) => json({ error, code, ...extra }, status)
const COLS = 'id, company_id, user_id, answers, status, package, price_cents, contact_name, contact_email, contact_whatsapp, video_url, owner_note, paid_at, due_at, in_production_at, delivered_at, cancelled_at, production_step, created_at, updated_at'
const isUuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v)
// deno-lint-ignore no-explicit-any
type Admin = any

async function sha(s: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 32)
}

/** Link de acesso por e-mail (sem senha). Devolve o link do e-mail e o token para entrar na hora (só usado em conta nova). */
async function accessLink(admin: Admin, email: string): Promise<{ link: string; tokenHash: string } | null> {
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email, options: { redirectTo: `${siteUrl()}/comecar` } })
  if (error || !data?.properties?.action_link) { console.error('accessLink', error?.message); return null }
  return { link: data.properties.action_link, tokenHash: data.properties.hashed_token }
}

async function start(admin: Admin, req: Request, body: Record<string, unknown>) {
  const { data, errors } = validateStart(body)
  if (errors._bot) return json({ ok: true, status: 'check_email' }) // robô: finge que deu certo, não cria nada
  if (!data) return err('invalid', 'Confira os campos marcados.', 400, { fields: errors })
  const lang = body.lang === 'en' ? 'en' : 'pt'
  const ipHash = await sha(`${req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'x'}|sb`)
  const hourAgo = new Date(Date.now() - 3600_000).toISOString()
  const { count } = await admin.from('presentation_requests').select('id', { count: 'exact', head: true }).eq('origin->>ip_hash', ipHash).gte('created_at', hourAgo)
  if ((count ?? 0) >= 5) return err('rate', 'Muitos cadastros seguidos. Tente de novo em uma hora.', 429)

  const created = await admin.auth.admin.createUser({ email: data.email, email_confirm: true, user_metadata: { name: data.name, whatsapp: data.whatsapp } })
  if (created.error || !created.data?.user) {
    // Já tem conta: só o link de acesso por e-mail (nunca entra direto na conta de outra pessoa).
    const l = await accessLink(admin, data.email)
    if (l) {
      const subject = lang === 'en' ? 'Your Sales Boost access link' : 'Seu link de acesso à Sales Boost'
      const text = lang === 'en' ? `Hi ${data.name.split(' ')[0]},\n\nUse this link to continue your request:\n${l.link}\n\nSales Boost` : `Olá, ${data.name.split(' ')[0]}!\n\nUse este link para continuar sua solicitação:\n${l.link}\n\nSales Boost`
      const r = await sendClientEmail(data.email, subject, text)
      if (!r.ok) console.error('start: e-mail de acesso não enviado', r.reason)
    }
    return json({ ok: true, status: 'check_email' })
  }
  const userId = created.data.user.id
  const { data: co, error: cErr } = await admin.from('companies').insert({
    user_id: userId, business_name: data.company, contact_email: data.email, phone: data.whatsapp, profile_type: 'profissional', plan: 'free',
  }).select('id').single()
  if (cErr || !co) throw cErr ?? new Error('empresa não criada')
  await admin.from('companies').update({ language: lang }).eq('id', co.id)
  const origin = { ip_hash: ipHash, ...(body.origin && typeof body.origin === 'object' ? Object.fromEntries(Object.entries(body.origin as Record<string, unknown>).filter(([k, v]) => /^[a-z_]{1,30}$/.test(k) && typeof v === 'string').map(([k, v]) => [k, (v as string).slice(0, 200)])) : {}) }
  const { data: row, error: rErr } = await admin.from('presentation_requests').insert({
    company_id: co.id, user_id: userId, status: 'started', answers: { business_name: data.company }, package: data.package, price_cents: PACKAGES[data.package].cents,
    contact_name: data.name, contact_email: data.email, contact_whatsapp: data.whatsapp, origin,
  }).select(COLS).single()
  if (rErr || !row) throw rErr ?? new Error('pedido não criado')
  await logEvent(admin, row.id, co.id, 'stage', { to: 'started', by: 'cliente', package: data.package })
  const l = await accessLink(admin, data.email)
  await journeyEmail(admin, row, 'started', lang, { link: l?.link ?? `${siteUrl()}/login` })
  await sendOwnerEmail(admin, `🆕 Novo contato: ${data.company}`, `${data.name} (${data.company}) começou um pedido de vídeo de ${data.package} s.\nWhatsApp: ${data.whatsapp} · ${data.email}\nCRM: ${siteUrl()}/owner/crm`).catch(() => null)
  return json({ ok: true, status: 'ready', token_hash: l?.tokenHash ?? null, email: data.email })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? '')
    if (action === 'start') return await start(admin, req, body)

    const bearer = req.headers.get('Authorization') ?? ''
    const { data: { user } } = await createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: bearer } } }).auth.getUser()
    if (!user) return err('unauthorized', 'Unauthorized', 401)

    // ── Dono ───────────────────────────────────────────────────────────────────────────────────────────────
    if (['list', 'stage', 'note', 'step', 'job', 'job_update'].includes(action)) {
      const { data: roleRow } = await admin.from('user_roles').select('role').eq('email', user.email!).maybeSingle()
      if (roleRow?.role !== 'owner') return err('forbidden', 'Forbidden', 403)
      if (action === 'list') {
        const { data: requests, error } = await admin.from('presentation_requests').select(`${COLS}, origin, companies(business_name)`).order('updated_at', { ascending: false }).limit(300)
        if (error) throw error
        const ids = (requests ?? []).map((r: { id: string }) => r.id)
        const { data: events } = ids.length ? await admin.from('presentation_events').select('id, request_id, kind, detail, created_at').in('request_id', ids).order('created_at', { ascending: false }).limit(2000) : { data: [] }
        const { data: jobs } = ids.length ? await admin.from('presentation_jobs').select('id, request_id, step, tool, scene, ref, credits, status, url, note, created_at, updated_at').in('request_id', ids).order('created_at', { ascending: false }).limit(3000) : { data: [] }
        return json({ ok: true, requests: requests ?? [], events: events ?? [], jobs: jobs ?? [] })
      }
      if (action === 'job_update') {
        if (!isUuid(body.job_id)) return err('bad_request', 'Pedido ao Higgsfield inválido.', 400)
        const { data: j, errors } = validateJob(body.job, true)
        if (!j) return err('invalid', 'Confira os campos.', 400, { fields: errors })
        const { data: row, error } = await admin.from('presentation_jobs').update({ ...j, updated_at: new Date().toISOString() }).eq('id', body.job_id).select('id, request_id').maybeSingle()
        if (error) throw error
        if (!row) return err('not_found', 'Pedido ao Higgsfield não encontrado.', 404)
        return json({ ok: true })
      }
      if (!isUuid(body.id)) return err('bad_request', 'Pedido inválido.', 400)
      const { data: cur } = await admin.from('presentation_requests').select(COLS).eq('id', body.id).maybeSingle()
      if (!cur) return err('not_found', 'Pedido não encontrado.', 404)
      if (action === 'note') {
        const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1000) : ''
        if (!text) return err('bad_request', 'Escreva a anotação.', 400)
        await logEvent(admin, cur.id, cur.company_id, 'note', { text, by: user.email })
        return json({ ok: true })
      }
      if (action === 'job') {
        const { data: j, errors } = validateJob(body.job)
        if (!j) return err('invalid', 'Confira os campos.', 400, { fields: errors })
        const { error } = await admin.from('presentation_jobs').insert({ ...j, scene: j.scene || null, ref: j.ref || null, url: j.url || null, note: j.note || null, request_id: cur.id, created_by: user.email })
        if (error) throw error
        await logEvent(admin, cur.id, cur.company_id, 'system', { job: j.tool, step: j.step, scene: j.scene || null, credits: j.credits ?? 0, by: user.email })
        return json({ ok: true })
      }
      if (action === 'step') {
        if (!isProdStep(body.step)) return err('bad_request', 'Passo inválido.', 400)
        if (!stepAllowed(cur.status)) return err('bad_stage', 'Só pedido pago ou em produção tem linha de produção.', 409)
        const now = new Date().toISOString()
        const patch: Record<string, unknown> = { production_step: body.step, updated_at: now }
        const starts = cur.status !== 'in_production'
        if (starts) { patch.status = 'in_production'; patch.in_production_at = now }
        const { data: row, error } = await admin.from('presentation_requests').update(patch).eq('id', cur.id).eq('status', cur.status).select(COLS).maybeSingle()
        if (error) throw error
        if (!row) return err('bad_stage', 'O pedido mudou enquanto isso. Atualize.', 409)
        if (starts) await logEvent(admin, row.id, row.company_id, 'stage', { from: cur.status, to: 'in_production', by: user.email })
        await logEvent(admin, row.id, row.company_id, 'system', { production_step: body.step, label: STEP_INFO[body.step].label, by: user.email })
        return json({ ok: true, request: row })
      }
      const to = String(body.to) as Stage
      if (!ownerCan(cur.status as Stage, to)) return err('bad_stage', 'Essa mudança não é permitida agora.', 409)
      const now = new Date().toISOString()
      const patch: Record<string, unknown> = { status: to, updated_at: now }
      if (typeof body.note === 'string') patch.owner_note = body.note.trim().slice(0, 600) || null
      if (to === 'in_production') patch.in_production_at = now
      if (to === 'cancelled') patch.cancelled_at = now
      if (to === 'delivered') {
        if (!deliveryUrlOk(body.video_url)) return err('bad_request', 'Cole um link https do vídeo.', 400)
        patch.video_url = body.video_url; patch.delivered_at = now
      }
      const { data: row, error } = await admin.from('presentation_requests').update(patch).eq('id', cur.id).eq('status', cur.status).select(COLS).maybeSingle()
      if (error) throw error
      if (!row) return err('bad_stage', 'O pedido mudou enquanto isso. Atualize.', 409)
      await logEvent(admin, row.id, row.company_id, 'stage', { from: cur.status, to, by: user.email })
      if (to === 'delivered') {
        const { data: co } = await admin.from('companies').select('language').eq('id', row.company_id).maybeSingle()
        await journeyEmail(admin, row, 'delivered', co?.language === 'en' ? 'en' : 'pt', { link: `${siteUrl()}/dashboard/apresentacao` })
      }
      return json({ ok: true, request: row })
    }

    // ── Cliente ────────────────────────────────────────────────────────────────────────────────────────────
    const { data: company } = await admin.from('companies').select('id, business_name, language').eq('user_id', user.id).maybeSingle()
    const latest = async (companyId: string) => (await admin.from('presentation_requests').select(COLS).eq('company_id', companyId).order('created_at', { ascending: false }).limit(1).maybeSingle()).data
    if (action === 'get') return json({ ok: true, company: company ? { id: company.id, business_name: company.business_name } : null, request: company ? await latest(company.id) : null })
    if (!['save', 'submit', 'checkout'].includes(action)) return err('bad_request', 'Ação desconhecida.', 400)

    const assetPrefix = `${url}/storage/v1/object/public/post-images/references/pedido/${user.id}/`
    // Conta antiga (entrou pelo cadastro com senha) sem empresa ou sem pedido aberto: abre um aqui.
    let companyId = company?.id as string | undefined
    if (!companyId) {
      const name = typeof (body.answers as Record<string, unknown> | undefined)?.business_name === 'string' ? String((body.answers as Record<string, unknown>).business_name).slice(0, 120) : ''
      if (!name.trim()) return err('invalid', 'Informe o nome da empresa.', 400, { fields: { business_name: 'obrigatório' } })
      const { data: co, error } = await admin.from('companies').insert({ user_id: user.id, business_name: name.trim(), contact_email: user.email ?? null, profile_type: 'profissional', plan: 'free' }).select('id').single()
      if (error || !co) throw error ?? new Error('empresa não criada')
      companyId = co.id as string
    }
    let cur = await latest(companyId)
    if (!cur || !isOpenStage(cur.status as Stage)) {
      const { data: row, error } = await admin.from('presentation_requests').insert({ company_id: companyId, user_id: user.id, status: 'started', contact_email: user.email ?? null, contact_name: (user.user_metadata?.name as string | undefined) ?? null }).select(COLS).single()
      if (error) { if (String(error.code) !== '23505') throw error } else { cur = row; await logEvent(admin, row.id, companyId, 'stage', { to: 'started', by: 'cliente' }) }
      cur = cur && isOpenStage(cur.status as Stage) ? cur : await latest(companyId)
    }
    if (!cur) throw new Error('pedido não encontrado')

    if (action === 'checkout') {
      if (!['briefing_done', 'submitted'].includes(cur.status)) return err('locked', cur.status === 'started' ? 'Conclua o briefing antes de pagar.' : 'Este pedido já foi pago.', 409)
      const pkg = String(body.package ?? cur.package ?? '') as PackageKey
      if (!PACKAGE_KEYS.includes(pkg)) return err('invalid', 'Escolha um pacote.', 400, { fields: { package: 'escolha um pacote' } })
      const p = PACKAGES[pkg]
      const lang = company?.language === 'en' ? 'en' : 'pt'
      const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2023-10-16', httpClient: Stripe.createFetchHttpClient() })
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: [{ price_data: { currency: 'brl', unit_amount: p.cents, product_data: { name: `Sales Boost — ${p.name[lang]}`, description: p.scope[lang] } }, quantity: 1 }],
        client_reference_id: companyId,
        customer_email: cur.contact_email ?? user.email ?? undefined,
        success_url: `${siteUrl()}/dashboard/apresentacao?pago=1`,
        cancel_url: `${siteUrl()}/comecar?pagamento=cancelado`,
        metadata: { kind: 'presentation', request_id: cur.id, package: pkg },
      })
      await admin.from('presentation_requests').update({ package: pkg, price_cents: p.cents, updated_at: new Date().toISOString() }).eq('id', cur.id)
      await logEvent(admin, cur.id, companyId, 'system', { checkout_opened: pkg, amount_cents: p.cents })
      return json({ ok: true, url: session.url })
    }

    if (!clientCanEditBriefing(cur.status as Stage)) return err('locked', 'Seu pedido já foi pago; fale com a gente para mudar algo.', 409)
    const { answers, errors } = validateAnswers(body.answers, assetPrefix)
    const pkg = PACKAGE_KEYS.includes(String(body.package) as PackageKey) ? String(body.package) as PackageKey : null
    if (action === 'save') {
      await admin.from('presentation_requests').update({ answers, ...(pkg ? { package: pkg, price_cents: PACKAGES[pkg].cents } : {}), updated_at: new Date().toISOString() }).eq('id', cur.id)
      return json({ ok: true })
    }
    // submit
    if (Object.keys(errors).length) return err('invalid', 'Confira os campos marcados.', 400, { fields: errors })
    const next = cur.status === 'started' ? 'briefing_done' : cur.status
    const { data: row } = await admin.from('presentation_requests').update({ answers, status: next, ...(pkg ? { package: pkg, price_cents: PACKAGES[pkg].cents } : {}), updated_at: new Date().toISOString() }).eq('id', cur.id).select(COLS).single()
    if (cur.status === 'started') await logEvent(admin, cur.id, companyId, 'stage', { from: 'started', to: 'briefing_done', by: 'cliente' })
    return json({ ok: true, request: row })
  } catch (e) {
    console.error('presentation-request', e)
    return err('internal', 'Não consegui salvar agora. Tente de novo.', 500)
  }
})
