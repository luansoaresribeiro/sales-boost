// Jornada da apresentação comercial em vídeo — fase 1 (dono, 06/12). Regras puras: _shared/presentationFlow.ts (pacotes,
// etapas, prazo, cadastro, e-mails) e _shared/presentationForm.ts (perguntas do briefing). Operações: _shared/presentationOps.ts.
//
// CONTRATO
//  Público (chave anônima no Authorization, sem login)
//   · start {name, email, whatsapp, company, package?, website_hp?, origin?, lang?}  (pacote opcional desde 07/12 (3))
//       Conta nova → cria a conta (sem senha), a empresa e o pedido 'started'; manda o e-mail "Sua solicitação foi iniciada"
//       (com link de acesso) e devolve {status:'ready', token_hash} para a tela entrar na hora.
//       E-mail que já tem conta → só manda o link de acesso por e-mail e devolve {status:'check_email'} (ninguém entra na
//       conta de outra pessoa). Limite: 5 cadastros por hora por rede; campo invisível contra robô.
//  Cliente (login)
//   · get                         → {company, request}
//   · brief {answers}             → formulário único da EMPRESA (07/12 (3)): valida só a empresa; grava no pedido e em
//                                   companies.brief (ficha reaproveitada em todo pedido novo)
//   · save {answers, package?}    → salva o rascunho (respostas limpas, sem exigir obrigatórios). Só até pagar.
//   · submit {answers}            → briefing completo (valida tudo) → 'briefing_done'.
//   · revise {text}               → pede a 1 rodada de revisão incluída (vídeo entregue; prazo de 2 dias úteis)
//   · checkout {package}          → sessão de pagamento do Stripe (preço do pacote, definido aqui); devolve {url}.
//  Dono (user_roles.role = owner)
//   · list                        → {requests, events} para o CRM e a Produção
//   · stage {id, to, video_url?, note?} → 'in_production' · 'delivered' (com link https; e-mail ao cliente) · 'cancelled'
//   · note {id, text}             → anotação no histórico
//   · client_note {id, text}      → mensagem para o cliente (owner_note; aparece no painel dele)
//   · step {id, step}             → passo da linha de produção (storyboard · storyboard_review · production · quality ·
//                                   final_review). Pedido pago que recebe o 1º passo entra em produção junto.
//   · job {id, job}               → registra um pedido ao Higgsfield/Claude (passo, ferramenta, cena, ref, créditos, link)
//   · job_update {job_id, job}    → muda situação, créditos, link ou nota de um pedido
//   · upload_url {id, mime, bytes} → link de envio assinado para o cofre privado `entregas` (arquivo final ORIGINAL)
//   · attach {id, path, meta?}    → liga o arquivo enviado ao pedido (o servidor confere o arquivo no cofre)
//   · use_job {id, job_id, meta?} → "Usar como vídeo final": o servidor copia o resultado do Higgsfield (link do pedido)
//                                   para o cofre, sem o dono baixar e enviar. Só hosts do Higgsfield (RESULT_HOSTS).
//   · revision_done {id, video_url?, note?} → entrega a revisão: o arquivo pendente vira o vídeo (ou o link); e-mail ao cliente
//   · storyboard_save {id, storyboard} → grava o storyboard do pedido (checagem de cenas + regra de ouro) e põe o pedido em
//                                   "Aprovar storyboard"
//   · storyboard_review {id, decision: approve|changes, note?} → aprova (vai para Produção e entra na FILA DO AGENTE:
//                                   agent_status=queued) ou pede ajuste (volta ao Storyboard)
//   · stage → delivered aceita o arquivo anexado OU um link https (plano B).
//  Arquivo no cofre: `get` (cliente) e `list` (dono) devolvem video_play_url e video_file_url (download com o nome
//  bonito) — links temporários de 1 hora; o arquivo baixado é o mesmo enviado, byte por byte.
// Erros: 400 invalid (com `fields`) · 401 · 403 · 404 · 409 locked|bad_stage · 429 rate · 500.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14?target=deno'
import { addBusinessDays, canRequestRevision, REVISION_BUSINESS_DAYS, revisionState, validateRevision, DELIVERY_MAX_BYTES, deliveryFileName, deliveryFileProblem, deliveryPath, deliveryPathOk, DELIVERY_MIMES, clientCanEditBriefing, ownerCan, type PackageKey, PACKAGE_KEYS, PACKAGES, currencyFor, isCurrency, onSale, priceOf, type Stage, validateStart } from '../_shared/presentationFlow.ts'
import { companyErrors, companyPart, deliveryUrlOk, validateAnswers } from '../_shared/presentationForm.ts'
import { typeFits } from '../_shared/videoTypes.ts'
import { chosenEnvs, showcaseAnswers, type Product } from '../_shared/products.ts'
import { type Storyboard, storyboardIssues } from '../_shared/motionLibrary.ts'
import { blueprintIssues, isBlueprint, type ProductView } from '../_shared/blueprint.ts'
import { FINAL_TOOLS, isProdStep, type JobTool, resultUrlOk, STEP_INFO, stepAllowed, validateJob } from '../_shared/motionProduction.ts'
import { journeyEmail, logEvent, sendClientEmail, siteUrl } from '../_shared/presentationOps.ts'
import { sendOwnerEmail } from '../_shared/ownerEmail.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, error: string, status: number, extra: Record<string, unknown> = {}) => json({ error, code, ...extra }, status)
type Row = Record<string, unknown> & { id?: string; video_path?: string | null; package?: string | null; answers?: Record<string, unknown>; companies?: { business_name?: string | null } | null }
/** Arquivo no cofre → links temporários (1 hora): um para tocar, outro para baixar com o nome bonito. Sem arquivo: igual. */
// deno-lint-ignore no-explicit-any
async function withVideo(admin: any, row: Row | null, owner = false): Promise<Row | null> {
  if (!row) return row
  if (!owner) { const { pending_video_path: _p, pending_video_bytes: _b, pending_video_meta: _m, storyboard: _s, storyboard_status: _ss, storyboard_note: _sn, agent_note: _an, ...rest } = row; row = rest as Row }
  else if (row.pending_video_path) {
    const { data } = await admin.storage.from('entregas').createSignedUrl(String(row.pending_video_path), 3600)
    row = { ...row, pending_play_url: data?.signedUrl ?? null }
  }
  if (!row.video_path) return row
  const ext = String(row.video_path).endsWith('.mov') ? 'mov' : 'mp4'
  const pkg = (['30', '60', '90'].includes(String(row.package)) ? row.package : null) as PackageKey | null
  const name = deliveryFileName(String(row.answers?.business_name ?? row.companies?.business_name ?? 'Video'), pkg, ext)
  const b = admin.storage.from('entregas')
  const [play, file] = await Promise.all([b.createSignedUrl(row.video_path, 3600), b.createSignedUrl(row.video_path, 3600, { download: name })])
  return { ...row, video_play_url: play.data?.signedUrl ?? null, video_file_url: file.data?.signedUrl ?? null, video_file_name: name }
}
const DRAFT_STAGES = ['started', 'briefing_done', 'submitted']
const COLS = 'id, company_id, user_id, answers, status, package, price_cents, currency, contact_name, contact_email, contact_whatsapp, video_url, owner_note, paid_at, due_at, in_production_at, delivered_at, cancelled_at, production_step, video_path, video_bytes, video_meta, revision_requested_at, revision_text, revision_due_at, revision_delivered_at, pending_video_path, pending_video_bytes, pending_video_meta, storyboard, storyboard_status, storyboard_note, agent_status, agent_note, agent_updated_at, created_at, updated_at'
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
    company_id: co.id, user_id: userId, status: 'started', answers: { business_name: data.company, ...(data.package ? { duration: data.package } : {}), ...(data.video_type ? { video_type: data.video_type } : {}), ...(data.video_type_other ? { video_type_other: data.video_type_other } : {}) }, package: data.package ?? null, price_cents: data.package ? priceOf(null, data.package, currencyFor(lang)) : null, currency: currencyFor(lang),
    contact_name: data.name, contact_email: data.email, contact_whatsapp: data.whatsapp, origin,
  }).select(COLS).single()
  if (rErr || !row) throw rErr ?? new Error('pedido não criado')
  await logEvent(admin, row.id, co.id, 'stage', { to: 'started', by: 'cliente', package: data.package ?? null })
  const l = await accessLink(admin, data.email)
  await journeyEmail(admin, row, 'started', lang, { link: l?.link ?? `${siteUrl()}/login` })
  await sendOwnerEmail(admin, `🆕 Novo contato: ${data.company}`, `${data.name} (${data.company}) se cadastrou na plataforma${data.package ? ` (vídeo de ${data.package} s)` : ''}.\nWhatsApp: ${data.whatsapp} · ${data.email}\nCRM: ${siteUrl()}/owner/crm`).catch(() => null)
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
    if (['list', 'stage', 'note', 'step', 'job', 'job_update', 'upload_url', 'attach', 'use_job', 'revision_done', 'storyboard_save', 'storyboard_review', 'client_note'].includes(action)) {
      const { data: roleRow } = await admin.from('user_roles').select('role').eq('email', user.email!).maybeSingle()
      if (roleRow?.role !== 'owner') return err('forbidden', 'Forbidden', 403)
      if (action === 'list') {
        const { data: requests, error } = await admin.from('presentation_requests').select(`${COLS}, origin, companies(business_name)`).order('updated_at', { ascending: false }).limit(300)
        if (error) throw error
        const ids = (requests ?? []).map((r: { id: string }) => r.id)
        const { data: events } = ids.length ? await admin.from('presentation_events').select('id, request_id, kind, detail, created_at').in('request_id', ids).order('created_at', { ascending: false }).limit(2000) : { data: [] }
        const { data: jobs } = ids.length ? await admin.from('presentation_jobs').select('id, request_id, step, tool, scene, ref, credits, status, url, note, is_final, created_at, updated_at').in('request_id', ids).order('created_at', { ascending: false }).limit(3000) : { data: [] }
        const signed = await Promise.all((requests ?? []).map(r => withVideo(admin, r as unknown as Row, true)))
        return json({ ok: true, requests: signed, events: events ?? [], jobs: jobs ?? [] })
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
      if (action === 'client_note') {
        // Mensagem para o cliente (dono, 07/12): aparece no painel dele (balão dos robozinhos); vazia apaga a mensagem.
        const text = typeof body.text === 'string' ? body.text.trim().slice(0, 600) : ''
        const { error } = await admin.from('presentation_requests').update({ owner_note: text || null, updated_at: new Date().toISOString() }).eq('id', cur.id)
        if (error) throw error
        await logEvent(admin, cur.id, cur.company_id, 'note', { text: text ? `Mensagem para o cliente: ${text}` : 'Mensagem para o cliente removida', by: user.email })
        return json({ ok: true })
      }
      if (action === 'note') {
        const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1000) : ''
        if (!text) return err('bad_request', 'Escreva a anotação.', 400)
        await logEvent(admin, cur.id, cur.company_id, 'note', { text, by: user.email })
        return json({ ok: true })
      }
      if (action === 'upload_url') {
        const bad = deliveryFileProblem(body.mime, body.bytes)
        if (bad) return err('invalid', bad, 400)
        if (!stepAllowed(cur.status) && revisionState(cur) !== 'open') return err('bad_stage', 'Só pedido pago, em produção ou com revisão aberta recebe o arquivo.', 409)
        const path = deliveryPath(cur.id, Date.now(), DELIVERY_MIMES[String(body.mime)])
        const { data: up, error } = await admin.storage.from('entregas').createSignedUploadUrl(path)
        if (error || !up) throw error ?? new Error('upload_url')
        return json({ ok: true, path, token: up.token })
      }
      if (action === 'storyboard_save' || action === 'storyboard_review') {
        if (!stepAllowed(cur.status)) return err('bad_stage', 'Só pedido pago ou em produção tem storyboard.', 409)
        const now = new Date().toISOString()
        let patch: Record<string, unknown>
        if (action === 'storyboard_save') {
          const sb = body.storyboard as Storyboard | undefined
          if (!sb || typeof sb !== 'object' || JSON.stringify(sb).length > 60000) return err('bad_request', 'Storyboard inválido.', 400)
          // Blueprint (09/12 (7)): direção de arte + cena a cena; fotos só as do pedido/produto, referências só as aprovadas.
          let issues: string[]
          if (isBlueprint(sb)) {
            const a = (cur.answers ?? {}) as Record<string, unknown>
            const urls = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
            let photos = [...urls(a.photos), ...urls(a.product_photos)]
            let views: ProductView[] = []
            if (typeof a.product_id === 'string') {
              const { data: prod } = await admin.from('company_products').select('photos').eq('id', a.product_id).eq('company_id', cur.company_id).maybeSingle()
              const ph = (Array.isArray(prod?.photos) ? prod.photos : []) as { url?: string; role?: string }[]
              photos = [...photos, ...ph.map(x => x.url ?? '').filter(Boolean)]
              views = ph.map(x => x.role as ProductView).filter(Boolean)
            }
            const { data: refs } = await admin.from('direction_refs').select('url').eq('status', 'aprovado').limit(1000)
            issues = blueprintIssues(sb, { photos, views, approvedRefs: (refs ?? []).map(r => r.url as string) })
          } else issues = storyboardIssues(sb)
          if (issues.length) return err('invalid', `Storyboard com problemas: ${issues.join(' · ')}`, 400)
          patch = { storyboard: sb, storyboard_status: 'proposed', storyboard_note: null, production_step: 'storyboard_review', updated_at: now }
        } else {
          if (!cur.storyboard) return err('bad_stage', 'Ainda não há storyboard neste pedido.', 409)
          const approve = body.decision === 'approve'
          const note = typeof body.note === 'string' ? body.note.trim().slice(0, 1000) : ''
          if (!approve && note.length < 3) return err('invalid', 'Diga o que ajustar no storyboard.', 400)
          patch = approve ? { storyboard_status: 'approved', production_step: 'production', agent_status: 'queued', agent_note: null, agent_updated_at: now, updated_at: now } : { storyboard_status: 'changes', storyboard_note: note, production_step: 'storyboard', updated_at: now }
        }
        if (cur.status !== 'in_production') { patch.status = 'in_production'; patch.in_production_at = now }
        const { data: row, error } = await admin.from('presentation_requests').update(patch).eq('id', cur.id).eq('status', cur.status).select(COLS).maybeSingle()
        if (error) throw error
        if (!row) return err('bad_stage', 'O pedido mudou enquanto isso. Atualize.', 409)
        await logEvent(admin, row.id, row.company_id, 'system', action === 'storyboard_save' ? { storyboard: 'proposed', by: user.email } : { storyboard: row.storyboard_status, note: row.storyboard_note, by: user.email })
        return json({ ok: true, request: await withVideo(admin, row, true) })
      }
      if (action === 'revision_done') {
        if (revisionState(cur) !== 'open') return err('bad_stage', 'Não há revisão aberta neste pedido.', 409)
        const link = deliveryUrlOk(body.video_url) ? body.video_url : null
        if (!cur.pending_video_path && !link) return err('bad_request', 'Envie o vídeo revisado (arquivo ou link) antes de entregar.', 400)
        const now = new Date().toISOString()
        const patch: Record<string, unknown> = cur.pending_video_path
          ? { video_path: cur.pending_video_path, video_bytes: cur.pending_video_bytes, video_meta: cur.pending_video_meta, pending_video_path: null, pending_video_bytes: null, pending_video_meta: null }
          : { video_url: link, video_path: null, video_bytes: null, video_meta: null }
        Object.assign(patch, { revision_delivered_at: now, updated_at: now })
        if (typeof body.note === 'string') patch.owner_note = body.note.trim().slice(0, 600) || null
        const { data: row, error } = await admin.from('presentation_requests').update(patch).eq('id', cur.id).is('revision_delivered_at', null).select(COLS).maybeSingle()
        if (error) throw error
        if (!row) return err('bad_stage', 'O pedido mudou enquanto isso. Atualize.', 409)
        await logEvent(admin, row.id, row.company_id, 'system', { revision_delivered: true, by: user.email })
        const { data: co } = await admin.from('companies').select('language').eq('id', row.company_id).maybeSingle()
        await journeyEmail(admin, row, 'delivered', co?.language === 'en' ? 'en' : 'pt', { link: `${siteUrl()}/dashboard/apresentacao` })
        return json({ ok: true, request: await withVideo(admin, row, true) })
      }
      if (action === 'use_job') {
        if (!isUuid(body.job_id)) return err('bad_request', 'Pedido ao Higgsfield inválido.', 400)
        if (!stepAllowed(cur.status) && revisionState(cur) !== 'open') return err('bad_stage', 'Só pedido pago, em produção ou com revisão aberta recebe o vídeo.', 409)
        const { data: job } = await admin.from('presentation_jobs').select('id, request_id, tool, url').eq('id', body.job_id).eq('request_id', cur.id).maybeSingle()
        if (!job) return err('not_found', 'Pedido ao Higgsfield não encontrado.', 404)
        if (!FINAL_TOOLS.includes(job.tool as JobTool)) return err('bad_request', 'Esse pedido não é um vídeo.', 400)
        if (!resultUrlOk(job.url)) return err('bad_request', 'O link não é do Higgsfield: envie o arquivo em "Arquivo final".', 400)
        // Segue no máximo 3 redirecionamentos, conferindo o host de cada um ANTES de buscar (nunca endereço interno).
        let target: string = job.url, res: Response | null = null
        for (let hop = 0; hop < 4; hop++) {
          res = await fetch(target, { redirect: 'manual' }).catch(() => null)
          const loc = res && res.status >= 300 && res.status < 400 ? res.headers.get('location') : null
          if (!loc) break
          const next = new URL(loc, target).toString()
          if (!resultUrlOk(next)) { res = null; break }
          target = next
        }
        if (!res?.ok) return err('bad_gateway', 'Não consegui baixar o vídeo do Higgsfield. Tente de novo ou envie o arquivo.', 502)
        const ctype = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
        const ext = ctype === 'video/quicktime' || /\.mov(\?|$)/i.test(job.url) ? 'mov' : 'mp4'
        if (ctype && !['video/mp4', 'video/quicktime', 'application/octet-stream', 'binary/octet-stream'].includes(ctype)) return err('bad_request', 'O link não é um vídeo MP4 ou MOV.', 400)
        if (Number(res.headers.get('content-length') ?? 0) > DELIVERY_MAX_BYTES) return err('invalid', 'Vídeo acima de 50 MB: use o link (plano B).', 400)
        const buf = new Uint8Array(await res.arrayBuffer())
        if (!buf.byteLength || buf.byteLength > DELIVERY_MAX_BYTES) return err('invalid', 'Vídeo vazio ou acima de 50 MB.', 400)
        const path = deliveryPath(cur.id, Date.now(), ext)
        const { error: upErr } = await admin.storage.from('entregas').upload(path, buf, { contentType: ext === 'mov' ? 'video/quicktime' : 'video/mp4', upsert: false })
        if (upErr) throw upErr
        const m = (body.meta && typeof body.meta === 'object' ? body.meta : {}) as Record<string, unknown>
        const num = (v: unknown, max: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 100) / 100 : undefined }
        const meta = { width: num(m.width, 10000), height: num(m.height, 10000), duration: num(m.duration, 3600) }
        const now = new Date().toISOString()
        const { data: row, error } = await admin.from('presentation_requests').update(cur.status === 'delivered' ? { pending_video_path: path, pending_video_bytes: buf.byteLength, pending_video_meta: meta, updated_at: now } : { video_path: path, video_bytes: buf.byteLength, video_meta: meta, updated_at: now }).eq('id', cur.id).select(COLS).maybeSingle()
        if (error) throw error
        await admin.from('presentation_jobs').update({ status: 'ok', updated_at: now }).eq('id', job.id)
        await logEvent(admin, cur.id, cur.company_id, 'system', { file_attached: path, bytes: buf.byteLength, from_job: job.id, by: user.email })
        return json({ ok: true, request: row ? await withVideo(admin, row, true) : null })
      }
      if (action === 'attach') {
        if (!deliveryPathOk(body.path, cur.id)) return err('bad_request', 'Arquivo inválido.', 400)
        const [dir, file] = String(body.path).split('/')
        const { data: found } = await admin.storage.from('entregas').list(dir, { search: file, limit: 5 })
        const obj = (found ?? []).find((o: { name: string }) => o.name === file) as { metadata?: { size?: number } } | undefined
        if (!obj) return err('not_found', 'O arquivo não chegou ao cofre. Envie de novo.', 404)
        const m = (body.meta && typeof body.meta === 'object' ? body.meta : {}) as Record<string, unknown>
        const num = (v: unknown, max: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 100) / 100 : undefined }
        const meta = { width: num(m.width, 10000), height: num(m.height, 10000), duration: num(m.duration, 3600) }
        const { data: row, error } = await admin.from('presentation_requests').update(cur.status === 'delivered' ? { pending_video_path: body.path, pending_video_bytes: obj.metadata?.size ?? null, pending_video_meta: meta, updated_at: new Date().toISOString() } : { video_path: body.path, video_bytes: obj.metadata?.size ?? null, video_meta: meta, updated_at: new Date().toISOString() }).eq('id', cur.id).select(COLS).maybeSingle()
        if (error) throw error
        await logEvent(admin, cur.id, cur.company_id, 'system', { file_attached: body.path, bytes: obj.metadata?.size ?? null, by: user.email })
        return json({ ok: true, request: row ? await withVideo(admin, row, true) : null })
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
        // Ir para "Produção" coloca o pedido na fila do agente (dono, 07/12); sair dela tira da fila.
        if (body.step === 'production') Object.assign(patch, { agent_status: 'queued', agent_note: null, agent_updated_at: now })
        else if (cur.agent_status === 'queued') Object.assign(patch, { agent_status: null, agent_updated_at: now })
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
        const link = deliveryUrlOk(body.video_url) ? body.video_url : null
        if (!link && !cur.video_path) return err('bad_request', 'Envie o arquivo final ou cole um link https do vídeo.', 400)
        if (link) patch.video_url = link
        patch.delivered_at = now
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
    const { data: company } = await admin.from('companies').select('id, business_name, language, brief').eq('user_id', user.id).maybeSingle()
    // Vários vídeos por empresa (dono, 11/12 (23)): só UM rascunho por vez; pagos, em produção e entregues convivem.
    const draftOf = async (companyId: string) => (await admin.from('presentation_requests').select(COLS).eq('company_id', companyId).in('status', DRAFT_STAGES).order('created_at', { ascending: false }).limit(1).maybeSingle()).data
    if (action === 'get') {
      if (!company) return json({ ok: true, company: null, request: null, requests: [] })
      const { data: all } = await admin.from('presentation_requests').select(COLS).eq('company_id', company.id).order('created_at', { ascending: false }).limit(30)
      const requests = await Promise.all(((all ?? []) as Row[]).map(r => withVideo(admin, r)))
      const draft = await draftOf(company.id)
      return json({ ok: true, company: { id: company.id, business_name: company.business_name, brief: company.brief ?? null }, request: draft ? await withVideo(admin, draft) : requests[0] ?? null, draft_id: draft?.id ?? null, requests })
    }
    if (action === 'revise') {
      const pick = typeof body.id === 'string' && /^[0-9a-f-]{36}$/i.test(body.id) && company ? (await admin.from('presentation_requests').select(COLS).eq('id', body.id).eq('company_id', company.id).maybeSingle()).data : null
      const cur = pick ?? (company ? (await admin.from('presentation_requests').select(COLS).eq('company_id', company.id).eq('status', 'delivered').order('delivered_at', { ascending: false }).limit(1).maybeSingle()).data : null)
      if (!cur || !canRequestRevision(cur)) return err('bad_stage', 'A revisão já foi pedida ou o vídeo ainda não foi entregue.', 409)
      const { text, error: bad } = validateRevision(body.text)
      if (!text) return err('invalid', bad ?? 'Descreva o ajuste.', 400)
      const now = new Date()
      const due = addBusinessDays(now, REVISION_BUSINESS_DAYS)
      const { data: row, error } = await admin.from('presentation_requests').update({ revision_requested_at: now.toISOString(), revision_text: text, revision_due_at: due.toISOString(), updated_at: now.toISOString() })
        .eq('id', cur.id).eq('status', 'delivered').is('revision_requested_at', null).select(COLS).maybeSingle()
      if (error) throw error
      if (!row) return err('bad_stage', 'A revisão já foi pedida.', 409)
      await logEvent(admin, row.id, row.company_id, 'system', { revision_requested: true, text })
      await sendOwnerEmail(admin, `✏️ Revisão pedida: ${company!.business_name ?? 'cliente'}`, `${company!.business_name ?? 'O cliente'} pediu a revisão do vídeo (entrega até ${due.toLocaleDateString('pt-BR')}):\n\n${text}\n\nProdução: ${siteUrl()}/owner/producao`).catch(() => null)
      return json({ ok: true, request: await withVideo(admin, row) })
    }
    if (!['save', 'submit', 'checkout', 'brief'].includes(action)) return err('bad_request', 'Ação desconhecida.', 400)

    // Fotos aceitas: as enviadas no pedido e (09/12) as da aba Produtos da própria empresa.
    const assetPrefix = [`${url}/storage/v1/object/public/post-images/references/pedido/${user.id}/`, ...(company?.id ? [`${url}/storage/v1/object/public/post-images/renders/${company.id}/`] : [])]
    // Conta antiga (entrou pelo cadastro com senha) sem empresa ou sem pedido aberto: abre um aqui.
    let companyId = company?.id as string | undefined
    if (!companyId) {
      const name = typeof (body.answers as Record<string, unknown> | undefined)?.business_name === 'string' ? String((body.answers as Record<string, unknown>).business_name).slice(0, 120) : ''
      if (!name.trim()) return err('invalid', 'Informe o nome da empresa.', 400, { fields: { business_name: 'obrigatório' } })
      const { data: co, error } = await admin.from('companies').insert({ user_id: user.id, business_name: name.trim(), contact_email: user.email ?? null, profile_type: 'profissional', plan: 'free' }).select('id').single()
      if (error || !co) throw error ?? new Error('empresa não criada')
      companyId = co.id as string
    }
    // Ficha da empresa (07/12 (3)): é da EMPRESA, não do pedido — pode ser editada a qualquer momento, inclusive com vídeo
    // já pago (antes caía no "pedido já pago" e a tela fechava). Só copia para o pedido se ele ainda estiver em edição.
    // Não abre pedido novo: editar a ficha não é pedir vídeo.
    if (action === 'brief') {
      const { answers, errors } = validateAnswers(body.answers, assetPrefix)
      const bad = companyErrors(errors)
      if (Object.keys(bad).length) return err('invalid', 'Confira os campos marcados.', 400, { fields: bad })
      const now = new Date().toISOString()
      const part = companyPart(answers)
      const { error: bErr } = await admin.from('companies').update({ brief: part, brief_updated_at: now, ...(typeof answers.business_name === 'string' && answers.business_name.trim() ? { business_name: answers.business_name.trim() } : {}) }).eq('id', companyId)
      if (bErr) throw bErr
      const open = await draftOf(companyId)
      if (open && clientCanEditBriefing(open.status as Stage)) {
        await admin.from('presentation_requests').update({ answers: { ...(open.answers as Record<string, unknown> ?? {}), ...part }, updated_at: now }).eq('id', open.id)
        if (!company?.brief) await logEvent(admin, open.id, companyId, 'system', { brief_done: true })
      }
      return json({ ok: true })
    }
    let cur = await draftOf(companyId)
    if (!cur) {
      // Pedido novo já nasce com a ficha da empresa (formulário único, 07/12 (3)): o cliente só responde o que é do vídeo.
      const brief = (company?.brief && typeof company.brief === 'object' ? company.brief : {}) as Record<string, unknown>
      const { data: row, error } = await admin.from('presentation_requests').insert({ company_id: companyId, user_id: user.id, status: 'started', answers: brief, contact_email: user.email ?? null, contact_name: (user.user_metadata?.name as string | undefined) ?? (user.user_metadata?.full_name as string | undefined) ?? null, contact_whatsapp: (user.user_metadata?.whatsapp as string | undefined) ?? null }).select(COLS).single()
      if (error) { if (String(error.code) !== '23505') throw error } else { cur = row; await logEvent(admin, row.id, companyId, 'stage', { to: 'started', by: 'cliente' }) }
      cur = cur ?? await draftOf(companyId)
    }
    if (!cur) throw new Error('pedido não encontrado')

    if (action === 'checkout') {
      if (!['briefing_done', 'submitted'].includes(cur.status)) return err('locked', cur.status === 'started' ? 'Conclua o briefing antes de pagar.' : 'Este pedido já foi pago.', 409)
      const pkg = String(body.package ?? cur.package ?? '') as PackageKey
      if (!PACKAGE_KEYS.includes(pkg)) return err('invalid', 'Escolha um pacote.', 400, { fields: { package: 'escolha um pacote' } })
      // Tipo de vídeo tem de combinar com o pacote pago (07/12 (2)): 30 s ≠ tipos de 60/90 s.
      const vt = (cur.answers as Record<string, unknown> | null)?.video_type
      if (vt && !typeFits(vt, pkg)) return err('invalid', 'O tipo de vídeo não combina com este pacote. Troque o tipo ou o pacote.', 400, { fields: { video_type: 'tipo não combina com o pacote' } })
      // Só o que está à venda (11/12 (26)): vídeo da empresa e comercial ficam guardados.
      if (!onSale((cur.answers as Record<string, unknown> | null)?.line)) return err('invalid', 'Este tipo de vídeo não está mais à venda. Escolha o vídeo do produto.', 400)
      const p = PACKAGES[pkg]
      const lang = (body.lang ?? company?.language) === 'en' ? 'en' : 'pt'
      // Moeda pelo idioma escolhido na tela (11/12 (25)); o preço é sempre o do servidor, nunca o que a tela mandou.
      const currency = isCurrency(body.currency) ? body.currency : currencyFor(body.lang ?? company?.language)
      const amount = priceOf((cur.answers as Record<string, unknown> | null)?.line, pkg, currency)
      const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, { apiVersion: '2023-10-16', httpClient: Stripe.createFetchHttpClient() })
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: [{ price_data: { currency, unit_amount: amount, product_data: { name: `Sales Boost — ${p.name[lang]}`, description: p.scope[lang] } }, quantity: 1 }],
        client_reference_id: companyId,
        customer_email: cur.contact_email ?? user.email ?? undefined,
        success_url: `${siteUrl()}/dashboard/apresentacao?pago=1`,
        cancel_url: `${siteUrl()}/comecar?pagamento=cancelado`,
        metadata: { kind: 'presentation', request_id: cur.id, package: pkg, currency },
      })
      await admin.from('presentation_requests').update({ package: pkg, price_cents: amount, currency, updated_at: new Date().toISOString() }).eq('id', cur.id)
      await logEvent(admin, cur.id, companyId, 'system', { checkout_opened: pkg, amount_cents: amount, currency })
      return json({ ok: true, url: session.url })
    }

    if (!clientCanEditBriefing(cur.status as Stage)) return err('locked', 'Seu pedido já foi pago; fale com a gente para mudar algo.', 409)
    const { answers, errors } = validateAnswers(body.answers, assetPrefix)
    // Product Showcase com produto da aba Produtos: nome, fotos e especificações vêm do CADASTRO (nunca do que a tela mandou).
    if (typeof answers.product_id === 'string') {
      const { data: prod } = await admin.from('company_products').select('id, name, summary, specs, photos, kind, applications').eq('id', answers.product_id).eq('company_id', companyId).eq('archived', false).maybeSingle()
      if (prod) {
        Object.assign(answers, showcaseAnswers({ ...(prod as Product & { id: string }), summary: prod.summary ?? '', specs: prod.specs ?? '' })); for (const k of ['product_name', 'product_photos']) delete errors[k]
        // Material (11/12 (21)): só ambientes que o cadastro permite; vazio = "Deixe com a gente".
        if (prod.kind === 'material') answers.applications = chosenEnvs(answers.applications, (prod.applications ?? []) as string[])
        else delete answers.applications
      }
      else delete answers.product_id
    }
    const pkg = PACKAGE_KEYS.includes(String(body.package) as PackageKey) ? String(body.package) as PackageKey : null
    const currency = isCurrency(body.currency) ? body.currency : currencyFor(body.lang ?? company?.language)
    const priced = pkg ? { package: pkg, price_cents: priceOf(answers.line, pkg, currency), currency } : {}
    if (action === 'save') {
      await admin.from('presentation_requests').update({ answers, ...priced, updated_at: new Date().toISOString() }).eq('id', cur.id)
      return json({ ok: true })
    }
    // submit
    if (Object.keys(errors).length) return err('invalid', 'Confira os campos marcados.', 400, { fields: errors })
    const next = cur.status === 'started' ? 'briefing_done' : cur.status
    const { data: row } = await admin.from('presentation_requests').update({ answers, status: next, ...priced, updated_at: new Date().toISOString() }).eq('id', cur.id).select(COLS).single()
    if (cur.status === 'started') await logEvent(admin, cur.id, companyId, 'stage', { from: 'started', to: 'briefing_done', by: 'cliente' })
    return json({ ok: true, request: row })
  } catch (e) {
    console.error('presentation-request', e)
    return err('internal', 'Não consegui salvar agora. Tente de novo.', 500)
  }
})
