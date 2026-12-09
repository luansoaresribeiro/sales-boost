import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-blueprint.mjs — Production Blueprint (dono, 09/12 (7)).
import { blueprintIssues, highRiskScenes, isBlueprint } from '../src/lib/blueprint.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/blueprint.ts', 'utf8'), readFileSync('supabase/functions/_shared/blueprint.ts', 'utf8')); ok('cópia idêntica em _shared')
const P = 'https://x.supabase.co/storage/v1/object/public/post-images/renders/c1/'
const REF = 'https://vimeo.com/111'
const g = { concept: 'O mármore como obra', emotion: 'admiração', direction: 'luxury-editorial', direction_why: 'mármore de alto padrão', refs: [REF], palette: ['#111', '#d9c7a7'], light: 'rasante suave', contrast: 'alto', camera: 'push-in lento', motion: 'tipografia fina', sound: 'pedra encostando, piano' }
const sc = (o) => ({ from: 0, to: 5, title: 'Revelação', text: '', visual: 'mármore surge da sombra', motion: 'push-in', transition: 'luz', sound: 'impacto contido', mode: 'video', purpose: 'curiosidade', shot: 'close-up', camera: 'push-in lento', light: 'rasante', composition: 'descentralizado', ref_photo: P + 'f.jpg', view: 'frente', prompt: 'slow push-in on the real slab, no text, no logos', ...o })
const base = (o = {}) => ({ version: 2, family: 'showcase', client: 'Pedras', video_type: 'showcase_hero', seconds: 10, format: '9:16', style: 'premium-minimalista', style_why: 'x', music: 'piano', global: g, level: 1,
  product: { silhouette: 'placa retangular', geometry: '3 x 1,5 m', material: 'mármore', texture: 'veio dourado', color: 'branco', details: 'borda reta', branding: '', scale: 'placa inteira' },
  scenes: [sc({}), sc({ from: 5, to: 10, title: 'Marca', mode: 'higgsedit', ref_photo: undefined, view: undefined, prompt: undefined })], ...o })
const ctx = { photos: [P + 'f.jpg', P + 'd.jpg', P + 'u.jpg'], views: ['frente', 'detalhe', 'uso'], approvedRefs: [REF] }
assert.deepEqual(blueprintIssues(base(), ctx), []); ok('blueprint completo do Showcase passa')
assert.ok(isBlueprint(base()) && !isBlueprint({ scenes: [] })); ok('lê o formato novo e reconhece o antigo')
assert.ok(blueprintIssues(base({ global: { ...g, refs: ['https://x.com/nao'] } }), ctx).some(e => /não aprovada/.test(e))); ok('só referência aprovada pelo dono')
assert.ok(blueprintIssues(base({ global: { ...g, direction: 'futuristic' } }), ctx).some(e => /estilo de motion/.test(e))); ok('estilo de motion tem de ser o da direção')
assert.ok(blueprintIssues(base({ family: 'tour', global: { ...g, direction: 'bold-advertising' }, style: '2d-flat' }), ctx).some(e => /não serve/.test(e))); ok('direção tem de servir à família')
assert.ok(blueprintIssues(base({ music: 'piano + narração feminina' }), ctx).some(e => /sem narração/.test(e))); ok('narração é recusada')
assert.ok(blueprintIssues(base({ scenes: [sc({ ref_photo: 'https://outro.com/x.jpg' }), base().scenes[1]] }), ctx).some(e => /foto real/.test(e))); ok('cena de IA só com foto real do pedido')
assert.ok(blueprintIssues(base({ scenes: [sc({ prompt: 'slow push-in' }), base().scenes[1]] }), ctx).some(e => /no text/.test(e))); ok('prompt de IA precisa dizer "no text"')
const orbit = base({ scenes: [sc({ camera: 'órbita 360 lenta', prompt: 'slow 360 orbit, no text' }), base().scenes[1]] })
const e1 = blueprintIssues(orbit, ctx)
assert.ok(e1.some(e => /fora das vistas/.test(e)) && e1.some(e => /alto risco/.test(e))); ok('giro sem fotos de lado e de trás é recusado e é alto risco')
const orbitOk = base({ scenes: [sc({ camera: 'órbita lenta', prompt: 'slow orbit, no text', high_risk: true }), base().scenes[1]] })
assert.deepEqual(blueprintIssues(orbitOk, { ...ctx, views: ['frente', 'lado', 'costas', 'detalhe'] }), []); assert.deepEqual(highRiskScenes(orbitOk), ['Revelação']); ok('com fotos de lado e de trás o giro passa, marcado para o dono olhar')
assert.ok(blueprintIssues(base({ level: 2 }), ctx).some(e => /4\+ fotos/.test(e))); ok('nível 2 (reconstrução) exige 4+ ângulos')
assert.ok(blueprintIssues(base({ product: undefined }), ctx).some(e => /identidade do produto/.test(e))); ok('Showcase exige a ficha de identidade do produto')
const ap = { version: 2, family: 'apresentacao', client: 'Café', video_type: 'empresa', seconds: 5, format: '9:16', style: 'premium-minimalista', style_why: 'x', music: 'calma', global: { ...g, direction: 'modern-minimal', refs: [] },
  scenes: [{ from: 0, to: 5, title: 'Abertura', text: 'Café Brasa', visual: 'logo', motion: 'máscara', transition: 'corte', sound: 'whoosh', mode: 'higgsedit', purpose: 'marca', shot: 'centro', camera: 'parada', light: 'suave', composition: 'centro', hierarchy: 'logo primeiro', typography: 'sans fina', background: 'gradiente' }] }
assert.deepEqual(blueprintIssues(ap, { photos: [], approvedRefs: [] }), []); ok('apresentação em Higgsedit com hierarquia, tipografia e fundo passa')
assert.ok(blueprintIssues({ ...ap, scenes: [{ ...ap.scenes[0], typography: '' }] }, { photos: [], approvedRefs: [] }).some(e => /typography/.test(e))); ok('apresentação sem tipografia definida é recusada')
console.log(`\n${n} ok`)
