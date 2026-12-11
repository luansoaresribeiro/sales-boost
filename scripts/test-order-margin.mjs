import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-order-margin.mjs — margem por vídeo (dono, 10/12 (19)).
import { marginOf, totals, spendUsd, ptaxUrl, ratesFromPtax, validRate } from '../src/lib/orderMargin.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/orderMargin.ts', 'utf8'), readFileSync('supabase/functions/_shared/orderMargin.ts', 'utf8')); ok('cópia do servidor idêntica')

const R = { '2026-12-09': 5.5, '2026-12-10': 5.6 }
const v = marginOf({ kind: 'video', id: 'a', label: 'A3 · produto', paidAt: '2026-12-10', priceCents: 49000, costs: [{ usd: 4, day: '2026-12-09' }, { usd: 3, day: '2026-12-10' }] }, R)
assert.equal(v.costUsd, 7); assert.equal(v.costCents, Math.round(4 * 5.5 * 100 + 3 * 5.6 * 100)); assert.equal(v.marginCents, 49000 - 3880); assert.equal(v.marginPct, 92.1)
ok('venda de R$ 490 com US$ 7 de IA em 2 dias: custo pelo dólar de cada dia (R$ 38,80) e margem de R$ 451,20 (92,1%)')

const noRate = marginOf({ kind: 'video', id: 'b', label: 'B', paidAt: 'x', priceCents: 49000, costs: [{ usd: 1, day: '2026-12-08' }] }, R)
assert.equal(noRate.costCents, null); assert.equal(noRate.marginCents, null); assert.deepEqual(noRate.missingDays, ['2026-12-08']); assert.match(noRate.note, /sem câmbio/)
ok('dia sem dólar: custo e margem ficam vazios ("sem câmbio"), nunca inventados')

const test = marginOf({ kind: 'passeio', id: 'c', label: 'C', paidAt: null, priceCents: null, costs: [{ usd: 2.5, day: '2026-12-10' }] }, R)
assert.equal(test.marginCents, null); assert.match(test.note, /sem venda/)
const free = marginOf({ kind: 'video', id: 'd', label: 'D', paidAt: 'x', priceCents: 55000, costs: [] }, R)
assert.equal(free.costCents, 0); assert.equal(free.marginCents, 55000); assert.match(free.note, /sem gasto/)
ok('passeio de teste (sem venda) não entra na margem; venda sem gasto registrado avisa')

const T = totals([v, test, free])
assert.equal(T.sales, 2); assert.equal(T.revenueCents, 104000); assert.equal(T.costCents, 3880); assert.equal(T.marginCents, 100120); assert.equal(T.unsoldUsd, 2.5)
assert.equal(totals([v, noRate]).costCents, null)
ok('total do mês: só vendas pagas; teste à parte; um dia sem câmbio deixa o total sem custo em reais')

assert.equal(spendUsd({ state: 'falhou', charged_usd: null, estimated_usd: 0.72 }), 0)
assert.equal(spendUsd({ state: 'aceito', charged_usd: null, estimated_usd: '0.72' }), 0.72)
assert.equal(spendUsd({ state: 'concluido', charged_usd: '0.70', estimated_usd: 0.72 }), 0.7)
assert.equal(spendUsd({ state: 'conciliado', charged_usd: null, estimated_usd: 0.72 }), 0)
ok('livro de gasto: falhou não conta; cobrado vale mais que estimado; conciliado só pelo cobrado')

const url = ptaxUrl(['2026-12-10', '2026-12-08'])
assert.ok(url.includes("@dataInicial='12-01-2026'") && url.includes("@dataFinalCotacao='12-10-2026'") && url.startsWith('https://olinda.bcb.gov.br/'))
const bcb = { value: [{ cotacaoVenda: 5.51, dataHoraCotacao: '2026-12-04 13:09:22.1' }, { cotacaoVenda: 5.6, dataHoraCotacao: '2026-12-08 13:04:01.5' }, { cotacaoVenda: 'x', dataHoraCotacao: '2026-12-09' }] }
assert.deepEqual(ratesFromPtax(bcb, ['2026-12-06', '2026-12-08', '2026-12-09', '2026-12-30']), { '2026-12-06': 5.51, '2026-12-08': 5.6, '2026-12-09': 5.6 })
ok('dólar oficial: fim de semana usa o último dia útil; valor quebrado ignorado; nada além de 7 dias')

assert.deepEqual(validRate('2026-12-10', '5.6234'), { day: '2026-12-10', rate: 5.6234 }); assert.equal(validRate('2026-12-10', 56), null); assert.equal(validRate('10/12', 5.5), null)
ok('correção à mão do dono: só dia válido e dólar entre R$ 1 e R$ 20')
// Venda em dólar (11/12 (25)): preço vira real pelo dólar do dia do pagamento.
const R2 = { '2026-12-09': 5.5, '2026-12-10': 5.6 }
const us = marginOf({ kind: 'video', id: 'u', label: 'U', paidAt: '2026-12-10T15:00:00Z', priceCents: 19900, currency: 'usd', costs: [{ usd: 4, day: '2026-12-09' }] }, R2)
assert.equal(us.priceUsdCents, 19900); assert.equal(us.priceCents, Math.round(19900 * 5.6)); assert.equal(us.marginCents, Math.round(19900 * 5.6) - 2200)
const usNo = marginOf({ kind: 'video', id: 'v', label: 'V', paidAt: '2026-12-11T15:00:00Z', priceCents: 19900, currency: 'usd', costs: [] }, R2)
assert.equal(usNo.priceCents, null); assert.equal(usNo.marginCents, null); assert.deepEqual(usNo.missingDays, ['2026-12-11'])
const tt = totals([us, usNo]); assert.equal(tt.sales, 2); assert.equal(tt.marginCents, null)
ok('venda em US$ 199: vira R$ pelo dólar do dia do pagamento; sem câmbio do dia, a margem fica pendente e a venda ainda conta')
console.log(`\n${n} ok`)
