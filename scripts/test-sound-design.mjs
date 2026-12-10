import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-sound-design.mjs — efeitos sonoros (dono, 10/12 (14)).
import { sfxTimeline, soundIssues, ffmpegMix, SFX_CATALOG, MOVE_SFX, MIX, SOUND_PT } from '../src/lib/soundDesign.ts'
import { approvedMoves } from '../src/lib/showcaseCamera.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/soundDesign.ts', 'utf8'), readFileSync('supabase/functions/_shared/soundDesign.ts', 'utf8')); ok('cópia do servidor idêntica')
for (const k of Object.keys(SFX_CATALOG)) assert.ok(SFX_CATALOG[k].ids.length && SFX_CATALOG[k].ids.every(id => /^epidemic_sound:[0-9a-f-]{36}$/.test(id)), k)
ok('catálogo: todo tipo de efeito tem IDs válidos da Epidemic Sound')
for (const m of approvedMoves()) if (m !== 'parado') assert.ok(MOVE_SFX[m], m)
ok('todo movimento de câmera aprovado (menos o quadro parado) tem o seu efeito')
// Filme 1 da bancada (Revelação): 7 planos
const f1 = [['1', 'aproximacao', 2.4], ['2', 'lateral', 1.8], ['3', 'descendo', 1.8], ['4', 'rente', 1.8], ['5', 'luz_varrendo', 1.8], ['6', 'parado', 1.8], ['7', 'afastamento', 3]].map(([id, move, seconds]) => ({ id, move, seconds }))
const sd = sfxTimeline(f1, { seed: 1, heroId: '5', setting: 'banheiro_dia' })
assert.deepEqual(soundIssues(sd, f1), [], soundIssues(sd, f1).join('; '))
assert.equal(sd.music, 'cliente (Instagram)'); assert.equal(sd.events.filter(e => e.shot && e.kind !== 'realce' && e.kind !== 'hit').length, 6)
assert.equal(sd.events.filter(e => e.kind === 'sting').length, 1); assert.ok(sd.events.every(e => e.db <= MIX.maxDb))
ok('filme 1: um efeito por movimento, sincronizado, realce no hero, sting no logo, ambiente por baixo e sem música')
const t2 = sfxTimeline(f1, { seed: 2, heroId: '5' })
assert.notDeepEqual(sd.events.map(e => [e.id, e.pitch]), t2.events.map(e => [e.id, e.pitch])); ok('dois filmes do mesmo produto soam diferentes (variação por filme)')
const pulsed = [['1', 'aproximacao', 2.4], ['2', 'lateral', 0.6], ['3', 'descendo', 2.4], ['4', 'rente', 0.6]].map(([id, move, seconds]) => ({ id, move, seconds }))
const sp = sfxTimeline(pulsed, { seed: 3, cutHits: true }); assert.equal(sp.events.filter(e => e.kind === 'hit').length, 2); ok('ritmo pulsado: impacto leve nos cortes rápidos')
const broken = { ...sd, events: sd.events.filter(e => !(e.shot === '3' && e.kind === 'swell_grave')).map(e => e.kind === 'sting' ? { ...e, db: -6 } : e) }
const bi = soundIssues(broken, f1); assert.ok(bi.some(x => /plano 3: movimento sem efeito/.test(x)) && bi.some(x => /acima de/.test(x)))
const late = { ...sd, events: sd.events.map(e => e.shot === '2' && e.kind === 'ar_lateral' ? { ...e, start: e.start + 1 } : e) }; assert.ok(soundIssues(late, f1).some(x => /sincronia/.test(x)))
ok('efeito faltando, fora de sincronia ou alto demais é reprovado')
const mix = ffmpegMix(sd); assert.ok(mix.includes('amix=inputs=' + sd.events.length) && mix.includes('adelay=') && mix.endsWith('[aout]')); ok('filtro de mixagem do estúdio gerado a partir da linha do tempo')
assert.ok(SOUND_PT[0].includes('Instagram')); ok('resumo em português para o Fluxo')
console.log(`\n${n} ok`)
