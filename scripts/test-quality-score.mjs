import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-quality-score.mjs — checagem criativa com nota (dono, 09/12 (7)).
import { average, CRITERIA, deliveryVerdict, validScores, weakCriteria } from '../src/lib/qualityScore.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/qualityScore.ts', 'utf8'), readFileSync('supabase/functions/_shared/qualityScore.ts', 'utf8')); ok('cópia idêntica em _shared')
assert.equal(CRITERIA.length, 8); ok('8 critérios')
const S = (v, o = {}) => ({ ...Object.fromEntries(CRITERIA.map(c => [c, v])), ...o })
assert.ok(validScores(S(4)) && !validScores(S(6)) && !validScores(S(4.5)) && !validScores({ luz: 4 })); ok('nota inteira de 1 a 5 em todos os critérios')
const base = { techOk: true, highRisk: false, retriesLeft: 1, withinBudget: true }
assert.equal(deliveryVerdict({ ...base, scores: S(4) }).verdict, 'entregar'); ok('média 4 e nada abaixo de 3: entrega sozinho')
assert.equal(deliveryVerdict({ ...base, scores: S(5, { som: 2 }) }).verdict, 'refazer'); assert.deepEqual(weakCriteria(S(5, { som: 2 })), ['som']); ok('um critério abaixo de 3 refaz, mesmo com média alta')
assert.equal(average(S(4, { luz: 3, som: 3 })), 3.75); assert.equal(deliveryVerdict({ ...base, scores: S(4, { luz: 3, som: 3 }) }).verdict, 'refazer'); ok('média abaixo de 4 refaz')
assert.equal(deliveryVerdict({ ...base, retriesLeft: 0, scores: S(3) }).verdict, 'segurar'); assert.equal(deliveryVerdict({ ...base, withinBudget: false, scores: S(3) }).verdict, 'segurar'); ok('sem tentativa ou fora do teto: segura e avisa o dono')
assert.equal(deliveryVerdict({ ...base, highRisk: true, scores: S(5) }).verdict, 'segurar'); ok('alto risco sempre vai para o dono, mesmo com nota 5')
assert.equal(deliveryVerdict({ ...base, techOk: false, scores: S(5) }).verdict, 'refazer'); assert.equal(deliveryVerdict({ ...base, techOk: false, retriesLeft: 0, scores: S(5) }).verdict, 'segurar'); ok('checagem técnica vem antes da nota')
assert.match(readFileSync('supabase/migrations/20261210160000_nota_criativa.sql', 'utf8'), /add column if not exists scores jsonb/); ok('migration só acrescenta a coluna')
console.log(`\n${n} ok`)
