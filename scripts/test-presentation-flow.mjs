import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-presentation-flow.mjs
// Jornada da apresentação — fase 1 (dono, 06/12): pacotes e preços, etapas, prazo de 5 dias úteis, cadastro curto, WhatsApp e e-mails.
import { canRequestRevision, REVISION_BUSINESS_DAYS, REVISION_RULE, REVISIONS_INCLUDED, revisionState, validateRevision, deliveryFileName, deliveryFileProblem, deliveryInfo, deliveryPath, deliveryPathOk, DELIVERY_MAX_BYTES, addBusinessDays, ALL_STAGES, brl, briefingPercent, businessDaysLeft, clientCanEditBriefing, deadlineState, DELIVERY_BUSINESS_DAYS, emailFor, isOpenStage, isPaidStage, ownerCan, PACKAGES, PACKAGE_KEYS, STAGE_LABEL, validateStart, viewStage, waLink } from '../supabase/functions/_shared/presentationFlow.ts'
import { ALL_FIELDS } from '../supabase/functions/_shared/presentationForm.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(readFileSync('src/lib/presentationFlow.ts', 'utf8'), readFileSync('supabase/functions/_shared/presentationFlow.ts', 'utf8')); ok('cópia da tela idêntica à regra do servidor')
assert.deepEqual(PACKAGE_KEYS.map(k => PACKAGES[k].cents), [49000, 55000, 59000]); ok('preços do dono: R$ 490 / 550 / 590')
assert.equal(brl(49000), 'R$ 490'); ok('preço em reais')
const site = readFileSync('src/i18n.ts', 'utf8')
for (const k of PACKAGE_KEYS) assert.ok(site.includes(`${k} s · ${brl(PACKAGES[k].cents)}`), k)
ok('o site mostra os mesmos preços da regra')
assert.equal(DELIVERY_BUSINESS_DAYS, 5); ok('prazo: 5 dias úteis')

// Prazo em dias úteis
const fri = new Date('2026-12-04T15:00:00Z') // sexta
assert.equal(addBusinessDays(fri, 5).toISOString().slice(0, 10), '2026-12-11'); ok('pago na sexta → pronto na sexta seguinte (fim de semana não conta)')
const wed = new Date('2026-12-09T15:00:00Z')
assert.equal(addBusinessDays(wed, 5).toISOString().slice(0, 10), '2026-12-16'); ok('pago na quarta → quarta seguinte')
assert.equal(businessDaysLeft(new Date('2026-12-11T15:00:00Z'), new Date('2026-12-07T10:00:00Z')), 4); ok('segunda → sexta: faltam 4 dias úteis')
assert.equal(businessDaysLeft(new Date('2026-12-11T15:00:00Z'), new Date('2026-12-11T10:00:00Z')), 0); ok('vence hoje = 0')
assert.ok(businessDaysLeft(new Date('2026-12-11T15:00:00Z'), new Date('2026-12-14T10:00:00Z')) < 0); ok('passou do prazo = negativo')
const due = new Date('2026-12-11T15:00:00Z')
assert.equal(deadlineState(due, new Date('2026-12-04T10:00:00Z'), 'paid'), 'ok')
assert.equal(deadlineState(due, new Date('2026-12-09T10:00:00Z'), 'in_production'), 'soon')
assert.equal(deadlineState(due, new Date('2026-12-11T10:00:00Z'), 'paid'), 'today')
assert.equal(deadlineState(due, new Date('2026-12-11T16:00:00Z'), 'paid'), 'late')
assert.equal(deadlineState(due, new Date('2026-12-20T10:00:00Z'), 'delivered'), 'none'); ok('alerta do prazo: no prazo · em breve · hoje · atrasado; entregue não alerta')

// Etapas
assert.ok(ownerCan('paid', 'in_production') && ownerCan('in_production', 'delivered')); ok('dono: pago → produção → entregue')
assert.ok(!ownerCan('started', 'paid') && !ownerCan('briefing_done', 'paid')); ok('ninguém marca "pago" à mão: só o Stripe')
assert.ok(!ownerCan('paid', 'delivered')); ok('não entrega sem passar pela produção')
assert.ok(!ownerCan('delivered', 'cancelled')); ok('entregue é final')
assert.ok(clientCanEditBriefing('started') && clientCanEditBriefing('briefing_done') && !clientCanEditBriefing('paid')); ok('cliente edita o briefing até pagar')
assert.ok(isOpenStage('started') && !isOpenStage('delivered') && !isOpenStage('cancelled')); ok('pedido aberto')
assert.ok(isPaidStage('in_production') && isPaidStage('approved') && !isPaidStage('briefing_done')); ok('etapas pagas')
assert.equal(viewStage('approved'), 'paid'); assert.equal(viewStage('submitted'), 'briefing_done'); assert.equal(viewStage('in_production'), 'in_production'); ok('pedido de teste antigo aparece na etapa certa')
for (const s of ALL_STAGES) assert.ok(STAGE_LABEL[s].pt && STAGE_LABEL[s].en)
ok('toda etapa com nome PT/EN')

// Cadastro curto
const good = validateStart({ name: ' Ana  Souza ', email: 'Ana@Empresa.com', whatsapp: '(21) 99876-5432', company: 'Doce Lar', package: '60' })
assert.deepEqual(good.data, { name: 'Ana Souza', email: 'ana@empresa.com', whatsapp: '21998765432', company: 'Doce Lar', package: '60' }); ok('cadastro limpo (e-mail minúsculo, só dígitos no WhatsApp)')
const bad = validateStart({ name: 'A', email: 'x@', whatsapp: '123', company: '', package: '45' })
assert.deepEqual(Object.keys(bad.errors).sort(), ['company', 'email', 'name', 'package', 'whatsapp']); ok('cada campo errado marcado')
assert.equal(validateStart({ ...good.data, website_hp: 'http://spam' }).errors._bot, 'bot'); ok('campo invisível pega robô')

assert.equal(waLink('(21) 99876-5432', 'Oi Ana'), 'https://wa.me/5521998765432?text=Oi%20Ana'); ok('WhatsApp do Brasil ganha 55')
assert.equal(waLink('+1 305 555 0100', 'Hi'), 'https://wa.me/13055550100?text=Hi'); ok('número de fora fica como está')

const e1 = emailFor('started', 'pt', { name: 'Ana Souza', link: 'https://x/l' })
assert.equal(e1.subject, 'Sua solicitação foi iniciada — continue de onde parou'); assert.ok(e1.text.includes('Olá, Ana!') && e1.text.includes('https://x/l')); ok('e-mail inicial com o texto do dono e o link')
const e2 = emailFor('paid', 'pt', { name: 'Ana', link: 'https://x', pkg: '90', due: new Date('2026-12-11T15:00:00Z') })
assert.ok(e2.text.includes('Apresentação 90 s') && e2.text.includes('11/12/2026') && e2.text.includes('5 dias úteis')); ok('e-mail de pagamento com pacote e prazo')
assert.ok(emailFor('delivered', 'en', { name: 'Bob', link: 'https://x' }).subject === 'Your video is ready'); ok('e-mail de entrega em inglês')
for (const t of [e1.text, e2.text]) assert.ok(!/aprovad/i.test(t))
ok('nenhum e-mail diz "aprovado" antes de pagar')

assert.equal(briefingPercent({}, ALL_FIELDS), 0)
const full = Object.fromEntries(ALL_FIELDS.map(f => [f.key, f.type === 'images' || f.type === 'multi' || f.type === 'list' ? ['x'] : 'x']))
assert.equal(briefingPercent(full, ALL_FIELDS), 100)
const req = Object.fromEntries(ALL_FIELDS.filter(f => f.required).map(f => [f.key, 'x']))
assert.ok(briefingPercent(req, ALL_FIELDS) > 50 && briefingPercent(req, ALL_FIELDS) < 100); ok('briefing %: obrigatórios pesam mais')

// Entrega do arquivo final (dono, 07/12)
assert.equal(deliveryFileProblem('video/mp4', 30e6), null); assert.equal(deliveryFileProblem('video/quicktime', 1000), null); ok('aceita MP4 e MOV')
assert.ok(deliveryFileProblem('image/png', 1000)); assert.ok(deliveryFileProblem('video/webm', 1000)); ok('recusa o que não é MP4/MOV')
assert.ok(deliveryFileProblem('video/mp4', DELIVERY_MAX_BYTES + 1)); assert.ok(deliveryFileProblem('video/mp4', 0)); ok('até 50 MB, nunca vazio')
const rid = '3f1c2a9e-1111-4222-8333-444455556666'
assert.ok(deliveryPathOk(deliveryPath(rid, 1765000000000, 'mp4'), rid)); ok('caminho do próprio pedido é aceito')
assert.ok(!deliveryPathOk(deliveryPath('3f1c2a9e-0000-4222-8333-444455556666', 1765000000000, 'mp4'), rid)); assert.ok(!deliveryPathOk(`${rid}/../x.mp4`, rid)); assert.ok(!deliveryPathOk(`${rid}/1765000000000.exe`, rid)); ok('caminho de outro pedido ou estranho é recusado')
assert.equal(deliveryFileName('Clínica Sorriso & Cia', '60', 'mp4'), 'Clinica-Sorriso-Cia-SalesBoost-60s.mp4'); assert.equal(deliveryFileName('', null, 'mov'), 'Video-SalesBoost.mov'); ok('nome do arquivo baixado: limpo, com empresa e duração')
assert.equal(deliveryInfo(50_595_000, { width: 1080, height: 1920, duration: 58.4 }), '48,3 MB · 1080×1920 · 0:58'); assert.equal(deliveryInfo(null, null), ''); ok('tamanho, resolução e duração para a tela')

// Revisões (dono, 07/12 (2))
assert.equal(REVISIONS_INCLUDED, 1); assert.equal(REVISION_BUSINESS_DAYS, 2); ok('1 rodada incluída, em até 2 dias úteis')
assert.ok(REVISION_RULE.pt.includes('roteiro') && REVISION_RULE.en.includes('storyboard')); ok('regra diz que mudar o roteiro é pedido novo (PT e EN)')
assert.ok(canRequestRevision({ status: 'delivered' })); assert.ok(!canRequestRevision({ status: 'in_production' })); ok('só pede revisão depois da entrega')
assert.ok(!canRequestRevision({ status: 'delivered', revision_requested_at: '2026-12-08' })); ok('a rodada incluída só pode ser pedida uma vez')
assert.equal(revisionState({ status: 'delivered' }), 'none'); assert.equal(revisionState({ status: 'delivered', revision_requested_at: 'x' }), 'open'); assert.equal(revisionState({ status: 'delivered', revision_requested_at: 'x', revision_delivered_at: 'y' }), 'done'); ok('estados da revisão: nenhuma → aberta → entregue')
assert.ok(validateRevision('curto').error); assert.equal(validateRevision('Trocar o telefone no final').text, 'Trocar o telefone no final'); assert.equal(validateRevision('x'.repeat(3000)).text.length, 1500); ok('pedido de ajuste: mínimo 10 letras, corta em 1500')

assert.equal(validateStart({ name: 'Ana', email: 'a@b.com', whatsapp: '21999990000', company: 'XY Ltda', package: '30', video_type: 'produto' }).data.video_type, 'produto'); ok('cadastro guarda o tipo de vídeo')
assert.ok(validateStart({ name: 'Ana', email: 'a@b.com', whatsapp: '21999990000', company: 'XY Ltda', package: '30', video_type: 'pitch' }).errors.video_type); ok('cadastro recusa tipo que não combina com o pacote')
assert.equal(validateStart({ name: 'Ana', email: 'a@b.com', whatsapp: '21999990000', company: 'XY Ltda', package: '60' }).data.video_type, undefined); ok('tipo é opcional no cadastro (escolhe no briefing)')
assert.equal(briefingPercent({ video_type: 'empresa' }, ALL_FIELDS) === briefingPercent({ video_type: 'empresa', hero_item: 'x' }, ALL_FIELDS), true); ok('pergunta de outro tipo não conta no %')

assert.ok(validateStart({ name: 'Ana', email: 'a@b.com', whatsapp: '21999990000', company: 'XY Ltda', package: '30', video_type: 'outro' }).errors.video_type_other); assert.equal(validateStart({ name: 'Ana', email: 'a@b.com', whatsapp: '21999990000', company: 'XY Ltda', package: '60', video_type: 'outro', video_type_other: 'Cardápio novo' }).data.video_type_other, 'Cardápio novo'); ok('cadastro: "Outro" pede e guarda o texto')

console.log(`\n${n} ok`)
