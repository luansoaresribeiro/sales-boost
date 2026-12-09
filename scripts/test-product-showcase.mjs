import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-product-showcase.mjs — Product Showcase (dono, 09/12).
import { typesFor, videoType, beatPlan, VIDEO_TYPES } from '../src/lib/videoTypes.ts'
import { validateAnswers, activeFields } from '../src/lib/presentationForm.ts'
import { buildSheet, sheetText } from '../src/lib/clientSheet.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
for (const f of ['videoTypes', 'presentationForm', 'clientSheet']) assert.equal(readFileSync(`src/lib/${f}.ts`, 'utf8'), readFileSync(`supabase/functions/_shared/${f}.ts`, 'utf8'))
ok('cópias do servidor idênticas')

const SHOW = ['showcase_hero', 'showcase_lifestyle', 'showcase_detalhes', 'showcase_reveal']
for (const d of ['30', '60', '90']) assert.deepEqual(typesFor(d, 'showcase').map(t => t.key), SHOW)
ok('os 4 tipos do Product Showcase em 30, 60 e 90 s')
assert.ok(typesFor('30').every(t => !SHOW.includes(t.key)) && typesFor('60').some(t => t.key === 'empresa')); ok('o vídeo de apresentação continua só com os tipos dele')
assert.equal(videoType('showcase_reveal').name.en, 'Product Reveal'); assert.match(videoType('showcase_hero').name.en, /Hero Product Film/); assert.match(videoType('showcase_lifestyle').name.en, /Lifestyle Product Film/); assert.match(videoType('showcase_detalhes').name.en, /Features & Details/); ok('nomes pedidos pelo dono (Reveal, não Review)')
for (const t of VIDEO_TYPES) { assert.ok(t.name.pt && t.name.en && t.desc.pt && t.desc.en); assert.ok(t.beats.every(b => b.title.pt && b.title.en && b.what.pt && b.what.en)); assert.ok(Math.abs(t.beats.reduce((s, b) => s + b.share, 0) - 1) < 0.011, t.key) }
ok('todos os tipos com português e inglês, e cenas somando 100%')
const plan = beatPlan('showcase_hero', 30); assert.equal(plan[0].from, 0); assert.equal(plan[plan.length - 1].to, 30); ok('roteiro-base cobre a duração')

const P = 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/u1/'
const base = { line: 'showcase', video_type: 'showcase_lifestyle', duration: '30', goal: 'vender', tone: 'profissional', cta: 'Chame no WhatsApp', contact: '(21) 9999-9999' }
let r = validateAnswers(base, P)
assert.equal(r.answers.line, 'showcase'); assert.ok(r.errors.product_name && r.errors.product_photos && r.errors.lifestyle_setting); ok('Lifestyle pede nome, fotos reais e onde aplicar')
r = validateAnswers({ ...base, product_name: 'Mármore Calacatta', product_photos: [P + 'a.jpg', P + 'b.jpg'], lifestyle_setting: 'Bancada de cozinha' }, P)
assert.match(r.errors.product_photos, /pelo menos 3/); ok('menos de 3 fotos do produto não passa')
r = validateAnswers({ ...base, product_name: 'Mármore Calacatta', product_photos: [P + 'a.jpg', P + 'b.jpg', P + 'c.jpg'], lifestyle_setting: 'Bancada de cozinha', detail_focus: 'x', launch_info: 'y' }, P)
assert.ok(!r.errors.product_photos && !r.errors.lifestyle_setting && !r.errors.product_name); assert.equal(r.answers.detail_focus, undefined); assert.equal(r.answers.launch_info, undefined); ok('3 fotos passam; perguntas de outro tipo são descartadas')
assert.ok(validateAnswers({ ...base, product_photos: ['https://outro.site/a.jpg', P + 'b.jpg', P + 'c.jpg'] }, P).errors.product_photos); ok('foto fora do nosso armazenamento é recusada')
assert.ok(validateAnswers({ ...base, video_type: 'empresa', duration: '60' }, P).errors.video_type); ok('tipo de outra linha é recusado')
assert.ok(validateAnswers({ video_type: 'showcase_hero', duration: '30' }, P).errors.video_type); ok('tipo do Showcase sem a linha é recusado')
assert.equal(validateAnswers({ line: 'hack' }, P).answers.line, undefined); ok('linha inválida é ignorada')
for (const [t, k] of [['showcase_detalhes', 'detail_focus'], ['showcase_reveal', 'launch_info']]) assert.ok(validateAnswers({ ...base, video_type: t }, P).errors[k])
ok('Features & Details pede o que destacar; Reveal pede o lançamento')
assert.ok(activeFields({ video_type: 'showcase_hero' }).some(f => f.key === 'product_photos') && !activeFields({ video_type: 'empresa' }).some(f => f.key === 'product_photos')); ok('perguntas do produto só aparecem nos tipos do Showcase')

const good = validateAnswers({ ...base, business_name: 'Pedras Rio', product_name: 'Mármore Calacatta', product_photos: [P + 'a.jpg', P + 'b.jpg', P + 'c.jpg'], lifestyle_setting: 'Bancada de cozinha', product_specs: '2 cm, polido' }, P).answers
const sh = buildSheet(good, 30); const txt = sheetText(sh)
assert.equal(sh.product_photos.length, 3); assert.match(txt, /Mármore Calacatta/); assert.match(txt, /Bancada de cozinha/); assert.match(txt, /nunca inventados/); ok('a ficha de produção leva o produto, as fotos e a regra do produto real')
assert.ok(buildSheet({ ...good, product_photos: [P + 'a.jpg'] }, 30).missing.some(m => /mínimo 3/.test(m))); ok('ficha avisa quando faltam fotos do produto')
console.log(`\n${n} ok`)
