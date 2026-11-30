import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-meta-off.mjs
// Meta desligada (dono, 30/11 (6)): nada sai da plataforma; conexões guardadas, religar volta.
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
import { metaOffDecision } from '../supabase/functions/_shared/metaOffRule.ts'
assert.equal(metaOffDecision(true, 'json', 'POST'), 'pass'); ok('ligada: tudo segue')
assert.equal(metaOffDecision(false, 'json', 'POST'), 'json'); ok('desligada: botão recebe aviso')
assert.equal(metaOffDecision(false, 'redirect', 'GET'), 'redirect'); ok('desligada: login da Meta volta para Configurações')
assert.equal(metaOffDecision(false, 'webhook', 'GET'), 'pass'); ok('desligada: verificação da Meta (GET) segue')
assert.equal(metaOffDecision(false, 'webhook', 'POST'), 'ignore'); ok('desligada: mensagem da Meta é ignorada com 200 (sem resposta automática)')
assert.equal(metaOffDecision(false, 'json', 'OPTIONS'), 'pass'); ok('OPTIONS sempre passa')
for (const f of ['instagram-oauth-start', 'instagram-oauth-callback', 'meta-ads-oauth-start', 'meta-ads-oauth-callback', 'meta-business-oauth-callback', 'whatsapp-embedded-signup', 'whatsapp-manual-connect', 'instagram-webhook', 'whatsapp-webhook', 'instagram-performance', 'meta-ads-insights']) {
  const s = readFileSync(`supabase/functions/${f}/index.ts`, 'utf8')
  assert.ok(/Deno\.serve\(async \(req\) => \{\n  \{ const metaOff = await metaOffResponse\(req, '/.test(s), f)
}
ok('as 11 funções da Meta conferem o interruptor antes de tudo')
console.log(`\n${n} ok`)
