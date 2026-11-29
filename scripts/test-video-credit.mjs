import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-video-credit.mjs
// Saldo do Higgsfield (29/11): recusa por saldo pausa tour e mobiliar por 6 h, com 1 e-mail ao dono.
import { isCreditError, videoPausedNow, PAUSE_HOURS, VIDEO_PAUSED_MESSAGE } from '../supabase/functions/_shared/videoCredit.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
for (const t of ['Not enough credits', '{"detail":"Insufficient balance"}', 'Please top up', 'payment required']) assert.ok(isCreditError(t), t)
for (const t of ['nsfw', 'image too small', '', null]) assert.ok(!isCreditError(t), String(t))
ok('reconhece recusa por saldo e não confunde com outros erros')
const now = Date.parse('2026-11-29T12:00:00Z')
assert.equal(PAUSE_HOURS, 6)
assert.equal(videoPausedNow({ enabled: true, updated_at: '2026-11-29T10:00:00Z' }, now), true)
assert.equal(videoPausedNow({ enabled: true, updated_at: '2026-11-29T05:00:00Z' }, now), false)
assert.equal(videoPausedNow({ enabled: false, updated_at: '2026-11-29T11:00:00Z' }, now), false)
assert.equal(videoPausedNow(null, now), false)
ok('pausa vale 6 h e vence sozinha')
assert.ok(!/sozinha|on its own/i.test(VIDEO_PAUSED_MESSAGE.pt + VIDEO_PAUSED_MESSAGE.en)); ok('mensagem não promete volta sozinha')
const src = (f) => readFileSync(new URL(`../supabase/functions/${f}`, import.meta.url), 'utf8')
const iv = src('item-videos/index.ts')
assert.equal((iv.match(/isVideoPaused\(admin\)/g) ?? []).length, 2); assert.ok(iv.includes('takeCreditHit()')); ok('item-videos recusa pausado e liga a pausa ao ver saldo zerado')
const vs = src('virtual-staging/index.ts'); assert.ok(vs.includes('isVideoPaused(admin)') && vs.includes('markVideoNoCredit')); ok('mobiliar recusa pausado e liga a pausa')
assert.ok(src('creative-generate/index.ts').includes("if (await isVideoPaused(admin)) return json({ error: VIDEO_PAUSED_MESSAGE.pt")); ok('tour_piece recusa antes de gastar com a legenda')
assert.ok(readFileSync(new URL('../src/pages/dashboard/TourVirtualPage.tsx', import.meta.url), 'utf8').includes('useVideoPaused()')); ok('tela do Tour virtual mostra a pausa')
const vc = src('_shared/videoCredit.ts'); assert.ok(!/\.upsert\(/.test(vc) && vc.includes(".update({ enabled: true")); ok('liga a pausa com update (label é obrigatório na tabela)')
assert.ok(readFileSync(new URL('../supabase/migrations/20261129120000_video_paused.sql', import.meta.url), 'utf8').includes('(key, label, enabled)')); ok('migration grava o label')
console.log(`\n${n} testes ok`)
