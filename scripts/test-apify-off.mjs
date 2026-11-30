import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-apify-off.mjs
// Raspagem Apify desligada (dono, 30/11 (7)); notícias (Tavily) ficam; Relatórios fora do menu.
import { apifyOn } from '../supabase/functions/_shared/apifyRule.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.ok(apifyOn(null) && apifyOn({ enabled: true }) && !apifyOn({ enabled: false })); ok('sem linha = ligada; enabled=false = desligada')
for (const f of ['apify-sync', 'monitor-web-mentions', 'monitor-competitor-social', 'map-competitors', 'creative-ideas']) {
  assert.ok(/Deno\.serve\(async \(req\) => \{\n  \{ const apifyOff = await apifyOffResponse\(req\)/.test(readFileSync(`supabase/functions/${f}/index.ts`, 'utf8')), f)
}
ok('as 5 funções que só raspam conferem o interruptor antes de tudo')
assert.ok(readFileSync('supabase/functions/diagnosis-market/index.ts', 'utf8').includes('await apifyTokenIfOn()')); ok('diagnóstico de mercado: sem token com o interruptor desligado')
assert.ok(readFileSync('supabase/functions/marketing-ai/index.ts', 'utf8').includes('(await apifyTokenIfOn()) || null')); ok('marketing-ai: sem token com o interruptor desligado')
assert.ok(!readFileSync('supabase/functions/_shared/marketNewsRun.ts', 'utf8').includes('apifyOff')); ok('notícias do mercado (Tavily) não dependem do interruptor')
const menu = readFileSync('src/pages/dashboard/DashboardLayout.tsx', 'utf8')
assert.ok(!menu.includes("to: '/dashboard/relatorios'")); ok('Relatórios fora do menu')
console.log(`\n${n} ok`)
