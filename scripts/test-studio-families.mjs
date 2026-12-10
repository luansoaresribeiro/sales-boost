import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-studio-families.mjs — 3 cérebros em todos os tipos (dono, 10/12 (14)).
import { STUDIO_FAMILIES, briefIssues } from '../src/lib/studioFamilies.ts'
import { BRAINS } from '../src/lib/brains.ts'
import { SFX_CATALOG } from '../src/lib/soundDesign.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/studioFamilies.ts', 'utf8'), readFileSync('supabase/functions/_shared/studioFamilies.ts', 'utf8')); ok('cópia do servidor idêntica')
assert.deepEqual(Object.keys(STUDIO_FAMILIES).sort(), ['apresentacao', 'comercial', 'showcase', 'tour'])
for (const f of Object.values(STUDIO_FAMILIES)) {
  assert.equal(BRAINS.find(b => b.family === f.family).number, f.brain)
  assert.ok(f.beats.some(b => b.key === f.hero.beat) && f.creative && f.photography && f.post && f.sfx.some(x => x.kind === 'sting'))
  for (const x of f.sfx) assert.ok(SFX_CATALOG[x.kind], x.kind)
}
ok('os 4 tipos têm manual de etapa: batidas, hero, Criativo, Fotografia, Pós e efeitos (todos do catálogo, sting no logo)')
const valid = (fam) => { const m = STUDIO_FAMILIES[fam]; return { family: fam, beats: m.beats.filter(b => b.key !== 'oferta').map((b, i) => ({ key: b.key, seconds: i === 0 && fam === 'comercial' ? 1.8 : 3 })), heroBeat: m.hero.beat, heroSeconds: m.hero.minSeconds, sfx: m.sfx.map(x => x.kind) } }
for (const fam of Object.keys(STUDIO_FAMILIES)) assert.deepEqual(briefIssues(valid(fam)), [], fam)
ok('uma ficha completa de cada tipo passa (oferta do comercial é opcional)')
const c = valid('comercial')
assert.ok(briefIssues({ ...c, beats: [{ key: 'desejo', seconds: 3 }, ...c.beats.slice(1)] }).some(x => /gancho/.test(x)))
assert.ok(briefIssues({ ...valid('tour'), heroBeat: 'chegada' }).some(x => /hero precisa/.test(x)))
assert.ok(briefIssues({ ...valid('apresentacao'), sfx: ['ui_swish'] }).some(x => /efeito sonoro/.test(x)))
assert.ok(briefIssues({ ...valid('showcase'), beats: [...valid('showcase').beats].reverse() }).some(x => /fora de ordem/.test(x)))
ok('comercial sem gancho, hero no lugar errado, ficha sem efeitos ou fora de ordem são reprovados')
console.log(`\n${n} ok`)
