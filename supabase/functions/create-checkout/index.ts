import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@14?target=deno'
import { hasPaidAccess } from '../_shared/access.ts'
import { ADDON_KINDS, ADDON_PRICE_CENTS, type AddonKind, addonLookupKey } from '../_shared/addonCredit.ts'
import { finalPriceCents } from '../_shared/videoXp.ts'
import { companyVideoXp } from '../_shared/videoXpData.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Planos (decisão do dono, 2026-10-07; preço do corretor 2026-10-11). O price
// é buscado no Stripe pelo lookup_key — não há mais env de price id. A faixa
// vem de business_types.plan_tier (pelo tipo de negócio da empresa). Os
// valores da tela estão em src/lib/pricing.ts. Secret: STRIPE_SECRET_KEY.
type Tier = 'padrao' | 'corretor'
const TIERS: Record<Tier, { keys: Record<string, string>; coupon: string; annual: string }> = {
  // Dono, 30/11: plano pago único de R$ 199/mês, sem fidelidade, para imobiliária e corretor; sem anual e sem cupom.
  padrao: { keys: { monthly: 'sb_monthly_199' }, coupon: '', annual: '' },
  corretor: { keys: { monthly: 'sb_monthly_199' }, coupon: '', annual: '' },
}
const COUPON_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

const commitmentMessage = (annual: string) =>
  `Plano anual com fidelidade de 12 meses, cobrado mensalmente (${annual}/mês). ` +
  'Se você cancelar antes de completar os 12 meses, será devida uma multa de 30% do valor das mensalidades restantes ' +
  `(30% × meses restantes × ${annual}). Ao confirmar, você declara que leu e concorda com esta condição.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Unauthorized' }, 401)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? supabaseAnonKey
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')

    if (!stripeKey) return json({ error: 'Stripe não configurado.' }, 503)

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: { user }, error: userErr } = await userClient.auth.getUser()
    if (userErr || !user) return json({ error: 'Unauthorized' }, 401)

    const { plan, addon, success_url, cancel_url } = await req.json()
    const isAddon = typeof addon === 'string' && ADDON_KINDS.includes(addon as AddonKind)
    if (!isAddon && (typeof plan !== 'string' || !TIERS.padrao.keys[plan])) return json({ error: 'Plano inválido.' }, 400)

    const admin = createClient(supabaseUrl, serviceKey)
    const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' })

    const { data: company } = await admin
      .from('companies')
      .select('id, business_name, business_type, stripe_customer_id, billing_plan, coupon_offer_shown_at')
      .eq('user_id', user.id)
      .maybeSingle()

    if (!company) return json({ error: 'Empresa não encontrada.' }, 404)

    // Serviço adicional avulso (dono, 30/11 (4)): qualquer conta compra 1 tour ou 1 cômodo mobiliado, pagamento único.
    // Quem tem o plano pago em dia paga o preço de assinante. O uso é gravado pelo stripe-webhook (addon_purchases).
    if (isAddon) {
      const kind = addon as AddonKind
      const member = await hasPaidAccess(admin, company.id)
      const { data: acc } = await admin.from('companies').select('access_blocked_at, subscription_status').eq('id', company.id).maybeSingle()
      if (acc?.access_blocked_at) return json({ error: 'Conta bloqueada.' }, 403)
      const isMember = member && ['active', 'trialing'].includes(String(acc?.subscription_status ?? ''))
      const found = await stripe.prices.list({ lookup_keys: [addonLookupKey(kind, isMember)], active: true, limit: 1 })
      const addonPrice = found.data[0]
      if (!addonPrice) return json({ error: 'Preço do serviço não encontrado no Stripe.' }, 503)
      // Desconto do nível (XP de vídeo, dono 30/11 (7)): preço calculado no servidor, teto de 40% sobre o cheio.
      const { xp } = await companyVideoXp(admin, company.id)
      const p = ADDON_PRICE_CENTS[kind]
      const unitCents = finalPriceCents(p.full, p.member, isMember, xp)
      const productId = typeof addonPrice.product === 'string' ? addonPrice.product : addonPrice.product.id
      const lineItem = unitCents === addonPrice.unit_amount
        ? { price: addonPrice.id, quantity: 1 }
        : { price_data: { currency: 'brl', product: productId, unit_amount: unitCents }, quantity: 1 }
      let cust = company.stripe_customer_id
      if (!cust) {
        const c = await stripe.customers.create({ email: user.email, name: company.business_name, metadata: { company_id: company.id, user_id: user.id } })
        cust = c.id
        await admin.from('companies').update({ stripe_customer_id: cust }).eq('id', company.id)
      }
      const site = Deno.env.get('SITE_URL') ?? 'https://getsaleboost.com'
      const s = await stripe.checkout.sessions.create({
        customer: cust,
        mode: 'payment',
        line_items: [lineItem],
        client_reference_id: company.id,
        success_url: success_url ?? `${site}/dashboard/tour-virtual?addon=ok`,
        cancel_url: cancel_url ?? `${site}/dashboard/tour-virtual`,
        metadata: { company_id: company.id, addon: kind, member: isMember ? 'true' : 'false', xp: String(xp) },
      })
      return json({ url: s.url })
    }

    const { data: bt } = await admin.from('business_types').select('plan_tier').eq('label', company.business_type ?? '').maybeSingle()
    const tier = TIERS[(bt?.plan_tier === 'corretor' ? 'corretor' : 'padrao') as Tier]
    const prices = await stripe.prices.list({ lookup_keys: [tier.keys[plan]], active: true, limit: 1 })
    const priceId = prices.data[0]?.id
    if (!priceId) return json({ error: 'Preço do plano não encontrado no Stripe.' }, 503)

    // Get or create Stripe customer
    let customerId = company.stripe_customer_id
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: company.business_name,
        metadata: { company_id: company.id, user_id: user.id },
      })
      customerId = customer.id
      await admin.from('companies').update({ stripe_customer_id: customerId }).eq('id', company.id)
    }

    // Cupom do 1º mês: só no mensal, só se a oferta foi vista há no máximo 7 dias
    // (conferido aqui, no servidor) e só pra quem nunca assinou antes.
    const shownAt = company.coupon_offer_shown_at ? new Date(company.coupon_offer_shown_at).getTime() : NaN
    const couponValid = !!tier.coupon && plan === 'monthly' && !company.billing_plan
      && Number.isFinite(shownAt) && shownAt <= Date.now() && Date.now() - shownAt <= COUPON_WINDOW_MS

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: company.id,
      success_url: success_url ?? `${Deno.env.get('SITE_URL') ?? 'https://getsaleboost.com'}/planos?upgrade=success`,
      cancel_url: cancel_url ?? `${Deno.env.get('SITE_URL') ?? 'https://getsaleboost.com'}/planos`,
      ...(couponValid ? { discounts: [{ coupon: tier.coupon }] } : {}),
      ...(plan === 'annual_commit' ? { custom_text: { submit: { message: commitmentMessage(tier.annual) } } } : {}),
      metadata: { company_id: company.id, plan },
      subscription_data: {
        metadata: { company_id: company.id, plan },
      },
    })

    return json({ url: session.url })
  } catch (err) {
    return json({ error: String(err) }, 500)
  }
})

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
