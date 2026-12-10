import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-showcase-camera.mjs — câmera sob controle (dono, 10/12 (11)).
import { CAMERA, REJECTED, approvedMoves, takeIssues, takePrompt, CAMERA_RULES_PT } from '../src/lib/showcaseCamera.ts'
import { planShots, varietyIssues, LOOK_BANHEIRO_DIA } from '../src/lib/showcaseVariety.ts'
import { NEGATIVE } from '../src/lib/showcasePrompt.ts'
import { MOTION_RULES } from './motion-check.mjs'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/showcaseCamera.ts', 'utf8'), readFileSync('supabase/functions/_shared/showcaseCamera.ts', 'utf8')); ok('cópia do servidor idêntica')
const ap = approvedMoves()
assert.deepEqual(ap.sort(), ['afastamento', 'aproximacao', 'descendo', 'lateral', 'luz_varrendo', 'parado', 'rente']); ok('7 movimentos aprovados (vistos bons nos filmes 1 e 2)')
assert.equal(CAMERA.foco.status, 'ruim'); assert.equal(CAMERA.orbita.status, 'a_testar'); ok('foco reprovado e órbita ainda sem teste no Kling')
for (const m of ap) { const c = CAMERA[m]; assert.ok(c.model.startsWith('kling-video/v3.0/pro') && c.proof && c.bases.length && /no rotation|does not move|never moves/i.test(c.text), m) }
ok('todo movimento aprovado: só Kling 3.0 Pro, com prova e velocidade controlada')
// Os erros do filme 3 são barrados antes de gastar
assert.ok(takeIssues({ move: 'lateral', model: 'minimax/h3-highspeed/image-to-video', base: 'perfil' }).some(x => /só no kling/.test(x)))
assert.ok(takeIssues({ move: 'descendo', model: CAMERA.descendo.model, base: 'tres_quartos' }).some(x => /foto-base/.test(x)))
assert.ok(takeIssues({ move: 'parado', model: CAMERA.parado.model, base: 'frente', seconds: 0.6 }).some(x => /lento demais/.test(x)))
assert.ok(takeIssues({ move: 'foco', model: CAMERA.foco.model, base: 'detalhe' }).some(x => /reprovado/.test(x)))
assert.deepEqual(takeIssues({ move: 'descendo', model: CAMERA.descendo.model, base: 'cima', seconds: 2.4 }), [])
ok('os erros do filme 3 (MiniMax, descer sobre foto 3/4, corte curto parado, foco) são barrados antes de gastar')
const p = takePrompt('descendo', { target: 'the two square sinks', lens: 'wide' })
const lines = p.split('\n')
assert.ok(lines[0].includes('identical') && lines[1].startsWith('CAMERA: CRANE DOWN') && lines[1].includes('One single camera move') && lines[2].startsWith('LENS') && lines[3].startsWith('LIGHT') && lines[4].startsWith('LOOK') && lines.at(-1) === NEGATIVE)
assert.ok(!/quick|fast|decisive/i.test(p)); assert.throws(() => takePrompt('foco')); ok('receita do pedido: preservação → 1 movimento aprovado → lente → luz → não parece IA → proibições')
assert.ok(REJECTED.length >= 5 && CAMERA_RULES_PT.length === 5); ok('receitas reprovadas e resumo para o Fluxo')
// O diretor de variedade só usa movimentos aprovados, e corte curto só com movimento rápido
const hist = [{ approach: 'revelacao', shots: planShots({ seed: 1 }).shots, look: LOOK_BANHEIRO_DIA }]
for (let s = 1; s <= 30; s++) {
  const f = planShots({ seed: s, history: hist, look: { rhythm: s % 2 ? 'pulsado' : 'acelerando' } })
  for (const sh of f.shots) { assert.ok(ap.includes(sh.move), sh.move); if (sh.seconds <= 1.2) assert.ok(CAMERA[sh.move].shortCut, `${s}: ${sh.move} ${sh.seconds}`) }
}
ok('30 filmes planejados: só movimentos aprovados, e cortes curtos só com movimento que se vê rápido')
const f = planShots({ seed: 3 }); assert.ok(varietyIssues({ ...f, takes: ['a', 'b', 'a'] }, []).some(x => /2 vezes/.test(x))); ok('a mesma tomada 2 vezes no filme é reprovada')
assert.ok(MOTION_RULES.minTotal > 0 && MOTION_RULES.maxJump > 1); ok('limites da checagem de movimento calibrados nos 3 filmes')
console.log(`\n${n} ok`)
