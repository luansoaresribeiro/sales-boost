import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-showcase-prompt.mjs — prompt-mestre do Showcase (dono, 09/12 (11)).
import { SCENES, MOVES, PRESERVE, NEGATIVE, NEGATIVE_SHORT, LENSES, ENERGIES, stillPrompt, motionPrompt, compact } from '../src/lib/showcasePrompt.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/showcasePrompt.ts', 'utf8'), readFileSync('supabase/functions/_shared/showcasePrompt.ts', 'utf8')); ok('cópia do servidor idêntica')
assert.deepEqual(Object.keys(MOVES), ['A', 'B', 'C', 'D', 'E', 'F']); assert.equal(Object.keys(SCENES).length, 6); ok('6 movimentos (A–F) e 6 cenários (os 5 do dono + banheiro à noite, 10/12)')
for (const s of Object.keys(SCENES)) {
  const p = stillPrompt(s, 'A hotel bathroom.')
  assert.ok(p.includes(PRESERVE) && p.includes(NEGATIVE) && p.includes(SCENES[s].style) && p.includes('A hotel bathroom.'))
  assert.ok(p.indexOf(PRESERVE) < p.indexOf('BACKGROUND REPLACEMENT'))
}
ok('foto: preservação vem antes da troca de fundo e as proibições estão sempre lá')
for (const m of Object.keys(MOVES)) { const p = motionPrompt(m); assert.ok(p.includes(MOVES[m].text) && p.includes(NEGATIVE)) }
assert.match(motionPrompt('C', 'the sink rim'), /Focus: the sink rim/)
assert.ok(motionPrompt('A').includes(ENERGIES.calm) && !motionPrompt('A').includes('LENS:'))
const dec = motionPrompt('A', '', { lens: 'tele', energy: 'decisive' }); assert.ok(dec.includes(LENSES.tele) && dec.includes('No abrupt') && !/quick start|fast/i.test(dec))
ok('lente entra no pedido; energia "decidida" nunca acelera a câmera (filme 3, 10/12 (11))'); ok('movimento: texto do dono + proibições; macro aceita o detalhe')
for (const max of [512, 900, 2500]) {
  for (const p of [stillPrompt('luxury', 'x '.repeat(400)), motionPrompt('D')]) {
    const c = compact(p, max)
    assert.ok(c.length <= max, `${c.length} > ${max}`); assert.ok(c.startsWith('Keep the product identical') || c === p); assert.ok(c.endsWith(NEGATIVE_SHORT) || c === p)
  }
}
assert.equal(compact('curto', 512), 'curto'); ok('versão curta cabe no limite, começa pela preservação e termina na proibição')
console.log(`\n${n} ok`)
