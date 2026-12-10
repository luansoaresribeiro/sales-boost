import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-showcase-edit.mjs — critério de direção e edição do Cérebro 01 (dono, 10/12).
import { shotListIssues, SHOT_RULES, EDIT_RULES_PT, beats, beatSeconds } from '../src/lib/showcaseEdit.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/showcaseEdit.ts', 'utf8'), readFileSync('supabase/functions/_shared/showcaseEdit.ts', 'utf8')); ok('cópia do servidor idêntica')
const s = (id, scale, angle, move, seconds = 1.8, transition = 'corte') => ({ id, scale, angle, move, seconds, transition })
const good = [s('1', 'geral', 'frente', 'aproximacao', 2.4, 'escurecer'), s('2', 'medio', 'tres_quartos', 'lateral'), s('3', 'medio', 'cima', 'descendo'), s('4', 'close', 'baixo', 'rente'), s('5', 'macro', 'frente', 'luz_varrendo'), s('6', 'macro', 'tres_quartos', 'foco'), s('7', 'close', 'perfil', 'lateral'), s('8', 'geral', 'frente', 'afastamento', 3)]
assert.deepEqual(shotListIssues(good), []); ok('filme com 8 planos variados e cortes secos passa')
const v2 = [s('1', 'geral', 'frente', 'aproximacao', 4, 'escurecer'), s('2', 'geral', 'frente', 'lateral', 4, 'fusao'), s('3', 'macro', 'frente', 'aproximacao', 4, 'fusao'), s('4', 'geral', 'frente', 'afastamento', 5, 'fusao')]
const iss = shotListIssues(v2)
for (const re of [/4 planos/, /escala/, /ângulo/, /fusão/, /premium/, /4 s/]) assert.ok(iss.some(x => re.test(x)), re)
ok('o filme v2 (4 planos de 4 s com fusão, tudo de frente) é reprovado pelos motivos certos')
assert.ok(shotListIssues([...good.slice(0, 7), s('8', 'geral', 'frente', 'aproximacao', 2)]).some(x => /repetido/.test(x))); ok('plano repetido é apontado')
assert.ok(shotListIssues(good.map((x, i) => i === 3 ? { ...x, transition: 'escurecer' } : x)).some(x => /escurece no meio/.test(x))); ok('escurecer só no começo')
assert.equal(beatSeconds(100), 0.6); assert.equal(beats(3), 1.8); assert.equal(beats(4), 2.4); ok('grade de 100 BPM: plano de 3 ou 4 batidas = 1,8 s ou 2,4 s')
assert.equal(EDIT_RULES_PT.length, 6); assert.ok(EDIT_RULES_PT[0].includes('Corte seco')); assert.equal(SHOT_RULES.shots[0], 7); ok('resumo em português para o Fluxo')
console.log(`\n${n} ok`)
