import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-addon-credit.mjs
// Adicionais avulsos (dono, 30/11 (4)): qualquer conta compra; assinante paga menos; contas liberadas à mão não pagam.
import { ADDON_PRICE_CENTS, addonExempt, addonLookupKey, claimAddon, addonStatus } from '../supabase/functions/_shared/addonCredit.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
const FROM = '2026-10-06T00:00:00Z'

assert.deepEqual(ADDON_PRICE_CENTS.tour, { full: 9700, member: 6700 }); assert.deepEqual(ADDON_PRICE_CENTS.staging, { full: 1900, member: 1200 }); ok('preços do dono: tour 97/67, mobiliar 19/12')
assert.equal(addonLookupKey('tour', false), 'sb_addon_tour'); assert.equal(addonLookupKey('tour', true), 'sb_addon_tour_member')
assert.equal(addonLookupKey('staging', true), 'sb_addon_staging_member'); ok('lookup_keys iguais aos do Stripe')
assert.ok(addonExempt({ manual_access: true, created_at: '2026-11-20T00:00:00Z' }, FROM)); ok('liberada à mão não paga por uso')
assert.ok(addonExempt({ manual_access: false, created_at: '2026-09-01T00:00:00Z' }, FROM)); ok('conta antiga não paga por uso')
assert.ok(!addonExempt({ manual_access: false, created_at: '2026-11-20T00:00:00Z' }, FROM)); ok('conta nova (grátis ou assinante) paga por uso')
assert.ok(!addonExempt({ manual_access: null, created_at: null }, FROM)); ok('sem data: paga por uso (nunca dá de graça)')

// Banco falso para claim/status.
function fakeDb(rows, co) {
  const q = (table) => {
    const f = { table, filters: {}, upd: null, head: false }
    const api = {
      select: (_c, o) => { if (o?.head) f.head = true; return api },
      update: (u) => { f.upd = u; return api },
      eq: (k, v) => { f.filters[k] = v; return api },
      order: () => api, limit: () => api,
      maybeSingle: async () => {
        if (table === 'companies') return { data: co }
        const hit = rows.filter(r => Object.entries(f.filters).every(([k, v]) => r[k] === v))
        if (f.upd) { const r = hit[0]; if (!r) return { data: null }; Object.assign(r, f.upd); return { data: { id: r.id } } }
        return { data: hit[0] ?? null }
      },
      then: (res) => res({ count: rows.filter(r => Object.entries(f.filters).every(([k, v]) => r[k] === v)).length }),
    }
    return api
  }
  return { from: q }
}
const rows = [{ id: 'a', company_id: 'c', kind: 'tour', status: 'paid' }]
const db = fakeDb(rows, { created_at: '2026-11-20T00:00:00Z', manual_access: false, access_blocked_at: null })
assert.equal((await addonStatus(db, 'c', 'tour', FROM)).available, 1); ok('1 tour comprado aparece disponível')
assert.equal(await claimAddon(db, 'c', 'tour', 'x'), 'a'); assert.equal(rows[0].status, 'used'); ok('usar pega a compra')
assert.equal(await claimAddon(db, 'c', 'tour', 'y'), null); ok('sem compra: não gera')
assert.equal((await addonStatus(db, 'c', 'staging', FROM)).available, 0); ok('tour comprado não vale para mobiliar')
const blocked = fakeDb([], { created_at: '2026-11-20T00:00:00Z', manual_access: true, access_blocked_at: '2026-11-30' })
assert.ok((await addonStatus(blocked, 'c', 'tour', FROM)).blocked); ok('conta bloqueada não usa, nem liberada à mão')
console.log(`\n${n} ok`)
