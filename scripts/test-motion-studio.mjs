import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-motion-studio.mjs
// Os 4 robozinhos (dono, 07/12): o destaque e a legenda seguem a etapa REAL do pedido; o andar é ilustrativo.
import { caption, focusFor, ROBOT_KEYS, ROBOT_NAMES, walkPos } from '../src/pages/dashboard/motionStudio/studioState.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.deepEqual(ROBOT_KEYS.map(k => ROBOT_NAMES[k].pt), ['Briefing', 'Diretor Criativo', 'Produção', 'Controle de Qualidade']); ok('4 robôs com os nomes do dono')
assert.equal(focusFor('started'), 'briefing'); assert.equal(focusFor('briefing_done'), 'briefing'); ok('antes de pagar: Briefing')
assert.equal(focusFor('paid'), 'director'); assert.equal(focusFor('approved'), 'director'); ok('pago: Diretor Criativo')
const a = '2026-12-07T12:00:00Z', due = '2026-12-14T12:00:00Z'
assert.equal(focusFor('in_production', { inProductionAt: a, dueAt: due, now: Date.parse('2026-12-08T12:00:00Z') }), 'production'); ok('em produção, começo: Produção')
assert.equal(focusFor('in_production', { inProductionAt: a, dueAt: due, now: Date.parse('2026-12-13T12:00:00Z') }), 'quality'); ok('em produção, reta final: Controle de Qualidade')
assert.equal(focusFor('in_production'), 'production'); ok('sem datas: Produção (nunca inventa)')
assert.equal(focusFor('in_production', { inProductionAt: a, dueAt: due, now: Date.parse('2026-12-13T12:00:00Z'), step: 'storyboard_review' }), 'director'); assert.equal(focusFor('in_production', { step: 'quality' }), 'quality'); assert.equal(focusFor('in_production', { step: 'production' }), 'production'); ok('passo real da linha de produção vence o tempo')
assert.equal(focusFor('delivered'), 'all'); assert.equal(focusFor('cancelled'), null); ok('entregue comemora; cancelado ninguém')
assert.equal(caption('director', 'pt'), 'Agora: Diretor Criativo escolhe o estilo e monta o roteiro.'); assert.equal(caption(null, 'pt'), ''); ok('legenda diz só a etapa real')
const home = [-3, 0], center = [0, 1]
assert.deepEqual([walkPos(home, center, 0, 10, 0).x, walkPos(home, center, 0, 10, 0).walking], [-3, false]); ok('começa parado na bancada')
const mid = walkPos(home, center, 6, 10, 0)
assert.ok(!mid.walking && Math.abs(mid.x) < 1e-9); ok('fica um tempo no quadro do centro')
assert.ok(walkPos(home, center, 3.75, 10, 0).walking && walkPos(home, center, 3.75, 10, 0).dir === 1); ok('vai andando')
assert.ok(walkPos(home, center, 8.75, 10, 0).dir === -1); ok('e volta')
assert.ok(Math.abs(walkPos(home, center, 10, 10, 0).x - walkPos(home, center, 0, 10, 0).x) < 1e-9); ok('ciclo fecha sem pulo')
console.log(`\n${n} ok`)
