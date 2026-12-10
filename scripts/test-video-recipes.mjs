import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-video-recipes.mjs — aba Fluxo / receitas (dono, 09/12 (5)).
import { FAMILIES, TYPE_RECIPES, missingRecipes, recipeOf } from '../src/lib/videoRecipes.ts'
import { VIDEO_TYPES } from '../src/lib/videoTypes.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.deepEqual(missingRecipes(), []); ok('todo tipo de vídeo oferecido tem receita')
assert.deepEqual(FAMILIES.map(f => f.key), ['apresentacao', 'showcase', 'comercial', 'tour']); ok('4 famílias: empresa, produto, comercial, espaço')
for (const f of FAMILIES) for (const k of ['center', 'approach', 'cost']) assert.ok(f[k]?.length > 10, `${f.key}.${k}`)
for (const f of FAMILIES) for (const k of ['inputs', 'pipeline', 'always', 'never', 'qc', 'failure']) assert.ok(f[k].length >= 2, `${f.key}.${k}`)
ok('cada família tem centro, abordagem, entradas, etapas, sempre/nunca, checagem, falha e custo')
for (const t of VIDEO_TYPES) { const r = recipeOf(t.key); assert.equal(r.family, t.line ?? 'apresentacao'); assert.equal(r.scenes.length, t.beats.length, `${t.key}: cenas da receita = partes do tipo`) }
ok('receita de cada tipo na família certa e com uma cena por parte do roteiro-base')
assert.match(FAMILIES.find(f => f.key === 'showcase').center, /PRODUTO é o centro/); assert.match(FAMILIES.find(f => f.key === 'tour').center, /EXPERIÊNCIA/); ok('Showcase centrado no produto; tour na experiência')
assert.ok(TYPE_RECIPES.every(r => r.scenes.every(s => s.beat && s.how))); ok('toda cena com nome e como fazer')
console.log(`\n${n} ok`)
