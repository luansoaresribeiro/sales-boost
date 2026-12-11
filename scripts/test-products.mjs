import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-products.mjs — aba Produtos (dono, 09/12).
import { sanitizeProduct, showcaseAnswers, MIN_PRODUCT_PHOTOS, maxLevel, chosenEnvs, APPLICATION_KEYS } from '../src/lib/products.ts'
import { ENV_KEYS } from '../src/lib/showcaseVariety.ts'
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
// Níveis do Showcase (dono, 09/12 (7))
{
  const ph = (roles) => roles.map((r, i) => ({ url: OWN + 'p' + i + '.jpg', path: 'p' + i, role: r }))
  assert.equal(maxLevel({ photos: ph(['frente', 'detalhe', 'uso']) }), 1); ok('3 fotos básicas: nível 1 (preso às fotos)')
  assert.equal(maxLevel({ photos: ph(['frente', 'lado', 'costas', 'detalhe']) }), 2); assert.equal(maxLevel({ photos: ph(['frente', 'detalhe', 'uso', 'extra', 'extra']) }), 1); ok('nível 2 só com 4+ ângulos, incluindo lado e trás')
  assert.equal(maxLevel({ photos: ph(['frente']), cad_url: 'https://fab.com/x.step' }), 3); ok('com o CAD do fabricante: nível 3')
  const r = sanitizeProduct({ name: 'Bike', photos: ph(['frente', 'lado', 'costas']), cad_url: 'http://inseguro' }, OWN)
  assert.ok(r.errors.cad_url && r.product.cad_url === null); assert.deepEqual(r.product.photos.map(x => x.role), ['frente', 'lado', 'costas']); ok('papéis lado/costas gravam; CAD só com https')
}
{
  // Material ≠ peça pronta (11/12 (21)).
  const ph3 = ['chapa', 'detalhe', 'rasante'].map((role, i) => ({ url: `${OWN}m${i}.jpg`, path: `m${i}.jpg`, role }))
  const m = sanitizeProduct({ name: 'Taj Mahal', kind: 'material', material: { family: 'Quartzito', finish: 'leather', thickness: '3 cm' }, applications: ['cozinha', 'lareira', 'nave-espacial', 'cozinha'], photos: ph3 }, OWN)
  assert.deepEqual(m.errors, {}); assert.equal(m.product.kind, 'material'); assert.deepEqual(m.product.applications, ['cozinha', 'lareira'])
  assert.deepEqual(m.product.material, { family: 'quartzito', finish: 'leather', thickness: '3 cm', lot: undefined }); assert.deepEqual(m.product.photos.map(x => x.role), ['chapa', 'detalhe', 'rasante'])
  assert.ok(sanitizeProduct({ name: 'Taj', kind: 'material', photos: ph3 }, OWN).errors.applications)
  const peca = sanitizeProduct({ name: 'Bancada', applications: ['cozinha'], photos: ph3 }, OWN).product
  assert.equal(peca.kind, 'peca'); assert.deepEqual(peca.applications, [])
  ok('material: família, acabamento e espessura informados; só ambientes conhecidos; sem ambiente não salva; peça pronta não leva ambiente')
  assert.deepEqual(chosenEnvs(['piso', 'cozinha', 'lareira', 'banheiro', 'mesa'], ['cozinha', 'lareira', 'banheiro', 'mesa']), ['cozinha', 'lareira', 'banheiro']); assert.deepEqual(chosenEnvs('x', ['cozinha']), [])
  assert.equal(showcaseAnswers({ ...m.product, id: '00000000-0000-0000-0000-000000000001' }).product_kind, 'material')
  ok('"Em qual ambiente?": só os permitidos, no máximo 3; o pedido sabe que é material')
  const sql = readFileSync('supabase/migrations/20261211120000_material_aplicacoes.sql', 'utf8')
  const fichaApps = [...sql.slice(sql.indexOf("'applications', jsonb_build_array")).matchAll(/'key', '([a-z_]+)'/g)].map(x => x[1])
  assert.deepEqual([...fichaApps].sort(), [...APPLICATION_KEYS].sort()); assert.deepEqual([...APPLICATION_KEYS].sort(), [...ENV_KEYS].sort())
  ok('ficha "materiais": cada aplicação tem um ambiente pronto no motor (e vice-versa)')
  const a = validateAnswers({ video_type: 'showcase_hero', product_id: '00000000-0000-0000-0000-000000000001', applications: ['cozinha', 'lareira', 'mesa', 'piso', '<x>'] }, OWN).answers
  assert.deepEqual(a.applications, ['cozinha', 'lareira', 'mesa'])
  ok('pedido guarda até 3 ambientes; o servidor confere contra o cadastro')
}
console.log(`\n${n} ok`)
