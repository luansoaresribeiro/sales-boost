import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-tour-production.mjs — produção do tour a partir do roteiro (dono, 08/12 (3)).
import * as P from '../src/lib/tourProduction.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/tourProduction.ts', 'utf8'), readFileSync('supabase/functions/_shared/tourProduction.ts', 'utf8')); ok('cópia do servidor idêntica')
const U = (i) => `https://x.supabase.co/storage/v1/object/public/post-images/renders/c1/catalog-${i}.jpg`
const b = { prompt: 'slow forward dolly in the living room', negative: 'Do not add doors.' }
const scenes = [
  { position: 3, part: 1, kind: 'ambiente', seconds: 5, start_photo_url: U(2), end_photo_url: null, brief: b },
  { position: 1, part: 1, kind: 'ambiente', seconds: 5, start_photo_url: U(1), end_photo_url: null, brief: b },
  { position: 2, part: 1, kind: 'caminhada', seconds: 6, start_photo_url: U(1), end_photo_url: U(2), brief: b },
]
const { photos, clips, seconds } = P.partToClips(scenes)
assert.deepEqual(photos, [U(1), U(2)]); assert.deepEqual(clips.map(c => [c.scene, c.from, c.to]), [[1, 0, undefined], [2, 0, 1], [3, 1, undefined]]); ok('trechos na ordem do roteiro, foto final só na caminhada, fotos sem repetir')
assert.ok(clips.every(c => c.job_ref === null && c.attempts === 0 && c.max_attempts === 1)); ok('nada é enviado na montagem; cena gerada que falha não é refeita sozinha (11/11)')
assert.match(clips[0].prompt, /Do not add doors/); ok('restrições vão junto no texto da cena')
assert.equal(seconds, 16); assert.equal(P.estimateUsd(16), 1.34); ok('estimativa por segundo')

const done = clips.map((c, i) => i === 1 ? { ...c, job_ref: 'j2', status: 'failed', attempts: 1, error: 'x' } : { ...c, job_ref: 'j' + i, status: 'completed', attempts: 1 })
assert.equal(P.spentUsd(done), 1.34); ok('gasto conta prontas e geradas que falharam')
assert.equal(P.spentUsd(clips.map(c => ({ ...c, status: 'failed', job_ref: null }))), 0); ok('pedido não aceito não conta como gasto')
assert.equal(P.partState('generating', clips), 'fila'); assert.equal(P.partState('generating', done), 'gerando'); assert.equal(P.partState('failed', done), 'falhou'); assert.equal(P.partState('completed', done), 'pronta'); ok('situação de cada parte')

assert.deepEqual(P.canRedo('failed', done, 0, 1.34, 5), { ok: false, why: 'Só dá para refazer cena que falhou.' }); ok('não refaz cena pronta')
assert.equal(P.canRedo('failed', done, 1, 4.9, 5).ok, false); ok('não refaz se passar do teto')
assert.equal(P.canRedo('failed', done, 1, 1.34, 5).ok, true); ok('refaz cena que falhou dentro do teto')
const again = P.redoClip(done, 1)
assert.equal(again[1].job_ref, null); assert.equal(again[1].status, 'processing'); assert.equal(again[0].job_ref, 'j0'); assert.equal(again[2].status, 'completed'); ok('refazer reabre só a cena que falhou; as prontas não são geradas de novo')

assert.equal(P.projectState(['pronta', 'pronta']), 'review'); assert.equal(P.projectState(['pronta', 'falhou']), 'attention'); assert.equal(P.projectState(['gerando', 'pronta']), 'producing'); assert.equal(P.projectState([]), 'producing'); ok('situação do tour a partir das partes')
console.log(`\n${n} ok`)
