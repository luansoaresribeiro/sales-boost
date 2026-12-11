// Operações da jornada da apresentação (fase 1, dono 06/12) usadas pela função presentation-request e pelo stripe-webhook:
// e-mail automático ao cliente (Resend), histórico do CRM (presentation_events) e "pagamento confirmado".
// Todo e-mail fica registrado no histórico com o resultado (enviado ou o motivo da falha) — nada some em silêncio.
//
// Remetente: RESEND_FROM (ex.: "Sales Boost <contato@getsaleboost.com>", exige o domínio verificado no Resend). Sem ele,
// usa o remetente de teste do Resend, que só entrega ao e-mail da própria conta do Resend (PITFALLS 23/11): a falha fica
// registrada no CRM e o fluxo segue.
import { addBusinessDays, DELIVERY_BUSINESS_DAYS, emailFor, type EmailKind, type FLang, type PackageKey, type Currency, money } from './presentationFlow.ts'
import { sendOwnerEmail } from './ownerEmail.ts'

// deno-lint-ignore no-explicit-any
type Admin = { from: (t: string) => any }

export const siteUrl = () => (Deno.env.get('SITE_URL') ?? 'https://getsaleboost.com').replace(/\/$/, '')

export async function logEvent(admin: Admin, requestId: string, companyId: string, kind: 'stage' | 'email' | 'payment' | 'note' | 'system', detail: Record<string, unknown>): Promise<void> {
  const { error } = await admin.from('presentation_events').insert({ request_id: requestId, company_id: companyId, kind, detail })
  if (error) console.error('presentationOps: histórico não gravado', error.message)
}

/** Manda um e-mail de texto ao cliente. Nunca lança. */
export async function sendClientEmail(to: string, subject: string, text: string): Promise<{ ok: boolean; reason?: string; id?: string }> {
  const key = Deno.env.get('RESEND_API_KEY')
  if (!key) return { ok: false, reason: 'RESEND_API_KEY ausente' }
  const from = Deno.env.get('RESEND_FROM') || 'Sales Boost <onboarding@resend.dev>'
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject: subject.slice(0, 150), text }),
    })
    const body = await res.text()
    if (!res.ok) return { ok: false, reason: `Resend ${res.status}: ${body.slice(0, 200)}` }
    let id: string | undefined
    try { id = JSON.parse(body).id } catch { /* sem id */ }
    return { ok: true, id }
  } catch (e) { return { ok: false, reason: String(e).slice(0, 200) } }
}

/** E-mail da jornada + registro no CRM. */
export async function journeyEmail(admin: Admin, req: { id: string; company_id: string; contact_email: string | null; contact_name: string | null }, kind: EmailKind, lang: FLang, v: { link: string; pkg?: PackageKey; due?: Date }): Promise<void> {
  if (!req.contact_email) { await logEvent(admin, req.id, req.company_id, 'email', { kind, ok: false, reason: 'sem e-mail' }); return }
  const m = emailFor(kind, lang, { name: req.contact_name ?? '', ...v })
  const r = await sendClientEmail(req.contact_email, m.subject, m.text)
  await logEvent(admin, req.id, req.company_id, 'email', { kind, to: req.contact_email, subject: m.subject, ok: r.ok, reason: r.reason ?? null, provider_id: r.id ?? null })
}

/**
 * Pagamento confirmado (webhook do Stripe). Idempotente: só muda pedido que ainda não estava pago (atualização condicional),
 * então o mesmo evento repetido não duplica e-mail nem histórico. Prazo = 5 dias úteis a partir do pagamento.
 */
export async function markPaid(admin: Admin, requestId: string, s: { sessionId: string; amountCents: number; paidAt: Date; currency?: string }): Promise<boolean> {
  // Moeda do pagamento (11/12 (25)): a do Stripe manda; sem ela, real.
  const currency: Currency = s.currency === 'usd' ? 'usd' : 'brl'
  const due = addBusinessDays(s.paidAt, DELIVERY_BUSINESS_DAYS)
  const { data: row, error } = await admin.from('presentation_requests')
    .update({ status: 'paid', paid_at: s.paidAt.toISOString(), due_at: due.toISOString(), price_cents: s.amountCents, currency, stripe_session_id: s.sessionId, updated_at: new Date().toISOString() })
    .eq('id', requestId).in('status', ['started', 'briefing_done', 'submitted'])
    .select('id, company_id, contact_email, contact_name, package, answers').maybeSingle()
  if (error) throw new Error(error.message)
  if (!row) return false
  await logEvent(admin, row.id, row.company_id, 'payment', { amount_cents: s.amountCents, currency, stripe_session_id: s.sessionId })
  await logEvent(admin, row.id, row.company_id, 'stage', { to: 'paid', by: 'stripe', due_at: due.toISOString() })
  const { data: co } = await admin.from('companies').select('language, business_name').eq('id', row.company_id).maybeSingle()
  const lang: FLang = co?.language === 'en' ? 'en' : 'pt'
  await journeyEmail(admin, row, 'paid', lang, { link: `${siteUrl()}/dashboard/apresentacao`, pkg: row.package ?? undefined, due })
  await sendOwnerEmail(admin, `💰 Pagamento: ${co?.business_name ?? 'cliente'} — vídeo ${row.package ?? ''} s`,
    `${co?.business_name ?? ''} pagou ${money(s.amountCents, currency)}. Prazo de entrega: ${due.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.\nCRM: ${siteUrl()}/owner/crm`).catch(() => null)
  return true
}
