import assert from 'node:assert/strict'
// Roda: node --experimental-strip-types scripts/test-spaces.mjs
// Plataforma P2 (dono, 07/12 (3)): aba Espaços — mesmo registro do antigo "Meus imóveis", no formato que o tour lê.
import { validateSpace, spaceMeta, readSpace, ambientesOf, photoRoom, MIN_SPACE_PHOTOS, MAX_SPACE_PHOTOS, SPACE_KINDS } from '../src/lib/spaces.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

const ph = (i, amb) => ({ url: `https://x.supabase.co/storage/v1/object/public/post-images/renders/c1/catalog-${i}.jpg`, path: `renders/c1/catalog-${i}.jpg`, ...(amb ? { ambiente: amb } : {}) })
const five = [ph(1, 'Sala'), ph(2, 'Sala'), ph(3, 'Quarto 1'), ph(4), ph(5, '  Cozinha  ')]

assert.deepEqual(validateSpace({ name: 'Apto Centro', kind: 'airbnb', photos: five }), {}); ok('espaço completo valida')
const e = validateSpace({ name: ' ', kind: 'castelo', photos: five.slice(0, 2) })
assert.ok(e.name && e.kind && e.photos); assert.match(e.photos, /faltam 3/); ok('nome, tipo e fotos mínimas são exigidos')
assert.ok(validateSpace({ name: 'X Y', kind: 'loja', photos: [...five.slice(0, 4), { url: 'http://inseguro/a.jpg', path: 'a' }] }).photos); ok('foto sem https não conta')
assert.equal(MIN_SPACE_PHOTOS, 5); assert.equal(photoRoom(MAX_SPACE_PHOTOS - 2), 2); assert.equal(photoRoom(MAX_SPACE_PHOTOS + 3), 0); ok('teto de fotos')
assert.ok(SPACE_KINDS.includes('restaurante') && SPACE_KINDS.includes('clinica') && SPACE_KINDS.includes('outro')); ok('qualquer espaço físico')

const prev = { photos: [], fields: { legado: 1 }, spaces: { v: 1 }, staged_photos: [{ url: 'https://a', path: 'b' }] }
const m = spaceMeta({ name: '  Loja   da Praia ', kind: 'loja', address: '', photos: [...five, { url: 'https://y/z.jpg' }] }, prev)
// o motor do tour (item-videos) lê meta.photos[].url — tem que continuar igual
assert.deepEqual(m.photos.map(p => p.url), five.map(p => p.url)); ok('meta.photos no formato do tour (url + path), foto sem path fica fora')
assert.equal(m.photos[4].ambiente, 'Cozinha'); assert.equal('ambiente' in m.photos[3], false); ok('ambiente limpo; vazio não grava')
assert.deepEqual(m.fields, { legado: 1, name: 'Loja da Praia', space_kind: 'loja' }); ok('campos: nome, tipo; endereço vazio não grava')
assert.deepEqual(m.spaces, { v: 1 }); assert.equal(m.staged_photos.length, 1); ok('preserva o que a IA e o mobiliamento já gravaram')
assert.equal(spaceMeta({ name: 'A B', kind: 'x', photos: five }).fields.space_kind, 'outro'); ok('tipo inválido vira "outro"')

const old = readSpace({ title: 'Casa 3 quartos', meta: { photos: five.slice(0, 2), fields: { bairro: 'Centro' } } })
assert.equal(old.name, 'Casa 3 quartos'); assert.equal(old.kind, 'imovel'); assert.equal(old.photos.length, 2); ok('cadastro antigo aparece como imóvel')
assert.deepEqual(readSpace({ title: 't', meta: null }).photos, []); ok('meta vazio não quebra')
assert.deepEqual(ambientesOf(m.photos), ['Sala', 'Quarto 1', 'Cozinha']); ok('ambientes distintos em ordem')
console.log(`\n${n} ok`)
