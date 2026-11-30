import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-video-xp.mjs
// XP de vídeo e desconto por nível (dono, 30/11 (7)).
import { videoXp, levelOf, discountPct, priceWithDiscount, finalPriceCents, MAX_DISCOUNT_PCT } from '../supabase/functions/_shared/videoXp.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('supabase/functions/_shared/videoXp.ts', 'utf8'), readFileSync('src/lib/videoXp.ts', 'utf8')); ok('regra da tela = regra do servidor')
assert.equal(videoXp(1, 0, false), 100); assert.equal(videoXp(1, 1, false), 120); assert.equal(videoXp(1, 1, true), 240); ok('vídeo 100 XP, download 20, assinante em dobro')
assert.equal(levelOf(0).level.key, 'bronze'); assert.equal(levelOf(500).level.key, 'prata'); assert.equal(levelOf(1500).level.key, 'ouro'); assert.equal(levelOf(4000).level.key, 'diamante'); ok('níveis 0/500/1500/4000')
assert.equal(levelOf(4000).next, null); assert.equal(levelOf(400).toNext, 100); ok('quanto falta para o próximo')
assert.equal(discountPct(false, 0), 0); assert.equal(discountPct(false, 500), 5); assert.equal(discountPct(false, 4000), 15); ok('grátis: só o desconto do nível')
assert.equal(discountPct(true, 0), 30); assert.equal(discountPct(true, 1500), 40); assert.equal(discountPct(true, 4000), MAX_DISCOUNT_PCT); ok('assinante: 30% + nível, teto 40%')
assert.equal(priceWithDiscount(9700, 40), 5820); assert.equal(priceWithDiscount(9700, 99), 5820); ok('preço com desconto nunca passa do teto')
const home = readFileSync('src/pages/dashboard/MarketingAiHubPage.tsx', 'utf8')
assert.ok(home.includes('<StudioHome') && !home.includes('<ContentPipeline') && !home.includes('<CommercialFunnel')); ok('painel mostra o Estúdio, não o funil de posts/leads')
const pend = readFileSync('src/lib/usePendencias.ts', 'utf8')
assert.ok(pend.includes('const POSTS_ON = false') && pend.includes('const META_ON = false')); ok('sino não cobra aprovação nem Instagram')
assert.ok(readFileSync('src/pages/dashboard/DashboardLayout.tsx', 'utf8').includes('<SmartPopup />')); ok('pop-up inteligente no lugar do diário')
assert.equal(finalPriceCents(9700, 6700, true, 0), 6700); assert.equal(finalPriceCents(9700, 6700, false, 0), 9700); ok('sem nível: R$ 97 avulso, R$ 67 assinante')
assert.equal(finalPriceCents(9700, 6700, false, 500), 9215); ok('grátis Prata: 97 − 5% do cheio')
assert.equal(finalPriceCents(9700, 6700, true, 4000), 5820); ok('assinante Diamante: para no teto de 40%')
const cc = readFileSync('supabase/functions/create-checkout/index.ts', 'utf8')
assert.ok(cc.includes('finalPriceCents(p.full, p.member, isMember, xp)') && cc.includes('price_data')); ok('checkout cobra o preço com desconto do nível, calculado no servidor')
const bp = readFileSync('supabase/functions/business-progress/index.ts', 'utf8')
assert.ok(bp.includes("body.dedupe_key = `video_downloaded:${vid}`") && bp.includes(".eq('status', 'completed')")); ok('download só conta vídeo pronto da conta, 1 vez por vídeo')
console.log(`\n${n} ok`)
