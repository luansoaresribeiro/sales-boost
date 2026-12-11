import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-presentation-request.mjs
// Pedido de apresentação comercial (dono, 06/12): questionário grátis, validação e estados do pedido.
import { activeFields, ALL_FIELDS, PRESENTATION_STEPS, canTransition, clientCanEdit, deliveryUrlOk, firstStepWithError, isOpen, REQUEST_STATUSES, STATUS_LABEL, validateAnswers } from '../supabase/functions/_shared/presentationForm.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(readFileSync('src/lib/presentationForm.ts', 'utf8'), readFileSync('supabase/functions/_shared/presentationForm.ts', 'utf8')); ok('cópia da tela idêntica à regra do servidor')
assert.equal(PRESENTATION_STEPS.length, 6); ok('6 etapas: ficha curta (3) + 3 do vídeo (dono, 09/12 (3))')
assert.equal(new Set(ALL_FIELDS.map(f => f.key)).size, ALL_FIELDS.length); ok('nenhuma pergunta repetida')
for (const f of ALL_FIELDS) assert.ok(f.label.pt && f.label.en, f.key)
ok('toda pergunta em português e inglês')

const PREFIX = 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/u1/'
const full = {
  business_name: '  Clínica Sorriso  ', company_goals: 'Atrair mais famílias do bairro', segment: 'Odontologia', video_language: 'pt', offer: 'Tratamentos odontológicos', audience: 'Famílias do bairro',
  problem: 'Medo de dentista', differentials: 'Atendimento sem dor', video_type: 'empresa', goal: 'vender', tone: 'proximo', duration: '60', cta: 'Agendar avaliação', music_mood: 'calma', voiceover: 'sem', contact: '(21) 99999-0000',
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
assert.equal(firstStepWithError({ cta: 'obrigatório' }), 3); ok('erro só na chamada → etapa do vídeo (4ª)')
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

// Tipos de vídeo (dono, 07/12 (2))
import('../supabase/functions/_shared/videoTypes.ts').then(({ VIDEO_TYPES, typesFor, typeFits, beatPlan }) => {
  assert.equal(readFileSync('src/lib/videoTypes.ts', 'utf8'), readFileSync('supabase/functions/_shared/videoTypes.ts', 'utf8')); ok('tipos: cópia da tela idêntica')
  assert.deepEqual(typesFor('30').map(t => t.key), ['produto', 'oferta', 'convite', 'outro']); ok('30 s: produto, oferta, convite + outro')
  assert.deepEqual(typesFor('60').map(t => t.key), ['empresa', 'comercial', 'pitch', 'outro']); assert.deepEqual(typesFor('90').map(t => t.key), ['empresa', 'comercial', 'pitch', 'outro']); ok('60 e 90 s: empresa, comercial, pitch + outro')
  for (const t of VIDEO_TYPES) { assert.ok(t.name.pt && t.name.en && t.desc.pt && t.desc.en, t.key); assert.ok(Math.abs(t.beats.reduce((a, x) => a + x.share, 0) - 1) < 0.001, t.key + ' soma'); for (const d of t.durations) { const plan = beatPlan(t.key, Number(d)); assert.equal(plan[0].from, 0); assert.equal(plan.at(-1).to, Number(d)); for (let i = 1; i < plan.length; i++) assert.equal(plan[i].from, plan[i - 1].to) } }
  ok('todo tipo em PT/EN; as cenas cobrem o vídeo inteiro, sem buraco')
  assert.ok(typeFits('produto', '30') && !typeFits('produto', '60') && !typeFits('pitch', '30') && !typeFits('x', '30')); ok('tipo combina com a duração')
  assert.equal(validateAnswers({ ...full, video_type: 'produto' }, PREFIX).errors.video_type, 'esse tipo não combina com a duração escolhida'); ok('briefing recusa tipo de 30 s num vídeo de 60 s')
  const prod = validateAnswers({ ...full, duration: '30', video_type: 'produto' }, PREFIX)
  assert.equal(prod.errors.hero_item, 'obrigatório'); ok('pergunta própria do tipo é exigida')
  const other = validateAnswers({ ...full, hero_item: 'Clareamento', pitch_offer: 'x' }, PREFIX)
  assert.ok(!('hero_item' in other.answers) && !('pitch_offer' in other.answers)); ok('resposta de outro tipo é descartada')
  assert.ok(!activeFields({ video_type: 'empresa' }).some(f => f.key === 'hero_item') && activeFields({ video_type: 'empresa' }).some(f => f.key === 'company_story')); ok('só as perguntas do tipo escolhido aparecem')
  const outro = validateAnswers({ ...full, video_type: 'outro' }, PREFIX)
  assert.equal(outro.errors.video_type_other, 'obrigatório'); assert.deepEqual(validateAnswers({ ...full, video_type: 'outro', video_type_other: 'Cardápio de inverno' }, PREFIX).errors, {}); ok('"Outro" exige o texto livre (dono, 07/12)')
    // Formulário único da empresa (07/12 (3))
  return import('../supabase/functions/_shared/presentationForm.ts').then(({ COMPANY_STEPS, VIDEO_STEPS, COMPANY_FIELD_KEYS, companyPart, companyErrors }) => {
    assert.deepEqual(COMPANY_STEPS.map(s => s.key), ['empresa', 'oferta', 'materiais']); assert.deepEqual(VIDEO_STEPS.map(s => s.key), ['objetivo', 'detalhes', 'som']); ok('cadastro = 5 etapas da empresa; o vídeo pergunta só objetivo e chamada')
    assert.equal(COMPANY_STEPS.length + VIDEO_STEPS.length, PRESENTATION_STEPS.length); ok('nenhuma pergunta ficou de fora')
    assert.ok(COMPANY_FIELD_KEYS.includes('contact') && COMPANY_FIELD_KEYS.includes('logo') && !COMPANY_FIELD_KEYS.includes('company_goals') && !COMPANY_FIELD_KEYS.includes('products') && !COMPANY_FIELD_KEYS.includes('problem') && !COMPANY_FIELD_KEYS.includes('video_type') && !COMPANY_FIELD_KEYS.includes('cta')); assert.equal(COMPANY_FIELD_KEYS.length, 12); ok('ficha curta (12 perguntas, 09/12 (3)): contato e logo nela; objetivos, produtos, problema, tipo e chamada fora')
    const part = companyPart(v.answers); assert.ok(part.business_name && !('video_type' in part) && !('cta' in part)); ok('a ficha guarda só a parte da empresa')
    const only = validateAnswers({ business_name: 'X Ltda', company_goals: 'Vender mais', segment: 'Café', video_language: 'pt', offer: 'Café', audience: 'Gente', problem: 'Sono', differentials: 'Torra', logo: PREFIX + 'logo.png', contact: '(21) 9999-0000' }, PREFIX)
    assert.deepEqual(companyErrors(only.errors), {}); assert.ok(only.errors.video_type || only.errors.cta); ok('a ficha pode ficar completa sem as perguntas do vídeo'); assert.ok(companyErrors(validateAnswers({ business_name: 'X Ltda' }, PREFIX).errors).logo); ok('o logo é obrigatório na ficha da empresa (09/12)')
    console.log(`\n${n} ok`)
  })
})
{
  // Regressão (dono, 08/12): "Completar a ficha" fechava para quem já tinha vídeo pago. A ficha é da empresa: o servidor
  // grava ANTES da trava do pedido pago e não abre pedido novo; a tela só manda para "Meus vídeos" no modo vídeo.
  const fn = readFileSync('supabase/functions/presentation-request/index.ts', 'utf8')
  const iBrief = fn.indexOf("if (action === 'brief')"), iLock = fn.indexOf('if (!clientCanEditBriefing(cur.status'), iOpen = fn.indexOf('let cur = await draftOf(companyId)')
  if (!(iBrief > 0 && iBrief < iOpen && iBrief < iLock)) throw new Error('ficha da empresa tem de ser gravada antes da trava do pedido pago')
  const page = readFileSync('src/pages/request/PresentationRequestPage.tsx', 'utf8')
  if (page.includes('navigate(PRESENTATION_PATH')) throw new Error('a ficha da empresa não pode fechar para quem já pagou')
  console.log('ok - ficha da empresa abre e grava mesmo com vídeo já pago (regressão 08/12)')
  // Vários vídeos por empresa (dono, 11/12 (23)): com vídeo pago e sem rascunho, o formulário de vídeo abre um pedido NOVO.
  if (!page.includes("if (d.draft_id === null && d.request && isPaidStage(d.request.status as Stage))")) throw new Error('vídeo pago não pode bloquear um pedido novo')
  if (!fn.includes(".in('status', DRAFT_STAGES)") || !fn.includes("const DRAFT_STAGES = ['started', 'briefing_done', 'submitted']")) throw new Error('o servidor edita só o rascunho')
  const mig = readFileSync('supabase/migrations/20261211140000_varios_videos.sql', 'utf8')
  if (!mig.includes("where status in ('started', 'briefing_done', 'submitted')")) throw new Error('índice: 1 rascunho por empresa, não 1 pedido aberto')
  console.log('ok - vários vídeos por empresa: 1 rascunho por vez, pagos e em produção convivem (11/12)')
}
{
  // Som, estilo e marca + logo obrigatório (dono, 09/12)
  const P = 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/u1/'
  const r = validateAnswers({ business_name: 'XY Ltda' }, P)
  if (!r.errors.logo || !r.errors.music_mood) throw new Error('logo e música são obrigatórios')
  if (r.errors.voiceover || r.errors.subtitles) throw new Error('sem narração nem legenda (09/12 (7))')
  if (validateAnswers({ voiceover: 'feminina' }, P).answers.voiceover !== undefined) throw new Error('narração antiga é ignorada')
  if (r.errors.sound_ideas || r.errors.logo_corner || r.errors.reference_url || r.errors.avoid) throw new Error('legenda, logo no canto, referência e o que evitar são opcionais')
  if (!validateAnswers({ reference_url: 'javascript:alert(1)' }, P).errors.reference_url) throw new Error('link de referência inválido tem de ser recusado')
  console.log('ok - logo obrigatório; música e narração obrigatórias; legenda, logo no canto, referência e "o que evitar" opcionais')
}
