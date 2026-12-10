import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-showcase-variety.mjs — variedade do Showcase (dono, 10/12 (7)):
// "a gente não pode fazer vídeos iguais".
import { planShots, similarity, varietyIssues, lookChanges, rhythmSeconds, LOOK_BANHEIRO_DIA, CATALOG, APPROACHES, VARIETY_RULES, NOT_AI_PT, VARIETY_RULES_PT } from '../src/lib/showcaseVariety.ts'
import { shotListIssues } from '../src/lib/showcaseEdit.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/showcaseVariety.ts', 'utf8'), readFileSync('supabase/functions/_shared/showcaseVariety.ts', 'utf8')); ok('cópia do servidor idêntica')
const keys = CATALOG.map(c => `${c.scale}/${c.angle}/${c.move}`)
assert.equal(new Set(keys).size, keys.length); assert.equal(new Set(CATALOG.map(c => c.key)).size, CATALOG.length); ok(`catálogo de ${CATALOG.length} planos sem repetição`)
for (const a of APPROACHES) for (const k of [...a.open, ...a.close]) assert.ok(CATALOG.some(c => c.key === k), `${a.key}: ${k}`)
ok('aberturas e fechamentos de cada abordagem existem no catálogo')
// 10 filmes seguidos para o mesmo produto
const history = []
for (let i = 0; i < 10; i++) {
  const f = planShots({ seed: 1000 + i, history })
  assert.deepEqual(shotListIssues(f.shots), [], `filme ${i + 1}: ${shotListIssues(f.shots)}`)
  assert.deepEqual(varietyIssues(f, history), [])
  if (history.length) assert.notEqual(f.approach, history[history.length - 1].approach)
  history.push({ approach: f.approach, shots: f.shots, look: f.look })
}
ok('10 filmes seguidos: todos passam no critério de edição e mudam de abordagem a cada filme')
for (let i = 0; i < history.length; i++) for (let j = Math.max(0, i - VARIETY_RULES.recent); j < i; j++) assert.ok(lookChanges(history[i].look, history[j].look) >= VARIETY_RULES.minLookChanges, `look ${i}x${j}`)
ok(`cada filme muda pelo menos ${VARIETY_RULES.minLookChanges} das 6 dimensões (cenário, luz, lente, energia, ritmo, cor) em relação aos ${VARIETY_RULES.recent} anteriores`)
for (const r of ['constante', 'acelerando', 'pulsado']) { const sec = rhythmSeconds(r); assert.ok(sec.slice(0, -1).every(x => x <= 2.5) && sec.at(-1) === 3 && sec.length >= 7 && sec.length <= 9, r) }
ok('os 3 ritmos ficam dentro do critério de edição (máx. 2,5 s; o último segura 3 s)')
// Retorno do dono (10/12): filme 1 (Revelação) e 2 (Material) — mesmo look e 3 tomadas reaproveitadas — seriam reprovados hoje
const f1 = { approach: 'revelacao', shots: history[0].shots, look: LOOK_BANHEIRO_DIA, takes: ['v-pedra', '4-desejo', 'v-baixo', 'v-cima'] }
const f2 = { approach: 'material', shots: history[1].shots, look: LOOK_BANHEIRO_DIA, takes: ['v-pedra', '4-desejo', 'v-baixo', 'mat-x'] }
const iss = varietyIssues(f2, [f1])
assert.ok(iss.some(x => /mudanças de look/.test(x)) && iss.some(x => /tomada reaproveitada/.test(x))); ok('o par "muito parecido" que o dono viu (mesmo banheiro, mesma câmera, tomadas reaproveitadas) é reprovado')
const noite = planShots({ seed: 5, history: [f1, f2], look: { setting: 'banheiro_noite', light: 'dura', energy: 'decisive', rhythm: 'pulsado', grade: 'ambar_contraste' } })
assert.equal(noite.look.setting, 'banheiro_noite'); assert.equal(noite.shots.length, 9); assert.deepEqual(varietyIssues(noite, [f1, f2]), []); ok('3º filme (banheiro à noite, ritmo pulsado) passa contra os 2 anteriores')
for (let i = 0; i < history.length; i++) for (let j = 0; j < i; j++) assert.ok(similarity(history[i], history[j]) <= (i - j <= VARIETY_RULES.recent ? VARIETY_RULES.maxSharedShare : VARIETY_RULES.maxSharedOld), `${i}x${j}`)
ok(`entre filmes próximos, no máximo ${VARIETY_RULES.maxSharedShare * 100}% dos planos iguais; com os antigos, ${VARIETY_RULES.maxSharedOld * 100}%`)
assert.ok(new Set(history.map(h => h.approach)).size >= 5); ok('os 10 filmes usam pelo menos 5 abordagens diferentes')
const a = planShots({ seed: 7 }), b = planShots({ seed: 7 })
assert.deepEqual(a, b); ok('mesma semente = mesmo filme (dá para refazer igual quando o dono pedir)')
assert.equal(similarity(history[0], history[0]), 1)
assert.ok(varietyIssues(history[0], [history[0]]).some(x => /abordagem/.test(x)) && varietyIssues(history[0], [history[0]]).some(x => /100%/.test(x)))
ok('filme repetido é apontado (mesma abordagem e 100% dos planos)')
assert.equal(planShots({ seed: 3, approach: 'material' }).approach, 'material'); ok('o dono pode escolher a abordagem')
assert.equal(NOT_AI_PT.length, 6); assert.ok(VARIETY_RULES_PT.some(x => x.includes('Revelação')) && VARIETY_RULES_PT[0].includes('cenário')); ok('checklist "não parece IA" e resumo para o Fluxo')
console.log(`\n${n} ok`)
