import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-presentation-flow.mjs
// Jornada da apresentação — fase 1 (dono, 06/12): pacotes e preços, etapas, prazo de 5 dias úteis, cadastro curto, WhatsApp e e-mails.
import { canRequestRevision, REVISION_BUSINESS_DAYS, REVISION_RULE, REVISIONS_INCLUDED, revisionState, validateRevision, deliveryFileName, deliveryFileProblem, deliveryInfo, deliveryPath, deliveryPathOk, DELIVERY_MAX_BYTES, addBusinessDays, ALL_STAGES, brl, briefingPercent, businessDaysLeft, clientCanEditBriefing, deadlineState, DELIVERY_BUSINESS_DAYS, emailFor, isOpenStage, isPaidStage, ownerCan, PACKAGES, PACKAGE_KEYS, PRICES, priceOf, currencyFor, money, priceLineText, sumByCurrency, tourPrice, STAGING_PRICE, onSale, LINES_FOR_SALE, BONUS_TEXT, BONUS_MIN_VIDEOS, STAGE_LABEL, validateStart, viewStage, waLink } from '../supabase/functions/_shared/presentationFlow.ts'
import { ALL_FIELDS } from '../supabase/functions/_shared/presentationForm.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(readFileSync('src/lib/presentationFlow.ts', 'utf8'), readFileSync('supabase/functions/_shared/presentationFlow.ts', 'utf8')); ok('cópia da tela idêntica à regra do servidor')
// Preços novos (dono, 11/12 (25)): por linha e duração, em real e dólar; idioma decide a moeda.
assert.deepEqual(PACKAGE_KEYS.map(k => PRICES.showcase[k].brl), [49000, 69000, 99000]); assert.deepEqual(PACKAGE_KEYS.map(k => PRICES.showcase[k].usd), [14900, 19900, 29900]); ok('produto: R$ 490/690/990 · US$ 149/199/299')
assert.deepEqual(PRICES.comercial, PRICES.showcase); ok('comercial segue o produto (estimativa)')
assert.deepEqual(PACKAGE_KEYS.map(k => PRICES.apresentacao[k].brl), [69000, 99000, 149000]); assert.deepEqual(PACKAGE_KEYS.map(k => PRICES.apresentacao[k].usd), [19900, 29900, 44900]); ok('empresa: R$ 690/990/1.490 · US$ 199/299/449')
for (const l of Object.keys(PRICES)) for (const k of PACKAGE_KEYS) { const p = PRICES[l][k]; assert.ok(p.brl > 0 && p.usd > 0 && p.brl > p.usd, `${l} ${k}`) }
ok('toda linha e duração tem preço em R$ e US$')
assert.equal(currencyFor('en'), 'usd'); assert.equal(currencyFor('pt'), 'brl'); assert.equal(currencyFor(undefined), 'brl'); ok('inglês cobra em dólar; português (e sem idioma) em real')
assert.equal(priceOf('showcase', '60', 'brl'), 69000); assert.equal(priceOf('showcase', '60', 'usd'), 19900); assert.equal(priceOf(undefined, '90', 'brl'), 149000); assert.equal(priceOf('xyz', '30', 'usd'), 19900); ok('linha desconhecida = vídeo da empresa')
assert.equal(money(149000, 'brl'), 'R$ 1.490'); assert.equal(money(44900, 'usd'), 'US$ 449'); assert.equal(brl(49000), 'R$ 490'); ok('formato: R$ 1.490 · US$ 449')
assert.equal(priceLineText('showcase', 'usd'), '30 s US$ 149 · 60 s US$ 199 · 90 s US$ 299'); ok('texto dos cartões')
assert.equal(tourPrice(5, 'brl'), 79000); assert.equal(tourPrice(12, 'usd'), 29900); assert.equal(tourPrice(20, 'brl'), 119000); assert.deepEqual(STAGING_PRICE, { brl: 4900, usd: 1500 }); ok('passeio: até 8 R$ 790 · 9–15 R$ 990 · 16+ R$ 1.190; mobiliar R$ 49 / US$ 15')
assert.equal(sumByCurrency([{ price_cents: 49000 }, { price_cents: 69000, currency: 'brl' }, { price_cents: 19900, currency: 'usd' }, { price_cents: null }]), 'R$ 1.180 · US$ 199'); assert.equal(sumByCurrency([]), ''); ok('real e dólar nunca somados juntos')
assert.deepEqual(LINES_FOR_SALE, ['showcase']); assert.equal(onSale('showcase'), true); assert.equal(onSale('comercial'), false); assert.equal(onSale(undefined), false); assert.equal(onSale('apresentacao'), false)
assert.ok(PRICES.apresentacao && PRICES.comercial, 'preços guardados'); ok('à venda só o vídeo do produto; empresa e comercial guardados com preço intacto')
assert.equal(BONUS_MIN_VIDEOS, 4); assert.match(BONUS_TEXT.pt, /mais de 3 vídeos/); assert.match(BONUS_TEXT.pt, /plano mensal/); assert.match(BONUS_TEXT.en, /more than 3 videos/); ok('bônus: mais de 3 vídeos ou plano mensal = vídeo da empresa grátis')
const hub = readFileSync('src/pages/dashboard/CreateHubPage.tsx', 'utf8'); assert.ok(hub.includes("onSale('apresentacao') &&") && hub.includes("onSale('comercial') &&") && hub.includes('BONUS_TEXT[lang]')); ok('Gerar meus vídeos esconde os cartões guardados e mostra o bônus')
const fn = readFileSync('supabase/functions/presentation-request/index.ts', 'utf8'); assert.ok(/if \(!onSale\(/.test(fn)); ok('o servidor não cobra tipo guardado')
const site = readFileSync('src/i18n.ts', 'utf8')
for (const t of ['R$ 490 a R$ 990', 'a partir de R$ 790', 'US$ 149 to US$ 299', 'from US$ 249', 'vídeo da empresa grátis']) assert.ok(site.includes(t), t)
assert.ok(!site.includes('R$ 550') && !site.includes("'R$ 590'"), 'preço antigo no site')
ok('o site mostra os mesmos preços da regra (PT em R$, EN em US$)')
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
assert.ok(e2.text.includes('pagamento do Vídeo 90 s') && e2.text.includes('11/12/2026') && e2.text.includes('5 dias úteis')); ok('e-mail de pagamento com pacote e prazo')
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
