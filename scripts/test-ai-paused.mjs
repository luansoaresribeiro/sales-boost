import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-ai-paused.mjs
// IA pausada (28/11): botão do dono → 503 com texto claro; agendamento → pula; IA normal → segue.
import { aiPausedDecision, aiPausedBody, isAiPaused, AI_PAUSED_CODE } from '../supabase/functions/_shared/aiPaused.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(aiPausedDecision(false, 'manual'), 'go'); assert.equal(aiPausedDecision(false, 'internal'), 'go'); ok('IA normal: tudo segue')
assert.equal(aiPausedDecision(true, 'manual'), 'refuse'); ok('IA pausada + botão do dono: recusa')
assert.equal(aiPausedDecision(true, 'internal'), 'skip'); ok('IA pausada + agendamento: pula sem erro')

const pt = aiPausedBody('pt'), en = aiPausedBody('en-US'), none = aiPausedBody(null)
assert.equal(pt.code, AI_PAUSED_CODE); assert.match(pt.error, /pausada/); assert.match(en.error, /paused/); assert.equal(none.error, pt.error)
for (const b of [pt, en]) assert.ok(!/sozinha|on its own/i.test(b.error), 'não promete volta sozinha')
ok('texto em PT/EN, sem prometer volta sozinha')

const fake = (row, fail = false) => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { if (fail) throw new Error('x'); return { data: row } } }) }) }) })
assert.equal(await isAiPaused(fake({ enabled: true })), true)
assert.equal(await isAiPaused(fake({ enabled: false })), false)
assert.equal(await isAiPaused(fake(null)), false)
assert.equal(await isAiPaused(fake(null, true)), false)
ok('interruptor lido; sem linha ou erro de leitura = segue')

// As 4 funções que gastam IA olham o interruptor; a faixa não promete "volta sozinha".
for (const f of ['creative-generate', 'catalog-package', 'strategy-generate', 'content-test']) {
  const src = readFileSync(new URL(`../supabase/functions/${f}/index.ts`, import.meta.url), 'utf8')
  assert.ok(src.includes("from '../_shared/aiPaused.ts'") && src.includes('aiPausedDecision('), `${f} não olha ai_paused`)
}
const cg = readFileSync(new URL('../supabase/functions/creative-generate/index.ts', import.meta.url), 'utf8')
assert.ok(/body\.action !== 'make_now_options' && aiPausedDecision\(aiPaused, 'manual'\)/.test(cg)); ok('creative-generate: opções do "Gerar agora" seguem, geração recusa')
assert.ok(/body\.action !== 'video_tick'/.test(cg)); ok('creative-generate: acompanhamento de vídeo já pago continua')
const banner = readFileSync(new URL('../src/pages/dashboard/AiPausedBanner.tsx', import.meta.url), 'utf8')
assert.ok(!/volta sozinha|resume on its own/.test(banner)); ok('faixa do painel sem "volta sozinha"')
for (const f of ['MakeNowPicker', 'FormatsLibrary']) {
  const src = readFileSync(new URL(`../src/pages/dashboard/marketingAi/${f}.tsx`, import.meta.url), 'utf8')
  assert.ok(src.includes('useAiPaused()') && /disabled=\{[^}]*aiPaused/.test(src), `${f} não desliga o botão`)
}
ok('botões "Gerar agora" desligados com a IA pausada')
console.log(`\n${n} testes ok`)
