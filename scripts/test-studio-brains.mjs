import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-studio-brains.mjs — Arquitetura 2.0, os 3 cérebros de etapa (dono, 10/12 (12)).
import { planFilm, filmIssues, visualVerdict, VISUAL_QC, VISUAL_GRID, AUTO_FAIL, MOTION_QC_PT, preTakeIssues, montageIssues, GRADES, STUDIO_PT } from '../src/lib/studioBrains.ts'
import { MOTION_RULES } from './motion-check.mjs'
import { CAMERA } from '../src/lib/showcaseCamera.ts'
import { NEGATIVE, PRESERVE } from '../src/lib/showcasePrompt.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/studioBrains.ts', 'utf8'), readFileSync('supabase/functions/_shared/studioBrains.ts', 'utf8')); ok('cópia do servidor idêntica')
const P = 'The SAME floating stone vanity (two square taupe sinks, thick front edge, low backsplash, travertine-like veining)'
const f = planFilm({ seed: 7, product: P })
assert.deepEqual(filmIssues(f), [], filmIssues(f).join('; '))
assert.deepEqual(f.brief.beats.map(b => b.beat), ['abertura', 'desenvolvimento', 'valorizacao', 'fechamento']); assert.ok(f.brief.beats.every(b => b.shots.length))
ok('Diretor Criativo: arco em 4 batidas, todas com planos, e o filme passa em todas as checagens')
assert.equal(f.shots.filter(s => s.hero).length, 1); assert.equal(f.shots.find(s => s.hero).beat, 'valorizacao')
for (const r of ['constante', 'acelerando', 'pulsado']) { const x = planFilm({ seed: 3, product: P, look: { rhythm: r } }); assert.ok(x.shots.find(s => s.hero).seconds >= 1.8, r) }
assert.ok(!/ (baixo|medio|alto) contrast/.test(f.shots.map(s => s.still).join('')))
ok('exatamente 1 hero shot, na valorização, com tempo na tela (≥ 1,8 s) em qualquer ritmo; pedido todo em inglês')
for (const s of f.shots) {
  assert.ok(s.function && s.light.key.kelvin && s.composition && s.depth)
  assert.ok(s.still.startsWith('ROLE') && s.still.includes(PRESERVE) && s.still.includes('LIGHT DESIGN') && s.still.includes('COMPOSITION') && s.still.trim().endsWith(NEGATIVE))
  const L = s.take.split('\n'); assert.ok(L[1].startsWith('CAMERA') && L.at(-1) === NEGATIVE && s.take.includes(CAMERA[s.move].text))
}
ok('Diretor de Fotografia: todo plano com função, design de luz, composição e os 2 pedidos na receita')
assert.equal(f.post.grade, f.brief.look.grade); assert.ok(f.post.gradeRecipe.ffmpeg.startsWith('eq=')); assert.equal(f.post.sound.music, 'cliente (Instagram)'); assert.equal(f.post.durations.length, f.shots.length)
ok('Pós-Produção: uma receita de cor no filme todo, ritmo dos planos e efeitos sonoros (sem música)')
const hist = []
for (let s = 1; s <= 10; s++) { const x = planFilm({ seed: 100 + s, product: P, history: hist }); assert.deepEqual(filmIssues(x, hist), [], `${s}: ${filmIssues(x, hist)}`); hist.push({ approach: x.brief.approach, shots: x.shots, look: x.brief.look }) }
ok('10 filmes seguidos do mesmo produto passam nos 3 cérebros e na variedade')
const noHero = { ...f, shots: f.shots.map(s => ({ ...s, hero: false })) }; assert.ok(filmIssues(noHero).some(x => /hero/.test(x)))
const noLight = { ...f, shots: f.shots.map((s, i) => i === 2 ? { ...s, light: {} } : s) }; assert.ok(filmIssues(noLight).some(x => /design de luz/.test(x)))
const badCam = { ...f, shots: f.shots.map((s, i) => i === 1 ? { ...s, model: 'minimax/h3-highspeed/image-to-video' } : s) }; assert.ok(filmIssues(badCam).some(x => /só no kling/.test(x)))
ok('filme sem hero, plano sem luz ou câmera no modelo errado é reprovado antes de gastar')
const good = { composicao: 4, luz: 4, realismo: 4, fidelidade: 5, artefatos: 5, continuidade: 4, valor: 4 }
assert.ok(visualVerdict(good).ok); assert.ok(!visualVerdict({ ...good, fidelidade: 4 }).ok); assert.ok(!visualVerdict({ ...good, luz: 2 }).ok); assert.ok(!visualVerdict({ ...good, composicao: 3, valor: 3, realismo: 3 }).ok)
assert.equal(Object.keys(VISUAL_QC).length, 7); ok('Visual QC: média ≥ 4, nada < 3 e fidelidade 5 — separado do Motion QC')
assert.equal(Object.keys(GRADES).length, 4); assert.equal(STUDIO_PT.length, 3); ok('4 receitas de cor e o resumo dos 3 cérebros para o Fluxo')
// Melhorias do dono (10/12 (13))
const perfect = { composicao: 5, luz: 5, realismo: 5, fidelidade: 5, artefatos: 5, continuidade: 5, valor: 5 }
const v = visualVerdict(perfect, ['marca']); assert.ok(!v.ok && /marca ou logo/.test(v.reason))
assert.ok(Object.keys(VISUAL_GRID).length === 7 && Object.keys(AUTO_FAIL).length >= 9); ok('reprovação automática derruba o filme mesmo com nota 5 em tudo (ex.: logo do produto alterado)')
assert.ok(MOTION_QC_PT.join(' ').includes(String(MOTION_RULES.minTotal).replace('.', ',')) && MOTION_QC_PT.join(' ').includes(String(MOTION_RULES.maxJump).replace('.', ',')))
ok('Motion QC em palavras usa os mesmos números do script')
assert.ok(preTakeIssues({ id: '2', base: 'cima' }, { fidelityOk: true, angleSeen: 'tres_quartos', lightOk: true }).some(x => /saiu tres_quartos/.test(x)))
assert.ok(preTakeIssues({ id: '2', base: 'cima' }).some(x => /não conferida/.test(x)))
assert.deepEqual(preTakeIssues({ id: '2', base: 'cima' }, { fidelityOk: true, angleSeen: 'cima', lightOk: true }), [])
ok('Portão A: a foto "de cima" que saiu em 3/4 no filme 3 não libera a tomada; sem conferência também não')
const sh = [{ id: '1', move: 'luz_varrendo', seconds: 0.6, hero: false }, { id: '2', move: 'lateral', seconds: 0.6, hero: true }, { id: '3', move: 'aproximacao', seconds: 1.8, hero: false }]
const mi = montageIssues(sh, [{ shot: '1', take: 'M3', start: 0, takeSeconds: 5 }, { shot: '3', take: 'M3', start: 4, takeSeconds: 4.46 }])
for (const re of [/curto demais/, /hero shot com 0.6/, /usada 2 vezes/, /passa da tomada/]) assert.ok(mi.some(x => re.test(x)), re)
ok('montagem: luz varrendo em 0,6 s, hero curto, tomada repetida e trecho fora da tomada são barrados (os erros do filme 3)')
console.log(`\n${n} ok`)
