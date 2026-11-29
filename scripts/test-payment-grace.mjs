import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-payment-grace.mjs
// P4 (dono, 24/11): pagamento em dia — 7 dias de tolerância depois da recusa; contas antigas e liberadas à mão continuam.
import { subscriptionAllows, GRACE_DAYS } from '../supabase/functions/_shared/paymentGrace.ts'
import { hasPaidAccess } from '../supabase/functions/_shared/access.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

const NOW = Date.parse('2026-11-29T12:00:00Z'), day = 86_400_000
const ago = (d) => new Date(NOW - d * day).toISOString()
assert.equal(GRACE_DAYS, 7)
assert.ok(subscriptionAllows('active', null, NOW) && subscriptionAllows('trialing', null, NOW)); ok('pago (active/trialing) libera')
assert.ok(!subscriptionAllows(null, null, NOW) && !subscriptionAllows('', null, NOW)); ok('sem assinatura não libera')
assert.ok(!subscriptionAllows('canceled', null, NOW) && !subscriptionAllows('incomplete', null, NOW) && !subscriptionAllows('incomplete_expired', null, NOW) && !subscriptionAllows('paused', null, NOW)); ok('cancelado / incompleto / pausado não libera')
assert.ok(subscriptionAllows('past_due', ago(3), NOW) && subscriptionAllows('unpaid', ago(7), NOW)); ok('atrasado até 7 dias ainda libera')
assert.ok(!subscriptionAllows('past_due', ago(7.01), NOW) && !subscriptionAllows('unpaid', ago(30), NOW)); ok('atrasado há mais de 7 dias: só visualização')
assert.ok(subscriptionAllows('past_due', null, NOW)); ok('atrasado sem a data da recusa (evento perdido) não tranca na hora')

assert.equal(readFileSync('supabase/functions/_shared/paymentGrace.ts', 'utf8'), readFileSync('src/lib/paymentGrace.ts', 'utf8')); ok('regra da tela = regra do servidor (cópia idêntica)')

// hasPaidAccess de verdade, com banco falso.
const admin = (co, source = 'none') => ({
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: co, error: null }) }) }) }),
  rpc: () => ({ maybeSingle: async () => ({ data: { source }, error: null }) }),
})
const nova = { created_at: '2026-11-01T00:00:00Z', manual_access: false }
assert.equal(await hasPaidAccess(admin({ ...nova, subscription_status: null }), 'c'), false); ok('conta nova sem pagamento: bloqueada no servidor')
assert.equal(await hasPaidAccess(admin({ ...nova, subscription_status: 'active' }, 'paid'), 'c'), true); ok('conta paga: liberada')
assert.equal(await hasPaidAccess(admin({ ...nova, subscription_status: 'canceled' }), 'c'), false); ok('assinatura cancelada: bloqueada')
assert.equal(await hasPaidAccess(admin({ ...nova, subscription_status: 'past_due', payment_failed_at: new Date(Date.now() - 8 * day).toISOString() }), 'c'), false); ok('atrasado > 7 dias: bloqueado')
assert.equal(await hasPaidAccess(admin({ ...nova, subscription_status: 'past_due', payment_failed_at: new Date(Date.now() - 2 * day).toISOString() }), 'c'), true); ok('atrasado há 2 dias: ainda liberado')
assert.equal(await hasPaidAccess(admin({ created_at: '2026-09-01T00:00:00Z', subscription_status: 'canceled' }), 'c'), true); ok('conta antiga (antes de 06/10) continua liberada')
assert.equal(await hasPaidAccess(admin({ ...nova, manual_access: true, subscription_status: 'canceled' }), 'c'), true); ok('liberada à mão pelo Owner continua liberada')
assert.equal(await hasPaidAccess(admin({ ...nova, manual_access: true }, 'blocked'), 'c'), false); ok('bloqueio do Owner vence tudo')

// Webhook: trata recusa e pagamento, não repete evento.
const wh = readFileSync('supabase/functions/stripe-webhook/index.ts', 'utf8')
assert.ok(wh.includes("case 'invoice.payment_failed'") && wh.includes("case 'invoice.paid'")); ok('webhook trata invoice.payment_failed e invoice.paid')
assert.ok(wh.includes("from('stripe_events').insert") && wh.includes("'23505'")); ok('webhook ignora evento repetido')
assert.ok(wh.includes(".is('payment_failed_at', null)")); ok('recusas seguidas não reiniciam a tolerância')
console.log(`\n${n} ok`)
