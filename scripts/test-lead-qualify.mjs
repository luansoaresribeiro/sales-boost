import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-lead-qualify.mjs
// P3 (regra do dono, 24/11): lead qualificado = critérios 1 a 6; contestação em até 7 dias com motivo fechado.
import { validContact, contactKey, qualifyLead, canContest, CONTEST_DAYS, DEDUPE_DAYS } from '../supabase/functions/_shared/leadQualify.ts'
import { canContestLead, qualifyLine, CONTEST_REASONS } from '../src/lib/leadStatus.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

for (const c of ['ana@x.com', '(21) 99999-1234', '+55 21 99999-1234', '2133334444']) assert.ok(validContact(c), c)
for (const c of ['', 'ana', '12345', '17841400000000000', 'abc@', '@ana.ig']) assert.ok(!validContact(c), c)
ok('contato válido: e-mail ou telefone com DDD; ID do Instagram não passa')
assert.equal(contactKey('+55 (21) 99999-1234'), contactKey('21999991234')); assert.equal(contactKey('Ana@X.com '), 'ana@x.com'); ok('mesmo contato escrito diferente vira a mesma chave')

const good = { contact: '21999991234', consentAt: '2026-11-29T10:00:00Z', itemId: 'i1', itemAvailable: true, linkId: 'l1', duplicate: false, deliveredAt: '2026-11-29T10:00:00Z' }
assert.deepEqual(qualifyLead(good), { valid: true, qualified: true, failed: [] }); ok('lead da página do imóvel com tudo certo = qualificado')
assert.deepEqual(qualifyLead({ ...good, duplicate: true }).failed, ['repetido']); ok('mesmo contato em 30 dias não qualifica')
assert.deepEqual(qualifyLead({ ...good, itemAvailable: false }).failed, ['imovel']); ok('imóvel indisponível não qualifica')
const dm = qualifyLead({ contact: '17841400000000000', consentAt: null, itemId: null, itemAvailable: null, linkId: null, duplicate: false, deliveredAt: good.deliveredAt })
assert.equal(dm.qualified, false); assert.equal(dm.valid, false); assert.deepEqual(dm.failed, ['contato', 'consentimento', 'imovel', 'origem']); ok('DM do Instagram entra como lead, mas não qualifica (e diz por quê)')
assert.equal(DEDUPE_DAYS, 30); assert.equal(CONTEST_DAYS, 7)

const now = Date.parse('2026-11-29T12:00:00Z')
assert.equal(canContest('2026-11-25T12:00:00Z', null, now), true); assert.equal(canContest('2026-11-20T12:00:00Z', null, now), false)
assert.equal(canContest('2026-11-28T12:00:00Z', '2026-11-28T13:00:00Z', now), false); assert.equal(canContest(null, null, now), false)
assert.equal(canContestLead({ delivered_at: '2026-11-25T12:00:00Z', contested_at: null }, now), true)
ok('contestação: até 7 dias, uma vez (tela e servidor com a mesma regra)')
assert.deepEqual([...CONTEST_REASONS], ['contato_invalido', 'duplicado', 'nao_comprador', 'spam']); ok('motivos fechados')

assert.equal(qualifyLine({ qualified_at: 'x', qualify_failed: [], delivered_at: 'x' }, 'pt').ok, true)
assert.match(qualifyLine({ qualified_at: null, qualify_failed: ['consentimento', 'origem'], delivered_at: 'x' }, 'pt').text, /falta: consentimento, link de origem/)
assert.equal(qualifyLine({ qualified_at: null, qualify_failed: null, delivered_at: null }, 'pt').ok, null); ok('a tela explica por que não qualificou')

const mig = readFileSync(new URL('../supabase/migrations/20261129130000_lead_qualificado.sql', import.meta.url), 'utf8')
assert.ok(/new\.qualified_at\s*:= old\.qualified_at/.test(mig) && /interval '7 days'/.test(mig)); ok('banco: login da imobiliária não marca "qualificado" e só contesta em 7 dias')
const src = (f) => readFileSync(new URL(`../supabase/functions/${f}`, import.meta.url), 'utf8')
for (const f of ['_shared/publicPageRun.ts', 'instagram-webhook/index.ts', '_shared/tools.ts']) assert.ok(src(f).includes('qualifyNewLead('), `${f} não confere o lead`)
ok('todo lead novo passa pela regra (página do imóvel, Instagram, manual)')
console.log(`\n${n} testes ok`)
