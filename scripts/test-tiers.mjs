import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-tiers.mjs
// Três níveis (dono, 30/11): grátis = inteligência e planejamento; pago = posts, análises e o resto; adicionais só com plano.
import { featureAllowed, FEATURE_LEVEL } from '../supabase/functions/_shared/tiers.ts'
import { hasFeatureAccess } from '../supabase/functions/_shared/access.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

for (const f of ['market_intel', 'opportunities', 'strategy']) assert.ok(featureAllowed(false, f), f)
ok('grátis: notícias, oportunidades e estratégia liberadas')
for (const f of ['posts', 'publish', 'analyses', 'reports', 'other']) assert.ok(!featureAllowed(false, f) && featureAllowed(true, f), f)
ok('posts, publicação, análises e relatórios só no plano pago')
for (const f of ['addon_tour', 'addon_staging', 'addon_campaign']) assert.ok(FEATURE_LEVEL[f] === 'addon' && !featureAllowed(false, f) && featureAllowed(true, f), f)
ok('Additional Services marcados como addon (a compra avulsa é conferida em addonCredit)')
assert.equal(readFileSync('supabase/functions/_shared/tiers.ts', 'utf8'), readFileSync('src/lib/tiers.ts', 'utf8')); ok('regra da tela = regra do servidor (cópia idêntica)')

// Servidor de verdade, com banco falso: conta nova sem pagar.
const admin = (co, source = 'none') => ({
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: co, error: null }) }) }) }),
  rpc: () => ({ maybeSingle: async () => ({ data: { source }, error: null }) }),
})
const gratis = { created_at: '2026-11-20T00:00:00Z', manual_access: false, subscription_status: null, access_blocked_at: null }
assert.equal(await hasFeatureAccess(admin(gratis), 'c', 'strategy'), true)
assert.equal(await hasFeatureAccess(admin(gratis), 'c', 'opportunities'), true)
assert.equal(await hasFeatureAccess(admin(gratis), 'c', 'market_intel'), true); ok('conta grátis: o servidor roda a inteligência')
assert.equal(await hasFeatureAccess(admin(gratis), 'c', 'posts'), false)
assert.equal(await hasFeatureAccess(admin(gratis), 'c', 'addon_tour'), false); ok('conta grátis: post e tour recusados')
const bloqueada = { ...gratis, access_blocked_at: '2026-11-29T00:00:00Z' }
assert.equal(await hasFeatureAccess(admin(bloqueada, 'blocked'), 'c', 'strategy'), false); ok('conta bloqueada não roda nem a inteligência')
const paga = { ...gratis, subscription_status: 'active' }
assert.equal(await hasFeatureAccess(admin(paga, 'paid'), 'c', 'posts'), true); ok('conta paga: posts liberados')

// Tela: o guarda deixa a conta grátis chamar a inteligência e segura o resto.
const guard = readFileSync('src/lib/showcaseGuard.ts', 'utf8')
assert.ok(!/^\s*'strategy-generate':/m.test(guard) && !/^\s*'detect-opportunities':/m.test(guard)); ok('tela: estratégia e oportunidades não são bloqueadas no grátis')
assert.ok(guard.includes("'marketing-ai': { exceptActions: ['run_opportunities'] }")); ok('tela: no Marketing AI só "achar oportunidades" passa no grátis')
assert.ok(/^\s*'creative-generate': null/m.test(guard) && /^\s*'catalog-package': null/m.test(guard)); ok('tela: posts continuam bloqueados no grátis')

// Furos de custo fechados: agendamentos de análise pulam a conta grátis.
for (const f of ['insights-collect', 'monitor-web-mentions', 'analyze-reviews', 'monitor-competitor-social', 'site-diagnosis', 'apify-sync']) {
  assert.ok(readFileSync(`supabase/functions/${f}/index.ts`, 'utf8').includes('hasPaidAccess') || readFileSync(`supabase/functions/${f}/index.ts`, 'utf8').includes('requirePaidAccess'), f)
}
ok('análises extras (insights, menções, avaliações, concorrentes, site, coleta) só para quem paga')
const oc = readFileSync('supabase/functions/_shared/opportunityCron.ts', 'utf8')
assert.ok(oc.includes("hasFeatureAccess(admin, c.id, 'opportunities')") && oc.includes('dispatch && paid')); ok('agendamento: grátis acha oportunidades, mas plano e posts só para quem paga')
const cg = readFileSync('supabase/functions/creative-generate/index.ts', 'utf8')
assert.ok(cg.includes(".in('id', candidates).eq('auto_strategy', true)")); ok('posts da semana pulam conta com o automático desligado (contas de teste)')
console.log(`\n${n} ok`)
