import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-client-sheet.mjs   (com --write regrava docs/motion/ficha-exemplo.md)
// Piloto do motion, M2 (dono, 07/12): briefing → ficha do cliente, com uma empresa FICTÍCIA ("Café Brasa", inventada).
import { buildSheet, formatFor, sheetText } from '../supabase/functions/_shared/clientSheet.ts'
import { validateAnswers } from '../supabase/functions/_shared/presentationForm.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(readFileSync('src/lib/clientSheet.ts', 'utf8'), readFileSync('supabase/functions/_shared/clientSheet.ts', 'utf8')); ok('cópia da tela idêntica')
const PREFIX = 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/u1/'
// Empresa fictícia do piloto (nada aqui é cliente real).
const ficticia = {
  business_name: 'Café Brasa', company_goals: 'Trazer mais gente do centro na hora do almoço', segment: 'Cafeteria e torrefação', city: 'Rio de Janeiro', instagram: '@cafebrasa', video_language: 'pt', music_mood: 'calma', sound_ideas: 'Moedor de café, xícara na mesa, vapor da máquina',
  offer: 'Café especial torrado na casa, para tomar no balcão ou levar em grão.', products: ['Espresso da casa', 'Café em grão 250 g', 'Brunch de sábado'],
  audience: 'Quem trabalha no centro e gosta de café bom', problem: 'Café de escritório ruim e sem graça',
  differentials: 'Torra própria toda semana e barista que explica cada café', proof: 'Desde 2019', proof_confirmed: true,
  video_type: 'produto', hero_item: 'Espresso da casa, com grãos torrados na semana', goal: 'vender', channels: ['instagram', 'whatsapp'], tone: 'proximo', duration: '30',
  cta: 'Passe para provar ou chame no WhatsApp', contact: '(21) 90000-0000', brand_colors: 'marrom e laranja', logo: PREFIX + 'logo.png', pitch_offer: 'não é deste tipo',
}
const v = validateAnswers(ficticia, PREFIX)
assert.deepEqual(v.errors, {}); ok('briefing da empresa fictícia é válido')
const s = buildSheet(v.answers, 30)
assert.equal(s.video.type_name, 'Produto ou serviço em destaque'); assert.equal(s.video.format, '9:16'); ok('tipo e formato vêm do briefing (Instagram/WhatsApp → vertical)')
assert.equal(s.video.plan.at(-1).to, 30); assert.equal(s.video.plan.length, 5); ok('roteiro-base de 30 s, 5 cenas')
assert.equal(s.proof, 'Desde 2019'); ok('prova confirmada entra')
assert.ok(!('pitch_offer' in s.type_answers) && s.type_answers.hero_item); ok('só as respostas do tipo escolhido')
assert.deepEqual(s.missing, []); ok('nada faltando na fictícia')
const semConf = buildSheet({ ...v.answers, proof_confirmed: false, logo: undefined, channels: [] }, 30)
assert.equal(semConf.proof, null); assert.ok(semConf.missing.some(x => x.includes('números'))); assert.ok(semConf.missing.some(x => x.startsWith('logo'))); ok('número sem confirmação fica fora e é avisado; falta de logo é avisada')
assert.deepEqual(formatFor(['site', 'instagram']).format, '9:16 + 16:9'); assert.equal(formatFor(['proposta']).format, '16:9'); ok('formato pelos canais')
const txt = sheetText(s)
assert.ok(txt.includes('Café Brasa') && txt.includes('0–3 s') && txt.includes('nada inventado')); ok('ficha em texto para o Diretor Criativo')
if (process.argv.includes('--write')) writeFileSync('docs/motion/ficha-exemplo.md', `> Gerado por \`scripts/test-client-sheet.mjs --write\` — empresa **fictícia** do piloto (M2).\n\n${txt}\n`)
assert.equal(readFileSync('docs/motion/ficha-exemplo.md', 'utf8').includes(txt), true); ok('exemplo nos docs igual ao que o código gera')
console.log(`\n${n} ok`)
