import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-content-posts.mjs
// Virada 30/11 (5): posts diários e publicação desligados por interruptor, sem apagar; o vídeo do imóvel segue.
import { contentPostsAllows, isContentPostsOn, contentPostsOffBody } from '../supabase/functions/_shared/contentPosts.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.ok(contentPostsAllows(true, 'plan_slot') && contentPostsAllows(true, 'make_now')); ok('ligado: tudo segue como antes')
for (const a of ['plan_slot', 'plan_rest_of_week', 'run_weekly_plan', 'make_now', 'plan_week', undefined]) assert.ok(!contentPostsAllows(false, a), String(a))
ok('desligado: plano da semana, lote diário, "Gerar agora" e planejar param')
assert.ok(contentPostsAllows(false, 'tour_piece') && contentPostsAllows(false, 'video_tick')); ok('desligado: tour e vídeos do imóvel seguem')
const db = (row, err) => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { if (err) throw new Error('x'); return { data: row } } }) }) }) })
assert.equal(await isContentPostsOn(db(null)), true); ok('sem a linha do interruptor = ligado')
assert.equal(await isContentPostsOn(db({ enabled: false })), false); ok('enabled=false = desligado')
assert.equal(await isContentPostsOn(db(null, true)), true); ok('erro de leitura não trava')
assert.equal(contentPostsOffBody('en').code, 'content_posts_off'); ok('resposta com código próprio')
const aa = readFileSync('supabase/functions/agent-actions/index.ts', 'utf8')
assert.ok(aa.includes("if (!(await isContentPostsOn(admin))) return json({ ok: true, skipped: CONTENT_POSTS_OFF.code })")); ok('publicação agendada não sai com o interruptor desligado')
assert.ok(readFileSync('supabase/functions/catalog-package/index.ts', 'utf8').includes('isContentPostsOn(admin)')); ok('posts do imóvel param')
assert.ok(readFileSync('supabase/functions/creative-generate/index.ts', 'utf8').includes('contentPostsAllows(await isContentPostsOn(admin), body.action)')); ok('creative-generate confere antes de tudo')
console.log(`\n${n} ok`)
