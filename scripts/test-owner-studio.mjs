import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-owner-studio.mjs
// Painel do dono (02/12): plano, vídeos, nível e receita do mês com as mesmas regras do cliente.
import { companyStudio, overview, planOf, PLAN_PRICE_CENTS } from '../supabase/functions/_shared/ownerStudio.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
const M = Date.parse('2026-12-01T00:00:00Z'), NOW = Date.parse('2026-12-02T12:00:00Z')
const A = { id: 'a', created_at: '2026-11-01T00:00:00Z', subscription_status: 'active', manual_access: false, access_blocked_at: null }
const B = { id: 'b', created_at: '2026-12-01T10:00:00Z', subscription_status: null, manual_access: true, access_blocked_at: null }
const C = { id: 'c', created_at: '2026-10-01T00:00:00Z', subscription_status: 'active', manual_access: false, access_blocked_at: '2026-11-20T00:00:00Z' }
const D = { id: 'd', created_at: '2026-11-25T00:00:00Z', subscription_status: 'canceled', manual_access: false, access_blocked_at: null }
assert.deepEqual([A, B, C, D].map(planOf), ['subscriber', 'manual', 'blocked', 'free']); ok('plano: bloqueio vence; assinatura em dia; liberado à mão; grátis')
const r = {
  tours: [{ company_id: 'a', created_at: '2026-11-20T00:00:00Z' }, { company_id: 'a', created_at: '2026-12-01T09:00:00Z' }],
  staging: [{ company_id: 'b', created_at: '2026-12-02T08:00:00Z' }],
  creatives: [{ company_id: 'a', created_at: '2026-12-01T11:00:00Z', downloaded_at: '2026-12-01T12:00:00Z' }, { company_id: 'd', created_at: '2026-11-28T00:00:00Z', downloaded_at: null }],
  downloads: [{ company_id: 'a', created_at: '2026-12-01T10:00:00Z' }],
  addons: [{ company_id: 'd', status: 'paid', amount_cents: 900, created_at: '2026-12-01T05:00:00Z' }, { company_id: 'd', status: 'used', amount_cents: 9700, created_at: '2026-11-15T00:00:00Z' }, { company_id: 'a', status: 'refunded', amount_cents: 600, created_at: '2026-12-01T06:00:00Z' }],
}
const sa = companyStudio(A, r, M)
assert.equal(sa.videos_total, 2); assert.equal(sa.videos_month, 1); assert.equal(sa.creatives_month, 1); assert.equal(sa.downloads, 2)
assert.equal(sa.xp, (2 * 100 + 1 * 20) * 2); assert.equal(sa.level, 'bronze'); assert.equal(sa.last_generation_at, '2026-12-01T11:00:00Z'); ok('cliente: vídeos, criativos, downloads e XP em dobro do assinante')
assert.equal(sa.addons_bought, 0); ok('avulso devolvido não conta')
const sd = companyStudio(D, r, M)
assert.equal(sd.addons_bought, 2); assert.equal(sd.addon_revenue_cents, 10600); ok('avulsos: pagos e usados contam na receita')
const o = overview([A, B, C, D], r, M, NOW)
assert.equal(o.subscribers, 1); assert.equal(o.free, 1); assert.equal(o.manual, 1); assert.equal(o.blocked, 1); ok('contagem por plano (bloqueado não conta como assinante)')
assert.equal(o.subscriptions_month_cents, PLAN_PRICE_CENTS); assert.equal(o.addons_month_cents, 900); assert.equal(o.revenue_month_cents, 19900 + 900); ok('receita do mês = assinantes × R$ 199 + avulsos pagos no mês')
assert.equal(o.videos_month, 2); assert.equal(o.creatives_month, 1); assert.equal(o.downloads_month, 2); assert.equal(o.new_week, 1); ok('vídeos, criativos, downloads do mês e contas novas na semana')
console.log(`\n${n} ok`)
