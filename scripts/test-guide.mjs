import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-guide.mjs   — Plataforma P5 (dono, 07/12 (3)): guia na tela.
import { CREATE_GUIDE, visibleSteps, nextStep, shouldShowGuide, spotlight, GUIDE_KEY } from '../src/lib/guideSteps.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.deepEqual(CREATE_GUIDE.map(s => s.target), ['brief', 'video', 'showcase', 'comercial', 'tour']); ok('5 passos: ficha, empresa, produto, comercial, espaço (10/12 (4))')
assert.ok(CREATE_GUIDE.every(s => s.title.pt && s.title.en && s.text.pt && s.text.en)); ok('PT e EN em todos')
assert.deepEqual(visibleSteps(CREATE_GUIDE, t => t !== 'brief').map(s => s.target), ['video', 'showcase', 'comercial', 'tour']); ok('alvo ausente é pulado')
assert.equal(nextStep(0, 3), 1); assert.equal(nextStep(2, 3), null); ok('avança e termina')
assert.equal(shouldShowGuide(null), true); assert.equal(shouldShowGuide('1'), false); assert.equal(shouldShowGuide('1', true), true); ok('só na 1ª vez, ou quando pede para rever')
assert.match(GUIDE_KEY, /^sb_guide_seen_v\d+$/); ok('chave versionada')
assert.deepEqual(spotlight({ top: 4, left: 2, width: 100, height: 50 }, 390, 800), { top: 0, left: 0, width: 116, height: 66 }); ok('destaque não sai da tela')
assert.equal(spotlight({ top: 790, left: 0, width: 390, height: 100 }, 390, 800).height, 18); ok('destaque cortado na borda de baixo')
console.log(`\n${n} ok`)
