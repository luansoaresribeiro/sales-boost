import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-showcase-scene.mjs — "Onde o seu produto aparece?" (dono, 10/12).
import { ALL_FIELDS, validateAnswers } from '../src/lib/presentationForm.ts'
import { buildSheet, sheetText } from '../src/lib/clientSheet.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
const f = ALL_FIELDS.find(x => x.key === 'scene')
assert.equal(f.default, 'auto'); assert.equal(f.options[0].value, 'auto'); assert.ok(!f.required); assert.ok(!f.onlyFor.includes('showcase_lifestyle')); ok('pergunta opcional, "Deixe com a gente" primeiro e marcado; Lifestyle mantém a pergunta própria')
const OWN = 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/u1/'
const base = { line: 'showcase', video_type: 'showcase_hero', duration: '30', product_name: 'Bancada', product_photos: [1, 2, 3].map(i => `${OWN}p${i}.jpg`) }
assert.equal(validateAnswers(base, OWN).answers.scene, 'auto'); ok('sem resposta, vale "Deixe com a gente"')
assert.equal(validateAnswers({ ...base, scene: 'estudio_escuro' }, OWN).answers.scene, 'estudio_escuro'); assert.equal(validateAnswers({ ...base, scene: 'hack' }, OWN).answers.scene, 'auto'); ok('escolha válida fica; inválida volta para o padrão')
assert.equal(validateAnswers({ ...base, video_type: 'showcase_lifestyle', lifestyle_setting: 'cozinha' }, OWN).answers.scene, undefined); ok('Lifestyle não recebe a pergunta')
const a = validateAnswers({ ...base, scene_note: 'banheiro de hotel' }, OWN).answers
const md = sheetText(buildSheet(a, 30))
assert.match(md, /Deixe com a gente.*Cérebro 01 escolhe/); assert.match(md, /banheiro de hotel/); ok('a ficha de produção mostra o cenário e a descrição')
console.log(`\n${n} ok`)
