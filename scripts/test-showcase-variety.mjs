import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-showcase-variety.mjs — variedade do Showcase (dono, 10/12 (7)):
// "a gente não pode fazer vídeos iguais".
import { planShots, similarity, varietyIssues, CATALOG, APPROACHES, VARIETY_RULES, NOT_AI_PT, VARIETY_RULES_PT } from '../src/lib/showcaseVariety.ts'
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
  history.push({ approach: f.approach, shots: f.shots })
}
ok('10 filmes seguidos: todos passam no critério de edição e mudam de abordagem a cada filme')
for (let i = 0; i < history.length; i++) for (let j = 0; j < i; j++) assert.ok(similarity(history[i], history[j]) <= VARIETY_RULES.maxSharedShare, `${i}x${j}`)
ok(`nenhum par dos 10 filmes divide mais de ${VARIETY_RULES.maxSharedShare * 100}% dos planos`)
assert.ok(new Set(history.map(h => h.approach)).size >= 5); ok('os 10 filmes usam pelo menos 5 abordagens diferentes')
const a = planShots({ seed: 7 }), b = planShots({ seed: 7 })
assert.deepEqual(a, b); ok('mesma semente = mesmo filme (dá para refazer igual quando o dono pedir)')
assert.equal(similarity(history[0], history[0]), 1)
assert.ok(varietyIssues(history[0], [history[0]]).some(x => /abordagem/.test(x)) && varietyIssues(history[0], [history[0]]).some(x => /100%/.test(x)))
ok('filme repetido é apontado (mesma abordagem e 100% dos planos)')
assert.equal(planShots({ seed: 3, approach: 'material' }).approach, 'material'); ok('o dono pode escolher a abordagem')
assert.equal(NOT_AI_PT.length, 6); assert.ok(VARIETY_RULES_PT[0].includes('Revelação')); ok('checklist "não parece IA" e resumo para o Fluxo')
console.log(`\n${n} ok`)
