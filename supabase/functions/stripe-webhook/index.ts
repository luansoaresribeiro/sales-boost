import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14?target=deno'
import { ADDON_KINDS, ADDON_LABEL, type AddonKind } from '../_shared/addonCredit.ts'
import { markPaid } from '../_shared/presentationOps.ts'

const PLAN_PRICE_IDS: Record<string, string> = {}

const toIso = (unixSeconds: number | null | undefined) => (unixSeconds ? new Date(unixSeconds * 1000).toISOString() : null)

async function logAccessEvent(admin: ReturnType<typeof createClient>, companyId: string, event: string, detail: string) {
  try { await admin.from('access_audit_log').insert({ company_id: companyId, event, actor: 'stripe', detail }) } catch { /* nunca derruba o webhook por causa do log */ }
}

// Multa de cancelamento antecipado do plano anual (decisão do dono):
// 30% × meses restantes × mensalidade do anual (R$1.449 imobiliária, R$597
// corretor — vem do preço da assinatura). Meses restantes = meses de calendário
// ARREDONDADOS PRA CIMA entre a data efetiva do fim e commitment_end_at.
// Só REGISTRA — nunca cobra (cobrança é manual, decisão do dono).
const MONTHLY_ANNUAL_CENTS = 144900
function addMonths(d: Date, n: number) { const r = new Date(d); r.setUTCMonth(r.getUTCMonth() + n); return r }
function earlyTerminationFeeCents(effectiveEnd: Date, commitmentEnd: Date, monthlyCents: number): number {
  let months = 0
  while (months < 12 && addMonths(effectiveEnd, months) < commitmentEnd) months++
  return Math.round(0.3 * months * monthlyCents)
}

// Planos novos (todas as faixas): sb_monthly[_corretor], sb_annual_commit[_corretor], sb_monthly_199 (30/11).
function billingPlanOf(lookupKey: string | null | undefined): 'monthly' | 'annual_commit' | null {
  // sb_monthly_199 = plano único de R$ 199/mês (dono, 30/11).
  const base = String(lookupKey ?? '').replace(/_corretor$/, '').replace(/_199$/, '')
  return base === 'sb_annual_commit' ? 'annual_commit' : base === 'sb_monthly' ? 'monthly' : null
}

async function applyEarlyTerminationFee(
  admin: ReturnType<typeof createClient>,
  company: { id: string; billing_plan: string | null; commitment_end_at: string | null },
  effectiveEnd: Date,
  reason: string,
  monthlyCents: number | null | undefined,
) {
  if (company.billing_plan !== 'annual_commit' || !company.commitment_end_at) return
  const fee = earlyTerminationFeeCents(effectiveEnd, new Date(company.commitment_end_at), monthlyCents || MONTHLY_ANNUAL_CENTS)
  await admin.from('companies').update({ early_termination_fee_cents: fee }).eq('id', company.id)
  if (fee > 0) {
    await logAccessEvent(admin, company.id, 'early_termination_fee_recorded',
      `${reason} Multa de cancelamento antecipado registrada: R$ ${(fee / 100).toFixed(2)} (30% das mensalidades restantes). NÃO foi cobrada — cobrança manual.`)
  }
}

function planFromPriceId(priceId: string): string {
  const basic = Deno.env.get('STRIPE_PRICE_BASIC')
  const pro = Deno.env.get('STRIPE_PRICE_PRO')
  if (priceId === pro) return 'pro'
  if (priceId === basic) return 'basic'
  return 'free'
}

Deno.serve(async (req) => {
  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')!
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')!
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  if (!stripeKey || !webhookSecret) {
    return new Response('Stripe não configurado', { status: 503 })
  }

  const signature = req.headers.get('stripe-signature')
  if (!signature) return new Response('Missing signature', { status: 400 })

  const body = await req.text()
  const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' })
  const admin = createClient(supabaseUrl, serviceKey)

  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret)
  } catch {
    return new Response('Invalid signature', { status: 400 })
  }

  // P4: o mesmo evento entregue duas vezes não roda de novo (tabela stripe_events). Se o processamento falhar, o
  // registro sai e o Stripe tenta de novo (resposta 500).
  const { error: dupErr } = await admin.from('stripe_events').insert({ id: event.id, type: event.type })
  if (dupErr) {
    if ((dupErr as { code?: string }).code === '23505') {
      return new Response(JSON.stringify({ received: true, duplicate: true }), { headers: { 'Content-Type': 'application/json' } })
    }
    console.error('stripe-webhook: não gravou o evento (segue sem a trava de repetição):', dupErr.message)
  }
  const must = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message) }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const companyId = session.client_reference_id
        // Apresentação comercial em vídeo (fase 1, 06/12): pagamento do pacote → pedido 'paid', prazo de 5 dias úteis,
        // e-mail ao cliente e aviso ao dono. markPaid é idempotente (evento repetido não duplica nada).
        if (session.mode === 'payment' && session.metadata?.kind === 'presentation') {
          if (session.payment_status === 'paid' && session.metadata?.request_id) {
            await markPaid(admin, String(session.metadata.request_id), { sessionId: session.id, amountCents: session.amount_total ?? 0, paidAt: new Date(), currency: session.currency ?? undefined })
          }
          break
        }
        // Serviço adicional avulso (dono, 30/11 (4)): pagamento único pago = 1 uso. A sessão é única na tabela, então
        // o mesmo pagamento nunca vira dois usos.
        if (companyId && session.mode === 'payment' && ADDON_KINDS.includes(String(session.metadata?.addon) as AddonKind)) {
          if (session.payment_status !== 'paid') break
          const ins = await admin.from('addon_purchases').insert({
            company_id: companyId, kind: session.metadata.addon, amount_cents: session.amount_total ?? 0,
            member_price: session.metadata?.member === 'true', stripe_session_id: session.id,
          })
          if (ins.error && (ins.error as { code?: string }).code !== '23505') throw new Error(ins.error.message)
          if (!ins.error) await logAccessEvent(admin, companyId, 'addon_purchased', `Serviço adicional comprado: ${ADDON_LABEL[session.metadata.addon as AddonKind]} (R$ ${((session.amount_total ?? 0) / 100).toFixed(2)}).`)
          break
        }
        if (!companyId || session.mode !== 'subscription') break

        const subscription = await stripe.subscriptions.retrieve(session.subscription as string)
        const priceId = subscription.items.data[0]?.price.id ?? ''
        const lookupKey = subscription.items.data[0]?.price.lookup_key ?? ''
        const billingPlan = billingPlanOf(lookupKey)
        // Planos novos: plano único com tudo ('pro' na coluna plan, que o resto do app usa).
        const plan = billingPlan ? 'pro' : planFromPriceId(priceId)
        const commitmentEndAt = billingPlan === 'annual_commit' ? addMonths(new Date(subscription.start_date * 1000), 12).toISOString() : null

        must(await admin.from('companies').update({
          ...(billingPlan ? { billing_plan: billingPlan, commitment_end_at: commitmentEndAt, early_termination_fee_cents: null } : {}),
          plan,
          stripe_customer_id: session.customer as string,
          stripe_subscription_id: subscription.id,
          subscription_status: subscription.status,
          current_period_start: toIso(subscription.current_period_start),
          current_period_end: toIso(subscription.current_period_end),
          subscription_cancelled_at: null,
          payment_failed_at: null,
        }).eq('id', companyId))
        await logAccessEvent(admin, companyId, 'payment_confirmed', `Assinatura ${plan} confirmada via Stripe — acesso liberado automaticamente.`)

        // DECISAO 2026-10-08: a estrategia so nasce depois do PAGAMENTO (o
        // gratis e diagnostico + 1 video). Antes isso ficava no
        // claim-diagnostic. Dispara a 1a estrategia em segundo plano se a
        // empresa ainda nao tem uma ativa; respeita o interruptor global.
        const cronSecret = Deno.env.get('CRON_SECRET')
        const [{ data: hermesCfg }, { data: activeStrat }] = await Promise.all([
          admin.from('hermes_config').select('auto_strategy_enabled').eq('id', true).maybeSingle(),
          admin.from('marketing_ai_strategies').select('id').eq('company_id', companyId).eq('status', 'active').limit(1).maybeSingle(),
        ])
        if (cronSecret && !activeStrat && (!hermesCfg || hermesCfg.auto_strategy_enabled !== false)) {
          // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
          EdgeRuntime.waitUntil(
            fetch(`${supabaseUrl}/functions/v1/strategy-generate`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'generate', company_id: companyId, cron_secret: cronSecret }),
            }).catch(e => console.error('stripe-webhook: falha ao disparar 1a estrategia:', e))
          )
        }
        break
      }

      // Pagamento assíncrono (ex.: boleto/Pix): a sessão fecha 'unpaid' e o dinheiro confirma depois. Só a apresentação usa.
      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object as Stripe.Checkout.Session
        if (session.metadata?.kind === 'presentation' && session.metadata?.request_id) {
          await markPaid(admin, String(session.metadata.request_id), { sessionId: session.id, amountCents: session.amount_total ?? 0, paidAt: new Date(), currency: session.currency ?? undefined })
        }
        break
      }
      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const priceId = sub.items.data[0]?.price.id ?? ''
        const plan = planFromPriceId(priceId)
        const status = sub.status

        // Só mantém o plano pago se a assinatura estiver active/trialing;
        // caso contrário volta pra 'free' — subscription_status é a fonte
        // de verdade do estado real (past_due, unpaid, canceled etc), plan
        // só reflete o que o cliente pode usar.
        const lk = sub.items.data[0]?.price.lookup_key
        const isNewPlan = !!billingPlanOf(lk)
        const activePlan = ['active', 'trialing'].includes(status) ? (isNewPlan ? 'pro' : plan) : 'free'

        const { data: company, error: upErr } = await admin.from('companies')
          .update({
            plan: activePlan,
            subscription_status: status,
            current_period_start: toIso(sub.current_period_start),
            current_period_end: toIso(sub.current_period_end),
          })
          .eq('stripe_subscription_id', sub.id)
          .select('id, billing_plan, commitment_end_at').maybeSingle()
        if (upErr) throw new Error(upErr.message)
        if (company) {
          await logAccessEvent(admin, company.id, 'subscription_updated', `Status da assinatura no Stripe: ${status}.`)
          // P4: atrasada sem a recusa registrada (evento invoice.payment_failed perdido ou desligado) → a tolerância conta daqui.
          if (status === 'past_due' || status === 'unpaid') {
            must(await admin.from('companies').update({ payment_failed_at: new Date().toISOString() }).eq('id', company.id).is('payment_failed_at', null))
          }
          // Cancelamento agendado antes do fim da fidelidade -> registra a multa (sem cobrar).
          // Se o cliente desfez o cancelamento, limpa a multa registrada.
          const scheduledEnd = sub.cancel_at ?? (sub.cancel_at_period_end ? sub.current_period_end : null)
          if (company.billing_plan === 'annual_commit' && ['active', 'trialing'].includes(status)) {
            if (scheduledEnd) await applyEarlyTerminationFee(admin, company, new Date(scheduledEnd * 1000), 'Cancelamento agendado no Stripe.', sub.items.data[0]?.price.unit_amount)
            else await admin.from('companies').update({ early_termination_fee_cents: null }).eq('id', company.id)
          }
        }
        break
      }

      // P4: pagamento recusado → marca a 1ª recusa (a tolerância de 7 dias conta daqui; recusas seguidas não reiniciam).
      case 'invoice.payment_failed': {
        const inv = event.data.object as Stripe.Invoice
        const subId = typeof inv.subscription === 'string' ? inv.subscription : inv.subscription?.id
        if (!subId) break
        const r = await admin.from('companies').update({ payment_failed_at: new Date().toISOString() })
          .eq('stripe_subscription_id', subId).is('payment_failed_at', null).select('id').maybeSingle()
        must(r)
        if (r.data) await logAccessEvent(admin, r.data.id as string, 'payment_failed', 'Pagamento recusado no Stripe. O acesso continua por até 7 dias; depois, só visualização até pagar.')
        break
      }

      // P4: fatura paga → limpa a recusa.
      case 'invoice.paid': {
        const inv = event.data.object as Stripe.Invoice
        const subId = typeof inv.subscription === 'string' ? inv.subscription : inv.subscription?.id
        if (!subId) break
        const r = await admin.from('companies').update({ payment_failed_at: null })
          .eq('stripe_subscription_id', subId).not('payment_failed_at', 'is', null).select('id').maybeSingle()
        must(r)
        if (r.data) await logAccessEvent(admin, r.data.id as string, 'payment_recovered', 'Pagamento confirmado no Stripe depois de uma recusa.')
        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        const { data: company, error: upErr } = await admin.from('companies')
          .update({ plan: 'free', stripe_subscription_id: null, subscription_status: 'canceled', subscription_cancelled_at: new Date().toISOString() })
          .eq('stripe_subscription_id', sub.id)
          .select('id, billing_plan, commitment_end_at').maybeSingle()
        if (upErr) throw new Error(upErr.message)
        if (company) {
          await logAccessEvent(admin, company.id, 'subscription_cancelled', 'Assinatura cancelada no Stripe.')
          await applyEarlyTerminationFee(admin, company, new Date((sub.ended_at ?? sub.canceled_at ?? Math.floor(Date.now() / 1000)) * 1000), 'Assinatura anual encerrada antes do fim da fidelidade.', sub.items.data[0]?.price.unit_amount)
        }
        break
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err) {
    await admin.from('stripe_events').delete().eq('id', event.id) // deixa o Stripe tentar de novo
    return new Response(String(err), { status: 500 })
  }
})

// Silence unused import warning
void PLAN_PRICE_IDS
