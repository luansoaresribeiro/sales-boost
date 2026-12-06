import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-presentation-request.mjs
// Pedido de apresentação comercial (dono, 06/12): questionário grátis, validação e estados do pedido.
import { ALL_FIELDS, PRESENTATION_STEPS, canTransition, clientCanEdit, deliveryUrlOk, firstStepWithError, isOpen, REQUEST_STATUSES, STATUS_LABEL, validateAnswers } from '../supabase/functions/_shared/presentationForm.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(readFileSync('src/lib/presentationForm.ts', 'utf8'), readFileSync('supabase/functions/_shared/presentationForm.ts', 'utf8')); ok('cópia da tela idêntica à regra do servidor')
assert.equal(PRESENTATION_STEPS.length, 7); ok('7 etapas (a landing diz "7 etapas")')
assert.equal(new Set(ALL_FIELDS.map(f => f.key)).size, ALL_FIELDS.length); ok('nenhuma pergunta repetida')
for (const f of ALL_FIELDS) assert.ok(f.label.pt && f.label.en, f.key)
ok('toda pergunta em português e inglês')

const PREFIX = 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/u1/'
const full = {
  business_name: '  Clínica Sorriso  ', segment: 'Odontologia', video_language: 'pt', offer: 'Tratamentos odontológicos', audience: 'Famílias do bairro',
  problem: 'Medo de dentista', differentials: 'Atendimento sem dor', goal: 'vender', tone: 'proximo', duration: '60', cta: 'Agendar avaliação', contact: '(21) 99999-0000',
  website: 'clinicasorriso.com.br', products: ['Clareamento', '', 'Implante', 'a', 'b', 'c', 'd'], channels: ['site', 'tiktok', 'site'],
  logo: PREFIX + 'logo.png', photos: [PREFIX + '1.jpg'], hacker: 'x', proof: '', proof_confirmed: false,
}
const v = validateAnswers(full, PREFIX)
assert.deepEqual(v.errors, {}); ok('pedido completo passa')
assert.equal(v.answers.business_name, 'Clínica Sorriso'); ok('texto aparado')
assert.equal(v.answers.website, 'https://clinicasorriso.com.br'); ok('site sem https ganha https')
assert.deepEqual(v.answers.products, ['Clareamento', 'Implante', 'a', 'b', 'c']); ok('lista: vazios fora, no máximo 5')
assert.deepEqual(v.answers.channels, ['site']); ok('opção fora da lista e repetida saem')
assert.equal(v.answers.hacker, undefined); ok('chave desconhecida é descartada')
assert.equal(v.answers.proof_confirmed, undefined); ok('confirmação desmarcada não é gravada')

const miss = validateAnswers({ business_name: 'X' }, PREFIX)
assert.equal(miss.errors.segment, 'obrigatório'); assert.equal(miss.errors.goal, 'obrigatório'); assert.equal(miss.errors.contact, 'obrigatório'); ok('obrigatórios cobrados')
assert.equal(firstStepWithError(miss.errors), 0); ok('volta para a 1ª etapa com erro')
assert.equal(firstStepWithError({ cta: 'obrigatório' }), 5); ok('erro só na chamada → etapa 6')
assert.equal(firstStepWithError({}), -1); ok('sem erro → -1')

assert.equal(validateAnswers({ ...full, goal: 'dominar_o_mundo' }, PREFIX).errors.goal, 'obrigatório'); ok('objetivo fora da lista = vazio')
assert.equal(validateAnswers({ ...full, logo: 'https://evil.com/x.png' }, PREFIX).errors.logo, 'imagem inválida'); ok('imagem de fora do armazenamento recusada')
assert.equal(validateAnswers({ ...full, photos: [PREFIX + '1.jpg', 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/OUTRO/2.jpg'] }, PREFIX).errors.photos, 'imagem inválida'); ok('imagem da pasta de outra conta recusada')
assert.equal(validateAnswers({ ...full, photos: Array.from({ length: 12 }, (_, i) => `${PREFIX}${i}.jpg`) }, PREFIX).answers.photos.length, 8); ok('no máximo 8 fotos')
assert.equal(validateAnswers({ ...full, website: 'javascript:alert(1)' }, PREFIX).errors.website, 'link inválido'); ok('link perigoso recusado')

assert.ok(validateAnswers({ ...full, proof: '15 anos de mercado' }, PREFIX).errors.proof_confirmed); ok('número citado sem confirmar que é real = erro (regra 5)')
assert.deepEqual(validateAnswers({ ...full, proof: '15 anos de mercado', proof_confirmed: true }, PREFIX).errors, {}); ok('número confirmado passa')

assert.ok(canTransition('submitted', 'approved') && canTransition('submitted', 'declined')); ok('recebido → aprovar ou recusar')
assert.ok(canTransition('approved', 'in_production') && canTransition('in_production', 'delivered')); ok('aprovado → produção → entregue')
assert.ok(!canTransition('submitted', 'delivered')); ok('não entrega sem aprovar')
assert.ok(!canTransition('delivered', 'declined') && !canTransition('declined', 'approved')); ok('entregue e recusado são finais')
assert.ok(clientCanEdit('submitted') && !clientCanEdit('approved')); ok('cliente só edita enquanto está em análise')
assert.ok(isOpen('in_production') && !isOpen('delivered') && !isOpen('declined')); ok('pedido aberto bloqueia um segundo')
assert.ok(deliveryUrlOk('https://cdn.x.com/v.mp4') && !deliveryUrlOk('http://x.com/v.mp4') && !deliveryUrlOk('javascript:x')); ok('entrega só com link https')
for (const s of REQUEST_STATUSES) assert.ok(STATUS_LABEL[s].pt && STATUS_LABEL[s].en)
ok('todo status tem nome em PT e EN')

console.log(`\n${n} ok`)
