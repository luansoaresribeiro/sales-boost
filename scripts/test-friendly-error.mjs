import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-friendly-error.mjs
// Revisão de 28/11 (onda 3): o cliente nunca vê erro técnico; textos sem Hermes/Telegram; "Ver exemplo".
import { friendlyError } from '../src/lib/friendlyError.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
const F = 'Não deu agora. Tente de novo.'
assert.equal(friendlyError(new Error('A criação de posts novos está pausada por um problema nosso.'), F), 'A criação de posts novos está pausada por um problema nosso.'); ok('mensagem já pensada para o cliente passa')
for (const raw of ['TypeError: Failed to fetch', '{"type":"error","error":{"message":"credit"}}', 'Claude error: overloaded', 'HTTP 500', 'x'.repeat(300), '', null, undefined, 42])
  assert.equal(friendlyError(raw, F), F)
ok('erro técnico, vazio ou longo vira a frase padrão')
const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8')
const strat = read('pages/dashboard/marketingAi/StrategySection.tsx')
assert.ok(!/setGenError\(\(data\.reasoning/.test(strat) && !/\{active\.reasoning\}/.test(strat)); ok('Estratégia não mostra o texto bruto da falha')
assert.ok(!/e instanceof Error \? e\.message/.test(strat)); ok('Estratégia: erros passam pelo friendlyError')
assert.ok(read('pages/dashboard/marketingAi/CatalogItems.tsx').includes('friendlyError(data.error')); ok('Imóveis: erro do pacote passa pelo friendlyError')
for (const p of ['pages/dashboard/TrialVideoPreviews.tsx', 'pages/dashboard/marketingAi/ExperimentsTab.tsx', 'lib/usePendencias.ts']) {
  const s = read(p).split('\n').filter(l => !l.trim().startsWith('//')).join('\n')
  assert.ok(!/Hermes/.test(s), `${p} ainda cita Hermes`)
}
ok('textos do cliente sem Hermes')
assert.ok(!/'telegram'/.test(read('lib/usePendencias.ts'))); ok('pendência "conectar Telegram" removida')
assert.ok(read('pages/dashboard/TrialSummaryPage.tsx').includes('to="/dashboard/oportunidades" />')); ok('resumo soma e leva à mesma tela de oportunidades')
assert.ok(read('pages/dashboard/MarketingAiHubPage.tsx').includes("demo: 'Ver exemplo'")); ok('botão "Ver exemplo"')
console.log(`\n${n} testes ok`)
