import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-motion-library.mjs
// Biblioteca do motion (dono, 07/12): estilos, storyboards e elementos — e o storyboard do Café Brasa (empresa fictícia).
import { CORE_MOTIONS, MOTION_GROUPS, MOTION_TYPES, motionType, canMove, MODE_CREDITS, STYLES, storyboardCredits, storyboardIssues, validateItem } from '../supabase/functions/_shared/motionLibrary.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }

assert.equal(readFileSync('src/lib/motionLibrary.ts', 'utf8'), readFileSync('supabase/functions/_shared/motionLibrary.ts', 'utf8')); ok('cópia da tela idêntica')
const mig = readFileSync('supabase/migrations/20261208150000_biblioteca_motion.sql', 'utf8')
for (const k of Object.keys(STYLES)) assert.ok(mig.includes(`'${k}'`), k)
ok('o banco aceita os 3 estilos confirmados pelo dono')
assert.deepEqual(Object.values(STYLES), ['Tipografia cinética', '2D flat', 'Premium minimalista']); ok('estilos do piloto (dono, 07/12)')
assert.equal(MODE_CREDITS.video, 35); assert.equal(MODE_CREDITS.image, 0.75); ok('custos de referência consultados em 07/12')
assert.ok(canMove('proposed', 'approved') && canMove('approved', 'archived') && !canMove('archived', 'approved')); ok('situações: proposto → aprovado; nada é apagado, só arquivado')

const lib = JSON.parse(readFileSync('scripts/fixtures/biblioteca-inicial.json', 'utf8'))
for (const s of lib.styles) assert.deepEqual(validateItem(s).errors, {}, s.name)
ok('as 3 fichas de estilo são válidas')
const sb = lib.storyboard.data
assert.deepEqual(storyboardIssues(sb), []); ok('storyboard do Café Brasa: cenas cobrem os 30 s, regra de ouro respeitada')
assert.ok(validateItem(lib.storyboard).errors.kind); ok('storyboard não entra mais na biblioteca (vive no pedido, na Produção)')
assert.equal(storyboardCredits(sb), 0.75); ok('custo estimado do Café Brasa: 0,75 crédito (1 imagem) + render do Higgsedit (medido no M0)')
const ficha = readFileSync('docs/motion/ficha-exemplo.md', 'utf8')
for (const t of ['Desde 2019', '(21) 90000-0000', 'Espresso da casa']) { assert.ok(ficha.includes(t), t); assert.ok(JSON.stringify(sb).includes(t), t) }
ok('textos e números do storyboard vêm da ficha (nada inventado)')

const bad = { ...sb, scenes: [{ ...sb.scenes[0], to: 4 }, ...sb.scenes.slice(1)] }
assert.ok(storyboardIssues(bad).some(x => x.includes('cena 2'))); ok('buraco ou sobreposição entre cenas é apontado')
const gold = { ...sb, scenes: sb.scenes.map((s, i) => i === 2 ? { ...s, visual: 'xícara com o logo da marca' } : s) }
assert.ok(storyboardIssues(gold).some(x => x.includes('regra de ouro'))); ok('logo pedido à IA é barrado (regra de ouro)')
const long = { ...sb, scenes: [{ ...sb.scenes[0], to: 30, mode: 'video', visual: 'pessoa tomando café' }] }
assert.ok(storyboardIssues(long).some(x => x.includes('acima de 10 s'))); assert.equal(storyboardCredits(long), 210); ok('vídeo de IA longo é apontado e o custo aparece (6 × 35)')
assert.equal(MOTION_TYPES.length, 18); assert.equal(new Set(MOTION_TYPES.map(m => m.key)).size, 18); for (const m of MOTION_TYPES) assert.ok(m.group in MOTION_GROUPS && m.name && m.desc, m.key)
ok('18 tipos de motion, sem repetição, cada um num grupo')
assert.equal(CORE_MOTIONS.length, 10); for (const k of CORE_MOTIONS) assert.ok(motionType(k)?.core, k)
assert.equal(MOTION_TYPES.filter(m => m.core).length, 10); ok('10 essenciais, todos tipos existentes (dono, 07/12)')
assert.ok(motionType('texto-contador').desc.includes('real')); ok('contador só com número real do cliente')
assert.deepEqual(validateItem({ kind: 'motion', name: 'Palavra a palavra — 2D flat', style_key: '2d-flat', data: { motion_type: 'texto-palavra' }, preview_url: 'https://cdn.higgsfield.ai/p.mp4' }).errors, {}); ok('motion válido: estilo + tipo + prévia https')
const mErr = validateItem({ kind: 'motion', name: 'X motion', data: { motion_type: 'nada' }, media_url: 'http://x' }).errors
assert.ok(mErr.style_key && mErr.motion_type && mErr.media_url); ok('motion sem estilo, com tipo desconhecido ou link http é recusado')
assert.ok(validateItem({ kind: 'element', name: 'Ícone xícara' }).errors.kind); ok('"elementos visuais" saíram (viraram motions)')
assert.ok(validateItem({ kind: 'style', name: 'X', style_key: 'neon' }).errors.style_key); ok('estilo fora do catálogo é recusado')
console.log(`\n${n} ok`)
