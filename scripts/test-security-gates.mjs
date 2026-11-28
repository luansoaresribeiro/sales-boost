import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHmac } from 'node:crypto'
// Roda: node --experimental-strip-types scripts/test-security-gates.mjs
// Revisão de segurança (28/11): senha que fecha quando falta, assinatura da Meta, teto do diagnóstico grátis.
import { secretMatches, verifyMetaSignature, metaAppSecrets, overHourlyCap, DIAGNOSIS_MAX_PER_HOUR } from '../supabase/functions/_shared/webhookAuth.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(secretMatches('abc', 'abc'), true)
assert.equal(secretMatches('abc', 'abd'), false); assert.equal(secretMatches('abc', 'ab'), false); assert.equal(secretMatches('abc', undefined), false)
ok('senha certa passa, errada não')
assert.equal(secretMatches(undefined, ''), false); assert.equal(secretMatches('', ''), false); assert.equal(secretMatches('  ', 'x'), false)
ok('variável vazia = ninguém entra (antes: entrava qualquer um)')

const raw = '{"entry":[]}', sign = (s) => 'sha256=' + createHmac('sha256', s).update(raw).digest('hex')
assert.equal(await verifyMetaSignature(raw, sign('app1'), ['app1']), true)
assert.equal(await verifyMetaSignature(raw, sign('app2'), ['app1', 'app2']), true)
assert.equal(await verifyMetaSignature(raw, sign('outro'), ['app1']), false)
assert.equal(await verifyMetaSignature(raw + ' ', sign('app1'), ['app1']), false)
assert.equal(await verifyMetaSignature(raw, null, ['app1']), false)
assert.equal(await verifyMetaSignature(raw, sign('app1'), []), false)
ok('assinatura da Meta: só o corpo assinado com o segredo do app passa')
assert.deepEqual(metaAppSecrets(k => ({ META_APP_SECRET: ' s ', FACEBOOK_APP_SECRET: '' })[k]), ['s']); ok('segredos vazios ignorados')

assert.equal(DIAGNOSIS_MAX_PER_HOUR, 30); assert.equal(overHourlyCap(8), false); assert.equal(overHourlyCap(30), true); assert.equal(overHourlyCap(null), false)
ok('diagnóstico grátis: teto de 30 por hora (pico real 8)')

const src = (f) => readFileSync(new URL(`../supabase/functions/${f}/index.ts`, import.meta.url), 'utf8')
assert.ok(/secretMatches\(Deno\.env\.get\('CRON_SECRET'\), body\.cron_secret\)/.test(src('enzo-daily-report'))); ok('enzo-daily-report exige senha')
assert.ok(src('whatsapp-webhook').includes('verifyMetaSignature(raw,')); ok('whatsapp-webhook confere a assinatura antes de ler')
assert.ok(src('instagram-webhook').includes("from '../_shared/webhookAuth.ts'")); ok('instagram-webhook usa a mesma conferência')
for (const f of ['log-bot-event', 'telegram-chat']) {
  const s = src(f); assert.ok(s.includes('secretMatches(') && !/if \((expectedSecret|envSecret) &&/.test(s), `${f} ainda abre sem variável`)
}
ok('log-bot-event e telegram-chat fecham quando a senha falta')
assert.ok(src('run-diagnosis').includes('overHourlyCap(hourCount)')); ok('run-diagnosis com teto por hora')
console.log(`\n${n} testes ok`)
