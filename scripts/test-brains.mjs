import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-brains.mjs — cérebros de produção (dono, 09/12 (12)).
import { BRAINS, UNIVERSAL, FINAL_TEST, FINAL_TEST_PT, brainOf, brainSections, brainPrompt } from '../src/lib/brains.ts'
import { FAMILIES } from '../src/lib/videoRecipes.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/brains.ts', 'utf8'), readFileSync('supabase/functions/_shared/brains.ts', 'utf8')); ok('cópia do servidor idêntica')
assert.deepEqual(BRAINS.map(b => b.family).sort(), FAMILIES.map(f => f.key).sort()); ok('um cérebro para cada família de vídeo')
assert.deepEqual(BRAINS.map(b => b.number), ['01', '02', '03', '04']); assert.ok(BRAINS.slice(0, 3).every(b => !b.draft) && BRAINS[3].draft && BRAINS[3].accepted === '10/12'); ok('01–03 do dono; 04 Comercial é texto do agente aceito por enquanto')
for (const b of BRAINS) {
  const t = brainSections(b.text).map(s => s.title)
  assert.equal(t[0], 'ROLE & IDENTITY'); assert.ok(t.some(x => /QUALITY STANDARD$/.test(x)))
  assert.ok(b.principle.length > 40 && b.pt.principle.length > 20 && b.pt.does.length > 40)
}
ok('cada cérebro tem identidade, padrão de qualidade e princípio (com resumo em português)')
assert.ok(brainOf('showcase').text.includes('PRODUCT FIDELITY — NON-NEGOTIABLE')); assert.ok(brainOf('tour').text.includes('SPATIAL FIDELITY — NON-NEGOTIABLE')); assert.ok(brainOf('apresentacao').text.includes('Do not invent company facilities')); ok('fidelidade inegociável em cada cérebro (produto, espaço, empresa)')
assert.equal(FINAL_TEST.length, 7); assert.equal(FINAL_TEST_PT.length, 7); ok('teste final com 7 perguntas (inglês e português)')
for (const f of ['showcase', 'apresentacao', 'tour']) { const p = brainPrompt(f); assert.ok(p.includes(brainOf(f).text) && p.includes(UNIVERSAL) && p.includes('CREATIVE PRINCIPLE')) }
ok('texto para o agente: cérebro + princípio + diretiva universal')
console.log(`\n${n} ok`)
