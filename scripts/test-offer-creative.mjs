import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-offer-creative.mjs
// Criativo de oferta (dono, 30/11 (8)): só dado real do cadastro; 1 por semana incluso para assinante; R$ 9 / R$ 6.
import { creativeFields, creativePayment, dealOf, isoWeekStart, monthStart, CREATIVE_SIZES } from '../supabase/functions/_shared/offerCreative.ts'
import { ADDON_PRICE_CENTS, ADDON_KINDS, addonLookupKey, INCLUDED_FOR_MEMBERS } from '../supabase/functions/_shared/addonCredit.ts'
import { finalPriceCents } from '../supabase/functions/_shared/videoXp.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
const cfg = { deal_field: 'venda_ou_aluguel', sale_values: ['venda'], rent_values: ['aluguel'], tag_sale: { pt: 'À venda', en: 'For sale' }, tag_rent: { pt: 'Para alugar', en: 'For rent' }, rent_suffix: { pt: '/mês', en: '/mo' }, cta: { pt: 'Agende sua visita', en: 'Book a visit' } }

// A3 real (aluguel Ipanema e venda Barra)
const rent = creativeFields({ tipo: 'Apartamento', bairro: 'Ipanema', quartos: 3, m2: 170, preco: 18000, venda_ou_aluguel: 'Aluguel' }, cfg)
assert.deepEqual(rent, { tag: 'Para alugar', eyebrow: '3 quartos · 170 m²', headline: 'Apartamento Ipanema', offer: 'R$ 18.000/mês', cta: 'Agende sua visita' }); ok('aluguel: preço com /mês e selo "Para alugar"')
const sale = creativeFields({ tipo: 'Apartamento', bairro: 'Barra da Tijuca', quartos: 3, m2: 160, preco: 1950000, venda_ou_aluguel: 'Venda' }, cfg)
assert.equal(sale.offer, 'R$ 1.950.000'); assert.equal(sale.tag, 'À venda'); assert.equal(sale.headline, 'Apartamento Barra da Tijuca'); ok('venda: preço cheio, título sem "em/na"')
const bare = creativeFields({ tipo: 'Casa', bairro: '', preco: '', quartos: null, m2: 5 }, cfg)
assert.deepEqual(bare, { tag: '', eyebrow: '', headline: 'Casa', offer: '', cta: 'Agende sua visita' }); ok('campo vazio ou incoerente (m² 5) não aparece; nunca "R$ —"')
assert.equal(creativeFields({ preco: 500000 }, cfg), null); ok('sem tipo e sem bairro: não gera (nada inventado)')
assert.equal(dealOf({ venda_ou_aluguel: 'Temporada' }, cfg), null); ok('valor desconhecido: sem selo')
assert.equal(creativeFields({ tipo: 'Casa', bairro: 'Leblon', venda_ou_aluguel: 'Venda' }, null).tag, ''); ok('sem ficha: sem selo, CTA genérico')
const us = creativeFields({ tipo: 'House', bairro: 'Boynton Beach', quartos: 1, m2: 1800, preco: '850k', venda_ou_aluguel: 'Sale' }, { ...cfg, sale_values: ['sale'] }, { lang: 'en', currency: '$' })
assert.deepEqual(us, { tag: 'For sale', eyebrow: '1 bedroom · 1,800 sq ft', headline: 'House Boynton Beach', offer: '$850,000', cta: 'Book a visit' }); ok('EUA: inglês, dólar e sq ft')

assert.equal(creativePayment({ blocked: true, exempt: true, member: true, includedUsedThisWeek: 0, credits: 3 }), 'blocked'); ok('conta bloqueada nunca gera')
assert.equal(creativePayment({ blocked: false, exempt: true, member: false, includedUsedThisWeek: 0, credits: 0 }), 'exempt'); ok('liberada à mão não paga')
assert.equal(creativePayment({ blocked: false, exempt: false, member: true, includedUsedThisWeek: 0, credits: 0 }), 'included'); ok('assinante: 1 por semana incluso')
assert.equal(creativePayment({ blocked: false, exempt: false, member: true, includedUsedThisWeek: 1, credits: 2 }), 'addon'); ok('assinante: 2º da semana usa um comprado')
assert.equal(creativePayment({ blocked: false, exempt: false, member: true, includedUsedThisWeek: 1, credits: 0 }), 'need_purchase'); ok('assinante sem compra: precisa comprar o extra')
assert.equal(creativePayment({ blocked: false, exempt: false, member: false, includedUsedThisWeek: 0, credits: 0 }), 'need_purchase'); ok('grátis: compra avulsa')

assert.equal(isoWeekStart(new Date('2026-12-06T23:00:00Z')).toISOString(), '2026-11-30T00:00:00.000Z'); ok('domingo pertence à semana que começou na segunda')
assert.equal(isoWeekStart(new Date('2026-11-30T00:00:00Z')).toISOString(), '2026-11-30T00:00:00.000Z'); ok('segunda abre semana nova')
assert.deepEqual(CREATIVE_SIZES.story, { width: 1080, height: 1920 }); ok('story 9:16, feed 4:5')

assert.deepEqual(ADDON_PRICE_CENTS.creative, { full: 900, member: 600 }); assert.deepEqual(ADDON_PRICE_CENTS.reel, { full: 3900, member: 2700 })
assert.deepEqual(ADDON_PRICE_CENTS.presentation, { full: 14700, member: 9700 }); assert.deepEqual(ADDON_PRICE_CENTS.avatar, { full: 4900, member: 3400 }); ok('preços do dono 30/11 (8)')
assert.ok(ADDON_KINDS.includes('creative') && !ADDON_KINDS.includes('reel') && !ADDON_KINDS.includes('avatar')); ok('só vende o que já existe no Estúdio')
assert.equal(addonLookupKey('creative', true), 'sb_addon_creative_member'); ok('lookup_key do criativo')
assert.equal(finalPriceCents(900, 600, true, 0), 600); assert.equal(finalPriceCents(900, 600, false, 1500), 810); assert.equal(finalPriceCents(900, 600, true, 4000), 540); ok('nível tira mais, teto 40%')
assert.equal(monthStart(new Date('2026-12-31T23:59:00Z')).toISOString(), '2026-12-01T00:00:00.000Z'); ok('avatar: o mês começa no dia 1')
assert.deepEqual(INCLUDED_FOR_MEMBERS.avatar, { per: 'month', count: 1 }); assert.deepEqual(INCLUDED_FOR_MEMBERS.creative, { per: 'week', count: 1 }); ok('assinante: 1 avatar por mês e 1 criativo por semana (dono 02/12 e 30/11)')
console.log(`\n${n} ok`)
