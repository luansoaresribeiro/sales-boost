import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-visual-directions.mjs — direções visuais (dono, 09/12 (7)).
import { canDecideRef, DIRECTIONS, pickDirection, REF_TYPES } from '../src/lib/visualDirections.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/visualDirections.ts', 'utf8'), readFileSync('supabase/functions/_shared/visualDirections.ts', 'utf8')); ok('cópia idêntica em _shared')
assert.equal(DIRECTIONS.length, 8); assert.equal(new Set(DIRECTIONS.map(d => d.key)).size, 8); ok('8 direções, sem repetir')
for (const d of DIRECTIONS) for (const k of ['camera', 'light', 'color', 'composition', 'pacing', 'motion', 'sound']) assert.ok(d[k].length > 8, `${d.key}.${k}`)
ok('cada direção tem câmera, luz, cor, composição, ritmo, motion e som')
assert.ok(DIRECTIONS.every(d => !/narra/i.test(d.sound))); ok('nenhuma direção usa narração')
for (const f of ['apresentacao', 'showcase', 'tour']) assert.ok(DIRECTIONS.filter(d => d.families.includes(f)).length >= 3, f); ok('toda família tem pelo menos 3 direções')
const sql = readFileSync('supabase/migrations/20261210150000_direcoes_referencias.sql', 'utf8')
for (const d of DIRECTIONS) assert.ok(sql.includes(`'${d.key}'`), d.key); for (const t of REF_TYPES) assert.ok(sql.includes(`'${t}'`), t); ok('banco aceita as mesmas direções e tipos de referência')
assert.equal(pickDirection({ family: 'tour' }).key, 'architectural-film'); assert.equal(pickDirection({ family: 'tour', style: 'luxo' }).key, 'luxury-editorial'); ok('tour: Architectural Film; luxo → Luxury Editorial')
assert.equal(pickDirection({ family: 'showcase', segment: 'Loja de bicicletas' }).key, 'industrial-premium'); assert.equal(pickDirection({ family: 'showcase', segment: 'Marmoraria', video_type: 'showcase_lifestyle' }).key, 'lifestyle'); assert.equal(pickDirection({ family: 'showcase', segment: 'Mármores' }).key, 'luxury-editorial'); ok('Showcase: bicicleta → Industrial; Lifestyle → Lifestyle; mármore → Luxury')
assert.equal(pickDirection({ family: 'apresentacao', tone: 'divertido' }).key, 'bold-advertising'); assert.equal(pickDirection({ family: 'apresentacao', tone: 'profissional' }).key, 'modern-minimal'); ok('apresentação segue o tom')
for (const f of ['apresentacao', 'showcase', 'tour']) for (const tone of ['profissional', 'proximo', 'inspirador', 'divertido']) { const p = pickDirection({ family: f, tone }); assert.ok(DIRECTIONS.find(d => d.key === p.key).families.includes(f) && p.why) }
ok('a sugestão sempre serve à família e tem justificativa')
assert.ok(canDecideRef('proposto', 'aprovado') && canDecideRef('aprovado', 'proposto') && !canDecideRef('descartado', 'aprovado')); ok('referência: o dono aprova, descarta ou desfaz')
console.log(`\n${n} ok`)
