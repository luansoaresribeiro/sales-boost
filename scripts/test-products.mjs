import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-products.mjs — aba Produtos (dono, 09/12).
import { sanitizeProduct, showcaseAnswers, MIN_PRODUCT_PHOTOS } from '../src/lib/products.ts'
import { validateAnswers } from '../src/lib/presentationForm.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/products.ts', 'utf8'), readFileSync('supabase/functions/_shared/products.ts', 'utf8')); ok('cópia do servidor idêntica')
const OWN = 'https://x.supabase.co/storage/v1/object/public/post-images/renders/c1/'
const ph = (i, role = 'extra') => ({ url: `${OWN}prod-${i}.jpg`, path: `renders/c1/prod-${i}.jpg`, role })
let r = sanitizeProduct({ name: '  Mármore   Calacatta ', photos: [ph(1, 'uso'), ph(2, 'frente'), ph(3, 'detalhe')], specs: '2 cm, polido' }, OWN)
assert.deepEqual(r.errors, {}); assert.equal(r.product.name, 'Mármore Calacatta'); ok('produto completo passa, nome limpo')
assert.ok(sanitizeProduct({ name: 'X', photos: [] }, OWN).errors.name); assert.match(sanitizeProduct({ name: 'Mesa', photos: [ph(1)] }, OWN).errors.photos, /faltam 2/); ok(`nome e ${MIN_PRODUCT_PHOTOS} fotos obrigatórios`)
assert.ok(sanitizeProduct({ name: 'Mesa', photos: [{ url: 'https://evil.com/a.jpg', path: 'a' }, ph(2), ph(3)] }, OWN).errors.photos); ok('foto de outra conta/site é recusada')
assert.equal(sanitizeProduct({ name: 'Mesa', photos: [{ ...ph(1), role: 'hack' }, ph(2), ph(3)] }, OWN).product.photos[0].role, 'extra'); ok('tipo de foto inválido vira "outra"')
const a = showcaseAnswers({ id: '00000000-0000-4000-8000-000000000001', ...r.product })
assert.deepEqual(a.product_photos, [ph(2).url, ph(3).url, ph(1).url]); assert.equal(a.product_name, 'Mármore Calacatta'); assert.match(a.product_specs, /2 cm/); ok('respostas do Showcase vêm do cadastro, fotos na ordem frente → detalhe → uso')
const PED = 'https://x.supabase.co/storage/v1/object/public/post-images/references/pedido/u1/'
const v = validateAnswers({ line: 'showcase', video_type: 'showcase_hero', duration: '30', ...a, goal: 'vender', cta: 'x' }, [PED, OWN])
assert.equal(v.answers.product_id, a.product_id); assert.equal(v.errors.product_photos, undefined); ok('briefing aceita as fotos da aba Produtos e guarda o produto escolhido')
assert.ok(validateAnswers({ line: 'showcase', video_type: 'showcase_hero', duration: '30', ...a }, PED).errors.product_photos); ok('sem o endereço da empresa, as fotos de produto não passam')
assert.equal(validateAnswers({ video_type: 'empresa', product_id: a.product_id }, [PED, OWN]).answers.product_id, undefined); ok('produto só vale no Product Showcase')
console.log(`\n${n} ok`)
