import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-flow-learning.mjs — aprendizado dos testes no Fluxo (dono, 09/12 (6)).
import { canDecide, flowFor } from '../src/lib/flowLearning.ts'
import { FAMILIES } from '../src/lib/videoRecipes.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/flowLearning.ts', 'utf8'), readFileSync('supabase/functions/_shared/flowLearning.ts', 'utf8')); ok('cópia idêntica em _shared')
assert.ok(canDecide('proposto', 'confirmado') && canDecide('proposto', 'descartado')); ok('o dono confirma ou descarta um aprendizado proposto')
assert.ok(!canDecide('descartado', 'confirmado') && !canDecide('proposto', 'proposto')); ok('descartado não vira regra direto')
assert.ok(canDecide('confirmado', 'proposto') && canDecide('descartado', 'proposto')); ok('dá para desfazer (volta a proposto)')
const T = (id, family, verdict, credits) => ({ id, family, video_type: null, scene: null, title: id, request: {}, result_url: null, credits, verdict, analysis: '', created_at: '' })
const L = (id, family, kind, status) => ({ id, family, video_type: null, kind, rule: id, why: '', test_id: null, status, decided_at: null, created_at: '' })
const f = flowFor('showcase', [T('t1', 'showcase', 'acertou', 35), T('t2', 'showcase', 'errou', 35.5), T('t3', 'tour', 'acertou', 1)],
  [L('a', 'showcase', 'funciona', 'confirmado'), L('b', 'showcase', 'evitar', 'confirmado'), L('c', 'showcase', 'evitar', 'proposto'), L('d', 'showcase', 'funciona', 'descartado'), L('e', 'tour', 'funciona', 'confirmado')])
assert.deepEqual([f.works.map(x => x.id), f.avoid.map(x => x.id), f.proposed.map(x => x.id), f.discarded.map(x => x.id)], [['a'], ['b'], ['c'], ['d']]); ok('só o confirmado vira regra; proposto espera o dono; separado por família')
assert.deepEqual(f.score, { total: 2, ok: 1, credits: 70.5, avg: null }); ok('placar da família: testes, acertos e créditos')
assert.ok(FAMILIES.find(x => x.key === 'showcase').library.length >= 5 && FAMILIES.find(x => x.key === 'tour').library.length >= 5); ok('Showcase e tour têm a sua biblioteca (lista a criar)')
const sql = readFileSync('supabase/migrations/20261210140000_fluxo_aprendizados.sql', 'utf8')
assert.match(sql, /revoke all on public\.flow_learnings from anon, authenticated/); assert.doesNotMatch(sql, /\bdrop\b|\bdelete from\b|\btruncate\b|\bupdate public\./i); ok('migration só acrescenta, sem acesso público')
console.log(`\n${n} ok`)
