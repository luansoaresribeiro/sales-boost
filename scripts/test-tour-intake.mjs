import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
// Roda: node --experimental-strip-types scripts/test-tour-intake.mjs — tour virtual, coleta estruturada (dono, 08/12).
import * as T from '../src/lib/tourIntake.ts'
let n = 0; const ok = (m) => { n++; console.log('ok -', m) }
assert.equal(readFileSync('src/lib/tourIntake.ts', 'utf8'), readFileSync('supabase/functions/_shared/tourIntake.ts', 'utf8')); ok('cópia do servidor idêntica')

let seq = 0; const uid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`
const U = (i) => `https://x.supabase.co/storage/v1/object/public/post-images/renders/c1/catalog-${i}.jpg`
const good = { width: 1080, height: 1350, sharp: 40, light: 120 }
const hash = (h) => ({ ...good, hash: h })

// ── semente a partir do Espaço ──
const d = T.seedFromSpace([
  { url: U(1), path: 'p1', ambiente: 'Entrada' }, { url: U(2), path: 'p2', ambiente: 'Sala' }, { url: U(3), path: 'p3', ambiente: 'sala' },
  { url: U(4), path: 'p4', ambiente: 'Cozinha' }, { url: U(5), path: 'p5', ambiente: 'Quarto 1' }, { url: U(6), path: 'p6' }, { url: 'http://x/7.jpg', path: 'p7', ambiente: 'X' },
], uid, { name: 'Apto Centro' })
assert.deepEqual(d.rooms.map(r => [r.name, r.category, r.order]), [['Entrada', 'entrada', 1], ['Sala', 'sala', 2], ['Cozinha', 'cozinha', 3], ['Quarto 1', 'quarto', 4]]); ok('ambientes saem do cadastro (nome igual sem diferenciar maiúscula), com categoria e ordem')
assert.equal(d.photos.length, 6); assert.equal(d.photos.filter(p => !p.room_id).length, 1); ok('foto sem ambiente fica solta; foto sem https é descartada')
assert.deepEqual(d.photos.filter(p => p.role === 'principal').length, 4); ok('primeira foto de cada ambiente vira a principal')
d.photos.forEach((p, i) => { p.quality = hash(i.toString(16).padStart(16, 'a')) })
const [ent, sala, coz, qto] = d.rooms

// ── ordem ≠ ligação ──
let r = T.validateDraft(d)
assert.ok(r.ok, JSON.stringify(r.issues.filter(i => i.sev === 'bloqueia'))); assert.ok(r.issues.some(i => i.code === 'sem_ligacoes')); assert.ok(r.issues.some(i => i.code === 'fotos_soltas')); ok('sem ligações: pode gerar, mas avisa que sai só com cortes; avisa foto solta')
let sc = T.buildScenes(d)
assert.deepEqual(sc.map(s => s.kind), ['ambiente', 'ambiente', 'ambiente', 'ambiente']); assert.ok(sc.slice(0, 3).every(s => s.transition_after === 'corte')); ok('ambientes seguidos NUNCA viram caminhada sem ligação informada')

d.connections.push({ id: uid(), a: ent.id, b: sala.id, kind: 'aberta', shown: true, accessible: true, source: 'cliente', confirmed: true })
d.connections.push({ id: uid(), a: sala.id, b: coz.id, kind: 'porta', shown: true, accessible: true, source: 'cliente', confirmed: true })
sc = T.buildScenes(d)
assert.deepEqual(sc.map(s => s.kind), ['ambiente', 'caminhada', 'ambiente', 'caminhada', 'ambiente', 'ambiente']); ok('caminhada só onde há ligação informada')
const walk = sc[1]; assert.equal(walk.end_photo, T.mainPhoto(d, sala.id).id); assert.match(walk.prompt, /passagem aberta/); ok('caminhada termina na foto principal do próximo ambiente')
assert.ok(sc.every(s => s.negative.includes('Do not add'))); ok('toda cena leva as restrições de não inventar')

// ── ordem diferente da planta: a cozinha depois do quarto ──
coz.order = 5
sc = T.buildScenes(d)
assert.deepEqual(sc.map(s => s.kind + ':' + (s.room === coz.id ? 'coz' : '')), ['ambiente:', 'caminhada:', 'ambiente:', 'ambiente:', 'ambiente:coz']); ok('ordem do vídeo muda sem inventar ligação (quarto → cozinha é corte)')
d.connections.push({ id: uid(), a: sala.id, b: qto.id, kind: 'corredor', shown: true, accessible: true, source: 'cliente', confirmed: true })
coz.order = 3

// ── troca de andar só por escada ──
qto.floor = 1
d.connections.push({ id: uid(), a: coz.id, b: qto.id, kind: 'porta', shown: true, accessible: true, source: 'cliente', confirmed: true })
sc = T.buildScenes(d)
assert.equal(sc.find(s => s.room === coz.id && s.kind === 'ambiente').transition_after, 'corte'); assert.ok(T.validateDraft(d).issues.some(i => i.code === 'andar_sem_escada')); ok('andares diferentes ligados por "porta": vira corte e avisa')
d.connections.find(c => c.a === coz.id && c.b === qto.id).kind = 'escada'
assert.equal(T.buildScenes(d).find(s => s.room === coz.id && s.kind === 'ambiente').transition_after, 'caminhada'); ok('com escada informada, caminha entre andares')
qto.floor = 0; d.connections.pop()

// ── sugestão de passagem (corredor) ──
const corr = { id: uid(), name: 'Corredor', category: 'corredor', floor: 0, order: null, included: false }
d.rooms.push(corr); d.connections.splice(2, 1)
d.connections.push({ id: uid(), a: coz.id, b: corr.id, kind: 'aberta', shown: true, accessible: true, source: 'cliente', confirmed: true })
d.connections.push({ id: uid(), a: corr.id, b: qto.id, kind: 'porta', shown: true, accessible: true, source: 'cliente', confirmed: true })
r = T.validateDraft(d)
assert.ok(r.issues.some(i => i.code === 'passagem_sugerida' && i.text.includes('Corredor'))); ok('sem passagem direta, sugere o ambiente do meio pelo caminho real')

// ── fotos ruins, duplicadas, faltando ──
const bad = T.seedFromSpace([{ url: U(9), path: 'p9', ambiente: 'Banheiro' }], uid)
bad.photos[0].quality = { width: 600, height: 800, sharp: 4, light: 20 }
r = T.validateDraft(bad)
assert.ok(r.issues.some(i => i.code === 'sem_foto_boa' && i.sev === 'bloqueia')); assert.equal(r.ok, false); assert.ok(r.score < 50); ok('foto escura e pequena bloqueia; nota nunca passa de 49 com bloqueio')
assert.deepEqual(T.photoFlags(bad.photos)[bad.photos[0].id].sort(), ['baixa_resolucao', 'borrada', 'escura']); ok('acusa resolução, nitidez e luz')
const dup = T.seedFromSpace([{ url: U(10), path: 'a', ambiente: 'Sala' }, { url: U(11), path: 'b', ambiente: 'Sala' }], uid)
dup.photos[0].quality = hash('ffff0000ffff0000'); dup.photos[1].quality = hash('ffff0000ffff0001')
assert.ok(T.photoFlags(dup.photos)[dup.photos[1].id].includes('duplicada')); ok('foto quase igual é duplicada')
const noPhoto = T.seedFromSpace([], uid); noPhoto.rooms.push({ id: uid(), name: 'Varanda', category: 'varanda', floor: 0, order: 1, included: true })
assert.ok(T.validateDraft(noPhoto).issues.some(i => i.code === 'ambiente_sem_foto')); ok('ambiente do tour sem foto bloqueia')
assert.ok(T.validateDraft(T.seedFromSpace([], uid)).issues.some(i => i.code === 'sem_ambientes')); ok('sem ambiente bloqueia')
assert.equal(T.photoFlags([{ id: 'x', room_id: null, url: U(1), path: 'x', role: 'extra', position: 0, approved: true }]).x.length, 0); ok('foto sem medida não é acusada')

// ── estúdio, externo, ordem repetida, ligação sugerida ──
const studio = T.seedFromSpace([{ url: U(20), path: 's', ambiente: 'Studio' }], uid); studio.photos[0].quality = good
assert.ok(T.validateDraft(studio).ok); assert.equal(T.buildScenes(studio).length, 1); ok('estúdio de um ambiente só gera 1 cena, sem caminhada')
const out = T.seedFromSpace([{ url: U(21), path: 'v', ambiente: 'Varanda' }, { url: U(22), path: 'q', ambiente: 'Quarto' }], uid); out.photos.forEach(p => { p.quality = good })
out.prefs.include_outdoor = false
assert.deepEqual(T.tourRooms(out).map(x => x.name), ['Quarto']); ok('sem área externa quando o cliente não quer')
out.prefs.include_outdoor = true; out.rooms[1].order = 1
assert.ok(T.validateDraft(out).issues.some(i => i.code === 'ordem_repetida' && i.sev === 'bloqueia')); ok('duas posições iguais bloqueiam')
out.rooms[1].order = 2
out.connections.push({ id: uid(), a: out.rooms[0].id, b: out.rooms[1].id, kind: 'porta', shown: true, accessible: true, source: 'ia', confirmed: false })
assert.equal(T.buildScenes(out)[0].transition_after, 'corte'); assert.ok(T.validateDraft(out).issues.some(i => i.code === 'ligacao_sugerida')); ok('ligação sugerida (IA/planta) só vale depois de confirmada')
out.prefs.transitions = 'cortes'; out.connections[0].confirmed = true
assert.equal(T.buildScenes(out)[0].transition_after, 'corte'); ok('cliente que prefere cortes: sem caminhada')

// ── roteiro separa fato, inferido e faltando ──
sala.facts = { piso: 'madeira clara', janelas: 'duas janelas à esquerda' }; sala.direction = { move: 'auto', highlight: 'pé-direito duplo' }
const s1 = T.buildScenes(d).find(s => s.room === sala.id && s.kind === 'ambiente')
assert.deepEqual(s1.facts, { piso: 'madeira clara', janelas: 'duas janelas à esquerda' }); assert.ok(s1.missing.includes('paredes')); assert.ok(s1.inferred.length === 1); assert.match(s1.prompt, /madeira clara/); assert.match(s1.prompt, /pé-direito duplo/); ok('fatos do cliente no prompt; o que falta fica listado; o inferido é declarado')
d.prefs.target_seconds = 10
assert.ok(T.validateDraft(d).issues.some(i => i.code === 'longo')); ok('avisa quando passa da duração desejada')
assert.ok(T.estimateCostUsd(d) > 0); ok('estimativa de custo')

// ── sanitização (não confia na tela) ──
const s = T.sanitizeDraft({ rooms: [{ id: 'nope', name: 'x' }, { id: ent.id, name: ' A '.repeat(50), category: 'castelo', order: '2', floor: 'x' }], connections: [{ id: uid(), a: ent.id, b: ent.id }, { id: uid(), a: ent.id, b: uid() }], photos: [{ id: uid(), url: 'javascript:1', path: 'x' }, { id: uid(), url: U(1), path: 'p', room_id: uid(), quality: { hash: 'zz' } }], prefs: { style: 'hack', target_seconds: 9999 } })
assert.equal(s.rooms.length, 1); assert.equal(s.rooms[0].category, 'outro'); assert.ok(s.rooms[0].name.length <= T.LIMITS.name); ok('id inválido, categoria inválida e nome longo tratados')
assert.equal(s.connections.length, 0); assert.equal(s.photos.length, 1); assert.equal(s.photos[0].room_id, null); assert.equal(s.photos[0].quality.hash, undefined); ok('ligação consigo mesma, com ambiente inexistente e foto sem https caem fora')
assert.equal(s.prefs.style, 'realista'); assert.equal(s.prefs.target_seconds, 300); ok('preferências com valores fora da lista voltam ao padrão')
console.log(`\n${n} ok`)
const blur = T.seedFromSpace([{ url: U(30), path: 'b', ambiente: 'Sala' }], uid); blur.photos[0].quality = { ...good, sharp: 2 }
const rb = T.validateDraft(blur); assert.ok(rb.ok); assert.ok(rb.issues.some(i => i.code === 'borrada' && i.sev === 'aviso')); console.log('ok - foto tremida é aviso, não bloqueio (medida ainda não calibrada)')

// ── Partes (dono, 08/12 (3)) ──
{
  const names = [['Entrada', 'entrada'], ['Sala', 'sala'], ['Jantar', 'jantar'], ['Cozinha', 'cozinha'], ['Lavabo', 'lavabo'], ['Corredor', 'corredor'], ['Quarto 1', 'quarto'], ['Banheiro 1', 'banheiro'], ['Quarto 2', 'quarto'], ['Suíte', 'suite'], ['Varanda', 'varanda'], ['Piscina', 'piscina']]
  const big = T.seedFromSpace(names.map(([n], i) => ({ url: U(100 + i), path: 'b' + i, ambiente: n })), uid)
  big.rooms.forEach((r, i) => { r.category = names[i][1] }); big.photos.forEach(p => { p.quality = good })
  for (let i = 1; i < big.rooms.length; i++) big.connections.push({ id: uid(), a: big.rooms[i - 1].id, b: big.rooms[i].id, kind: 'porta', shown: true, accessible: true, source: 'cliente', confirmed: true })
  const raw = T.buildScenes(big).reduce((s, x) => s + x.seconds, 0)
  const { parts, scenes } = T.planParts(big)
  assert.ok(raw > T.SPLIT_OVER_SECONDS); assert.ok(parts.length >= 2); ok(`imóvel grande (${raw} s) vira ${parts.length} partes`)
  assert.ok(parts.every(p => p.seconds <= T.PART_MAX_SECONDS + 12), JSON.stringify(parts.map(p => p.seconds))); ok('cada parte fica perto de 50 s no máximo')
  assert.deepEqual([...new Set(big.rooms.map(r => r.id))].sort(), [...new Set(scenes.filter(s => s.kind === 'ambiente').map(s => s.room))].sort()); ok('juntas, as partes cobrem todos os ambientes do tour')
  for (const p of parts) { const last = p.scenes[p.scenes.length - 1]; if (p.index < parts.length) { assert.equal(last.kind, 'ambiente'); assert.equal(last.transition_after, 'corte') } }
  ok('a caminhada que cruzaria de uma parte para outra não é gerada (vira corte)')
  assert.ok(scenes.every((s, i) => s.order === i + 1 && s.part >= 1)); ok('cenas renumeradas e marcadas com a parte')
  assert.match(parts[0].label, /Parte 1 — área social/); assert.ok(parts.some(p => /área íntima/.test(p.label))); ok('partes nomeadas pela área (social, íntima, lazer)')
  assert.ok(T.estimateSeconds(big) < raw); ok('a estimativa desconta as caminhadas que não serão geradas')
  const small = T.planParts(d)
  assert.equal(small.parts.length, 1); assert.equal(small.parts[0].label, 'Tour completo'); ok('até 1 minuto: um vídeo só')
}

// ── Tour interativo + 360 opcional (dono, 09/12) ──
{
  assert.equal(T.isPanorama(5760, 2880), true); assert.equal(T.isPanorama(4000, 3000), false); assert.equal(T.isPanorama(1600, 800), false); ok('foto 360 só com proporção 2:1 e largura boa')
  const t = T.seedFromSpace([{ url: U(40), path: 'a', ambiente: 'Sala' }, { url: U(41), path: 'b', ambiente: 'Cozinha' }, { url: U(42), path: 'c', ambiente: 'Quarto' }], uid)
  t.photos.forEach(p => { p.quality = good })
  const [sa, co, qu] = t.rooms
  t.photos.push({ id: uid(), room_id: sa.id, url: U(43), path: 'p', role: 'panorama', position: 999000, approved: true, quality: { width: 5760, height: 2880, light: 120, sharp: 30 } })
  t.connections.push({ id: uid(), a: sa.id, b: co.id, kind: 'porta', shown: true, accessible: true, source: 'cliente', confirmed: true })
  t.connections.push({ id: uid(), a: co.id, b: qu.id, kind: 'porta', shown: true, accessible: true, source: 'ia', confirmed: false })
  const it = T.interactiveTour(t)
  assert.equal(it.start, sa.id); assert.equal(it.rooms.length, 3); ok('tour interativo com todos os ambientes, começando pelo 1º')
  assert.equal(it.rooms[0].panorama, U(43)); assert.equal(it.rooms[0].photo, U(40)); assert.equal(it.rooms[1].panorama, null); ok('ambiente com foto 360 gira; os outros usam a foto normal')
  assert.deepEqual(it.rooms[0].links.map(l => l.to), [co.id]); assert.deepEqual(it.rooms[1].links.map(l => l.to), [sa.id]); assert.deepEqual(it.rooms[2].links, []); ok('setas só para ligação real confirmada (a sugerida pela IA não vira seta)')
  assert.ok(T.buildScenes(t).every(s => ![U(43)].includes(t.photos.find(p => p.id === s.start_photo)?.url))); assert.equal(T.mainPhoto(t, sa.id).url, U(40)); ok('foto 360 nunca vira cena do vídeo')
  const solo = T.seedFromSpace([{ url: U(44), path: 'd', ambiente: 'Varanda' }], uid); solo.photos[0].quality = good
  solo.photos[0].role = 'panorama'
  assert.equal(T.interactiveTour(solo), null); assert.ok(T.validateDraft(solo).issues.some(i => i.code === 'ambiente_sem_foto')); ok('só com foto 360 não publica: precisa também de uma foto normal')
  const pano = T.sanitizeDraft({ rooms: [{ id: sa.id, name: 'Sala' }], photos: [{ id: uid(), url: U(45), path: 'x', role: 'panorama', room_id: sa.id }] })
  assert.equal(pano.photos[0].role, 'panorama'); ok('tipo 360 passa pela gravação')
}

// ── Prompt em 7 partes + ritmo (dono, 09/12 (7)) ──
{
  const all = T.buildScenes(d)
  for (const s of all) for (const part of T.PROMPT_PARTS) assert.ok(s.prompt.includes(part), `${s.order}: falta ${part}`)
  ok('todo prompt tem as 7 partes (preservação, plano, câmera, movimento, luz, tratamento, final)')
  assert.ok(all.every(s => !/\b(14|16|18|20|24|28)\s?mm\b/i.test(s.prompt) && /same perspective/.test(s.prompt))); ok('nenhuma lente forçada: perspectiva igual à da foto')
  assert.ok(all.every(s => s.prompt.length + s.negative.length < 2400)); ok('prompt + restrições cabem no limite do Higgsfield')
  const many = T.seedFromSpace(['Sala', 'Jantar', 'Escritório', 'Quarto'].map((a, i) => ({ url: U(60 + i), path: 'r' + i, ambiente: a })), uid)
  many.photos.forEach((p, i) => { p.quality = hash('f' + i) })
  const moves = T.buildScenes(many).filter(s => s.kind === 'ambiente').map(s => s.move)
  assert.ok(new Set(moves).size >= 2 && moves.some(m => m === 'lateral')); ok('no automático o ritmo alterna (avançar e lateral), não avança em toda cena')
  const legacy = T.sanitizeDraft({ rooms: [{ id: uid(), name: 'Sala', direction: { move: 'panoramica' } }], prefs: { move: 'parada' } })
  assert.equal(legacy.rooms[0].direction.move, 'panoramica'); assert.equal(legacy.prefs.move, 'parada'); ok('rascunho antigo continua válido')
  const det = T.sanitizeDraft({ rooms: [{ id: uid(), name: 'Sala', direction: { move: 'detalhe' } }] })
  assert.equal(det.rooms[0].direction.move, 'detalhe'); ok('planos novos (lateral, detalhe, ambiente) passam pela gravação')
}
