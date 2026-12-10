import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-comercial.mjs — linha Comercial, nomes e HDR (dono, 10/12 (4)).
import { VIDEO_LINES, typesFor, videoType } from '../src/lib/videoTypes.ts'
import { ALL_FIELDS, validateAnswers } from '../src/lib/presentationForm.ts'
import { FAMILIES, recipeOf } from '../src/lib/videoRecipes.ts'
import { brainOf } from '../src/lib/brains.ts'
import { pickDirection, DIRECTIONS } from '../src/lib/visualDirections.ts'
import { BLUEPRINT_FIELDS } from '../src/lib/blueprint.ts'
import { stillPrompt, HDR as SHOW_HDR } from '../src/lib/showcasePrompt.ts'
import { HDR as TOUR_HDR } from '../src/lib/tourIntake.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
for (const f of ['videoTypes', 'presentationForm', 'visualDirections', 'blueprint', 'flowLearning', 'brains', 'tourIntake', 'showcasePrompt']) assert.equal(readFileSync(`src/lib/${f}.ts`, 'utf8'), readFileSync(`supabase/functions/_shared/${f}.ts`, 'utf8'), f)
ok('cópias do servidor idênticas')
assert.ok(VIDEO_LINES.includes('comercial'))
for (const d of ['30', '60', '90']) assert.deepEqual(typesFor(d, 'comercial').map(t => t.key), ['comercial_produto', 'comercial_oferta', 'comercial_marca'])
ok('linha Comercial com 3 tipos em 30/60/90 s (mesmos pacotes e preço do vídeo da empresa)')
assert.equal(videoType('comercial').name.pt, 'Apresentação para propostas'); ok('o tipo antigo "comercial" do motion graphics mudou de nome (sem confundir)')
const OWN = 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/u1/'
const base = { line: 'comercial', video_type: 'comercial_oferta', duration: '30' }
const e = validateAnswers(base, OWN).errors
assert.equal(e.ad_item, 'obrigatório'); assert.equal(e.ad_offer, 'obrigatório'); assert.equal(e.ad_photos, 'obrigatório')
const v = validateAnswers({ ...base, ad_item: 'Bancadas sob medida', ad_offer: 'Instalação grátis', ad_photos: [1, 2, 3].map(i => `${OWN}a${i}.jpg`), offer_deadline: 'até 31/12' }, OWN)
assert.equal(v.errors.ad_item, undefined); assert.equal(v.answers.offer_deadline, 'até 31/12'); assert.equal(v.errors.video_type, undefined)
assert.ok(validateAnswers({ ...base, line: 'showcase' }, OWN).errors.video_type); ok('perguntas do Comercial: o que vende, oferta, 3 fotos reais; tipo só na linha certa')
assert.ok(ALL_FIELDS.find(f => f.key === 'ad_photos').onlyFor.every(k => k.startsWith('comercial_'))); ok('as perguntas só aparecem no Comercial')
assert.deepEqual(FAMILIES.map(f => f.name.split(' · ')[0]), ['Vídeo da sua empresa', 'Vídeo do seu produto', 'Comercial', 'Passeio pelo seu espaço'])
assert.ok(['comercial_produto', 'comercial_oferta', 'comercial_marca'].every(k => recipeOf(k))); ok('nomes novos no Fluxo e receita para os 3 tipos')
const b = brainOf('comercial'); assert.equal(b.number, '04'); assert.ok(b.draft); assert.match(b.text, /SOURCE FIDELITY — NON-NEGOTIABLE/); assert.match(b.text, /Never create actors/); ok('Cérebro 04: rascunho do agente, fidelidade inegociável e sem atores de IA')
assert.equal(pickDirection({ family: 'comercial', video_type: 'comercial_oferta' }).key, 'bold-advertising'); assert.ok(DIRECTIONS.filter(d => d.families.includes('comercial')).length >= 4); assert.ok(BLUEPRINT_FIELDS.scene.comercial.length > 5); ok('direção visual e blueprint do Comercial')
assert.ok(stillPrompt('luxury', 'x').includes(SHOW_HDR)); assert.match(SHOW_HDR, /^HDR/); assert.match(TOUR_HDR, /^HDR/)
assert.match(readFileSync('src/lib/tourIntake.ts', 'utf8'), /No added light sources\. \$\{HDR\}`/); ok('HDR no pedido de imagem do Showcase e na luz do Tour')
console.log(`\n${n} ok`)
