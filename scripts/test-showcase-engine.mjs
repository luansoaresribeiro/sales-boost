import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-showcase-engine.mjs — motor do vídeo do produto (F3, dono 10/12 (17)).
import { startOrder, nextJobs, advance, jobInput, estimateUsd, ENGINE_RULES, PRICES_USD, STILL_MODEL, SCENE_SETTINGS, ENGINE_PT, productLine } from '../src/lib/showcaseEngine.ts'
import { varietyIssues } from '../src/lib/showcaseVariety.ts'
import { drive, BANCADA } from './sim-showcase-engine.mjs'
import { MATERIAL_PRESERVE } from '../src/lib/showcasePrompt.ts'
import { ENVIRONMENTS } from '../src/lib/showcaseVariety.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
const O = (x = {}) => ({ id: 'o1', seed: 21, product: BANCADA, scene: 'auto', history: [], ...x })

assert.equal(readFileSync('src/lib/showcaseEngine.ts', 'utf8'), readFileSync('supabase/functions/_shared/showcaseEngine.ts', 'utf8')); ok('cópia do servidor idêntica')

const s = startOrder(O())
assert.equal(s.stage, 'fotos_base'); assert.ok(s.plan && s.estimateUsd <= ENGINE_RULES.videoCapUsd)
const stills = s.jobs.filter(j => j.kind === 'still'), takes = s.jobs.filter(j => j.kind === 'take')
assert.equal(stills.length, new Set(s.plan.shots.map(x => x.base)).size); assert.equal(takes.length, s.plan.shots.length)
assert.ok(stills.every(j => j.model === STILL_MODEL && j.refs[0] === BANCADA.photos[0].url && j.prompt.includes('The SAME product')))
assert.ok(takes.every(j => j.model.startsWith('kling-video/v3.0/pro')))
assert.equal(s.estimateUsd, estimateUsd(s.plan)); assert.equal(s.estimateUsd, Math.round((stills.length * PRICES_USD.still + takes.length * PRICES_USD.take) * 1000) / 1000)
ok('ficha: 1 foto-base por ângulo (Seedream, foto real de frente primeiro), 1 tomada Kling por plano, custo estimado antes de gastar')

const first = nextJobs(s)
assert.equal(first.length, ENGINE_RULES.parallel); assert.ok(first.every(j => j.kind === 'still'))
const t0 = takes[0]; assert.equal(advance(s, { type: 'enviado', job: t0.id }).stage, 'segura')
ok('portão A: nenhuma tomada sai antes da sua foto-base aprovada (máx. 2 ao mesmo tempo)')

const happy = drive(O())
assert.equal(happy.s.stage, 'entregue'); assert.equal(happy.s.spentUsd, happy.s.estimateUsd); assert.deepEqual(happy.s.montage.issues, [])
assert.ok(happy.s.montage.video.includes(`concat=n=${happy.s.plan.shots.length}`) && happy.s.montage.video.includes(happy.s.plan.post.gradeRecipe.ffmpeg))
assert.ok(happy.s.montage.audio.includes('amix') && happy.s.montage.total === happy.s.plan.post.sound.total)
const order = happy.sent; for (const t of takes) assert.ok(order.indexOf(`foto-${t.base}`) < order.indexOf(t.id))
ok('pedido normal: entregue, gasto = estimativa, montagem sem problema (cortes, cor única, efeitos) e toda tomada depois da sua foto')

const wrong = drive(O(), { still: (j, k) => ({ fidelityOk: true, angleSeen: k === 1 ? (j.base === 'frente' ? 'cima' : 'frente') : j.base, lightOk: true }) })
assert.equal(wrong.s.stage, 'entregue'); assert.ok(wrong.s.log.some(l => /refazer .*foto-base saiu/.test(l)))
const never = drive(O(), { still: (j) => ({ fidelityOk: j.base !== 'frente', angleSeen: j.base, lightOk: true }) })
assert.equal(never.s.stage, 'segura'); assert.ok(never.s.jobs.every(j => j.kind === 'still' || j.base !== 'frente' || j.attempts === 0))
ok('portão A: foto no ângulo errado refaz 1 vez; reprovada de novo, segura e não gasta com as tomadas dela')

const still = drive(O(), { take: (j) => j.id === 'tomada-3' ? { ok: false, reasons: ['quase parada'] } : { ok: true, reasons: [] } })
assert.equal(still.s.stage, 'segura'); assert.match(still.s.hold, /tomada-3 reprovado de novo: quase parada/)
assert.equal(still.s.jobs.find(j => j.id === 'tomada-3').attempts, 2)
ok('portão B: tomada reprovada no movimento refaz 1 vez e depois segura com o dono')

const flaky = drive(O(), { fail: (j, k) => j.id === 'tomada-2' && k === 1 })
assert.equal(flaky.s.stage, 'entregue'); assert.equal(flaky.s.spentUsd, Math.round((flaky.s.estimateUsd + PRICES_USD.take) * 1000) / 1000)
ok('falha do provedor conta como tentativa e entra no gasto (refaz 1 vez)')

const bad = drive(O(), { film: () => ({ scores: { composicao: 5, luz: 5, realismo: 5, fidelidade: 5, artefatos: 5, continuidade: 5, valor: 5 }, autoFail: ['marca'] }) })
assert.equal(bad.s.stage, 'segura'); assert.match(bad.s.hold, /reprovação automática/)
const risk = drive(O(), { film: () => ({ scores: { composicao: 5, luz: 5, realismo: 5, fidelidade: 5, artefatos: 5, continuidade: 5, valor: 5 }, autoFail: [], highRisk: true }) })
assert.equal(risk.s.stage, 'segura'); assert.match(risk.s.hold, /alto risco/)
ok('portão C: reprovação automática segura mesmo com nota 5; alto risco vai ao dono')

const capped = { ...s, spentUsd: ENGINE_RULES.videoCapUsd - 0.05 }
assert.deepEqual(nextJobs(capped), []); assert.equal(advance(capped, { type: 'enviado', job: stills[0].id }).stage, 'segura')
ok('teto por vídeo: nada é enviado se passaria do teto')

for (const sc of ['estudio_claro', 'industrial', 'original']) { const x = startOrder(O({ scene: sc })); assert.equal(x.stage, 'segura'); assert.equal(x.jobs.length, 0) }
assert.equal(startOrder(O({ scene: 'estudio_escuro' })).plan.brief.look.setting, 'estudio_escuro')
assert.ok(SCENE_SETTINGS.uso.includes(startOrder(O({ scene: 'uso' })).plan.brief.look.setting))
assert.equal(startOrder(O({ product: { ...BANCADA, photos: [] } })).stage, 'segura')
ok('"Onde o seu produto aparece?" respeitado; cenário sem receita ou produto sem foto segura sem gastar')

const hist = []
for (let k = 0; k < 3; k++) {
  const x = startOrder(O({ id: `h${k}`, seed: 40 + k, history: [...hist] }))
  assert.equal(x.stage, 'fotos_base', x.hold)
  const film = { approach: x.plan.brief.approach, shots: x.plan.shots, look: x.plan.brief.look }
  assert.deepEqual(varietyIssues(film, hist), []); hist.push(film)
}
assert.equal(new Set(hist.map(h => h.approach)).size, 3)
ok('3 pedidos seguidos do mesmo produto: 3 abordagens, todos diferentes dentro da regra da variedade')

assert.ok(!productLine({ name: 'Mesa <script>', photos: [] }).includes('<')); assert.equal(ENGINE_PT.length, 6)
ok('nome do produto limpo antes de ir ao pedido; resumo das 6 etapas para o Fluxo')
const tk = s.jobs.find(j => j.kind === 'take'); assert.throws(() => jobInput(s, tk))
const st0 = s.jobs.find(j => j.kind === 'still'), inS = jobInput(s, st0)
assert.deepEqual(Object.keys(inS).sort(), ['aspect_ratio', 'image_urls', 'prompt', 'resolution']); assert.equal(inS.image_urls[0], BANCADA.photos[0].url)
const done = happy.s, tk2 = done.jobs.find(j => j.kind === 'take'), inT = jobInput(done, tk2)
assert.equal(inT.image_url, done.jobs.find(j => j.kind === 'still' && j.base === tk2.base).url); assert.equal(inT.duration, 5); assert.equal(inT.sound, 'off')
ok('pedido ao Higgsfield: foto-base com as fotos reais (2k, 9:16); tomada só sobre a foto-base aprovada (5 s, sem som)')

// ── Material aplicado (11/12 (21): "uma pedra não é uma bancada") ──
const PEDRA = { name: 'Taj Mahal', kind: 'material', material: { family: 'quartzito', finish: 'leather', thickness: '3 cm' }, applications: ['cozinha', 'banheiro', 'lareira', 'externa'],
  photos: [{ url: 'https://x/post-images/renders/a3/det.jpg', role: 'detalhe' }, { url: 'https://x/post-images/renders/a3/chapa.jpg', role: 'chapa' }, { url: 'https://x/post-images/renders/a3/ras.jpg', role: 'rasante' }] }
const MO = (x = {}) => O({ product: PEDRA, ...x })
const m1 = startOrder(MO({ envs: ['cozinha'] }))
assert.equal(m1.stage, 'fotos_base', m1.hold); assert.ok(ENVIRONMENTS.cozinha.settings.includes(m1.plan.brief.look.setting))
const ms = m1.jobs.filter(j => j.kind === 'still')
assert.ok(ms.every(j => j.env === 'cozinha' && j.prompt.includes(MATERIAL_PRESERVE) && j.prompt.includes('kitchen countertops') && /leathered/.test(j.prompt) && j.prompt.includes('3 cm') && j.refs[0].endsWith('chapa.jpg')))
assert.ok(!ms.some(j => j.prompt.includes('PRODUCT PRESERVATION')))
ok('material: foto-base reveste a superfície do ambiente escolhido com a pedra das fotos (acabamento, espessura), chapa inteira como 1ª referência')
assert.equal(startOrder(MO({ envs: ['piso'] })).stage, 'segura'); assert.match(startOrder(MO({ envs: ['piso'] })).hold, /não permitido/)
assert.match(startOrder(MO({ product: { ...PEDRA, applications: [] } })).hold, /sem ambiente/)
ok('material: ambiente fora do permitido no cadastro, ou material sem ambiente, segura sem gastar')
const v3 = startOrder(MO({ envs: ['cozinha', 'banheiro', 'lareira'] }))
assert.equal(v3.stage, 'fotos_base', v3.hold); assert.match(v3.plan.brief.concept, /^Versatilidade/)
assert.deepEqual([...new Set(v3.plan.shots.map(x => x.env))].sort(), ['banheiro', 'cozinha', 'lareira'])
for (const t of v3.jobs.filter(j => j.kind === 'take')) assert.ok(v3.jobs.some(j => j.kind === 'still' && j.base === t.base && j.env === t.env))
const vd = drive(MO({ envs: ['cozinha', 'banheiro', 'lareira'] }))
assert.equal(vd.s.stage, 'entregue'); assert.ok(vd.s.spentUsd <= ENGINE_RULES.videoCapUsd)
ok('Versatilidade: a mesma pedra em 3 ambientes; cada tomada usa a foto-base do seu ambiente; entregue dentro do teto')
const mh = []
for (let k = 0; k < 6; k++) {
  const x = startOrder(MO({ id: `m${k}`, seed: 70 + k, history: [...mh] }))
  assert.equal(x.stage, 'fotos_base', x.hold)
  const film = { approach: x.plan.brief.approach, shots: x.plan.shots, look: x.plan.brief.look }
  assert.deepEqual(varietyIssues(film, mh), []); mh.push(film)
}
const envSeq = mh.map(f => Object.entries(ENVIRONMENTS).find(([, e]) => e.settings.includes(f.look.setting))[0])
for (let i = 1; i < envSeq.length; i++) assert.notEqual(envSeq[i], envSeq[i - 1])
ok('"Deixe com a gente" no material: 6 filmes seguidos variam o ambiente (nunca o mesmo do anterior) e passam na variedade')
console.log(`\n${n} ok`)
