// Tour virtual — coleta estruturada (dono, 08/12: especificação "AI Virtual Property Tour Intake"). Funções PURAS, iguais
// na tela (src/lib) e no servidor (supabase/functions/_shared, cópia idêntica conferida em scripts/test-tour-intake.mjs).
// Princípios (docs/TOUR-INTAKE.md):
//  · ordem do tour ≠ ligação física: guardadas separadas; nunca se supõe que cômodos seguidos no vídeo se ligam;
//  · caminhada entre dois ambientes só com ligação informada pelo cliente (fato), visível e acessível; troca de andar só
//    por escada/elevador; o resto é CORTE editorial, declarado;
//  · nada é inventado: o roteiro separa fato (do cliente), inferido (pela regra), faltando e preferência criativa;
//  · erro que bloqueia nunca é "compensado" pela nota de prontidão.

export const ROOM_CATEGORIES = [
  'entrada', 'sala', 'jantar', 'cozinha', 'corredor', 'escada', 'quarto', 'suite', 'banheiro', 'lavabo', 'escritorio',
  'varanda', 'externa', 'piscina', 'garagem', 'servico', 'deposito', 'salao', 'recepcao', 'atendimento', 'fachada', 'vista', 'outro',
] as const
export type RoomCategory = typeof ROOM_CATEGORIES[number]
export const CATEGORY_LABEL: Record<RoomCategory, string> = {
  entrada: 'Entrada / hall', sala: 'Sala de estar', jantar: 'Sala de jantar', cozinha: 'Cozinha', corredor: 'Corredor', escada: 'Escada',
  quarto: 'Quarto', suite: 'Suíte', banheiro: 'Banheiro', lavabo: 'Lavabo', escritorio: 'Escritório', varanda: 'Varanda / terraço',
  externa: 'Área externa / jardim', piscina: 'Piscina / lazer', garagem: 'Garagem', servico: 'Área de serviço', deposito: 'Depósito',
  salao: 'Salão', recepcao: 'Recepção', atendimento: 'Sala de atendimento', fachada: 'Fachada', vista: 'Vista', outro: 'Outro',
}
const OUTDOOR: RoomCategory[] = ['varanda', 'externa', 'piscina', 'fachada', 'vista']
const KEYWORDS: [RoomCategory, RegExp][] = [
  ['suite', /su[ií]te|master/i], ['lavabo', /lavabo/i], ['banheiro', /banh|wc|toalete|bathroom/i], ['quarto', /quarto|dormit|bedroom/i],
  ['cozinha', /cozinha|kitchen|copa/i], ['jantar', /jantar|dining/i], ['sala', /\bsala\b|living|estar/i], ['corredor', /corredor|circula|hallway/i],
  ['escada', /escada|stair/i], ['entrada', /entrada|hall|foyer|lobby/i], ['escritorio', /escrit|office|home office/i],
  ['varanda', /varanda|sacada|terra[çc]o|balc/i], ['piscina', /piscina|pool|lazer|churrasq|gourmet/i], ['externa', /jardim|quintal|externa|garden|yard|p[áa]tio/i],
  ['garagem', /garag|vaga/i], ['servico', /servi[çc]o|lavander|laundry/i], ['deposito', /dep[óo]sito|storage|despensa/i],
  ['recepcao', /recep/i], ['salao', /sal[ãa]o/i], ['atendimento', /consult|atendimento|tratamento/i], ['fachada', /fachada|frente|exterior|facade/i], ['vista', /vista|view/i],
]

export const CONNECTION_KINDS = ['porta', 'aberta', 'corredor', 'escada', 'elevador', 'outro'] as const
export type ConnectionKind = typeof CONNECTION_KINDS[number]
export const CONNECTION_LABEL: Record<ConnectionKind, string> = { porta: 'Porta', aberta: 'Passagem aberta', corredor: 'Pelo corredor', escada: 'Escada', elevador: 'Elevador', outro: 'Outro' }
// 'panorama' (dono, 09/12): foto 360 de verdade (2:1) do ambiente — só para o tour interativo, nunca vira cena de vídeo.
export const PHOTO_ROLES = ['principal', 'extra', 'detalhe', 'entrada', 'ligacao', 'panorama'] as const
export type PhotoRole = typeof PHOTO_ROLES[number]

export const STYLES = ['realista', 'cinematografico', 'luxo', 'minimalista'] as const
export const PACINGS = ['calmo', 'normal', 'dinamico'] as const
// 09/12 (7): + lateral (tracking), detalhe (close-up arquitetônico) e ambiente (plano parado com movimento natural). Só acrescenta.
export const MOVES = ['auto', 'avancar', 'panoramica', 'parada', 'lateral', 'detalhe', 'ambiente'] as const
export type Style = typeof STYLES[number]
export type Pacing = typeof PACINGS[number]
export type Move = typeof MOVES[number]

export interface PhotoQuality { width?: number; height?: number; sharp?: number; light?: number; hash?: string }
export interface TPhoto { id: string; room_id: string | null; url: string; path: string; role: PhotoRole; position: number; approved: boolean; quality?: PhotoQuality | null }
export interface TRoom {
  id: string; name: string; category: RoomCategory; floor: number; order: number | null; included: boolean
  facts?: Record<string, string> | null    // fatos do cliente: paredes, piso, janelas, portas, o que não pode mudar…
  direction?: { move?: Move; highlight?: string; entry?: string } | null
}
export interface TConnection { id: string; a: string; b: string; kind: ConnectionKind; shown: boolean; accessible: boolean; source: 'cliente' | 'planta' | 'ia'; confirmed: boolean }
export interface TOverview {
  name?: string; space_kind?: string; area_m2?: number | null; bedrooms?: number | null; bathrooms?: number | null; suites?: number | null
  floors?: number | null; furnished?: 'sim' | 'parcial' | 'nao' | null; occupied?: boolean | null; outdoor?: boolean | null; features?: string
  ceiling?: string; flooring?: string; style?: string; finishes?: string; light?: string; orientation?: string
}
export interface TPrefs { style: Style; pacing: Pacing; move: Move; target_seconds: number | null; start_room: string | null; end_room: string | null; include_outdoor: boolean; transitions: 'ligadas' | 'cortes'; priority: 'planta' | 'estetica' }
export interface TourDraft { overview: TOverview; rooms: TRoom[]; connections: TConnection[]; photos: TPhoto[]; prefs: TPrefs }

export const DEFAULT_PREFS: TPrefs = { style: 'realista', pacing: 'normal', move: 'auto', target_seconds: null, start_room: null, end_room: null, include_outdoor: true, transitions: 'ligadas', priority: 'planta' }
export const LIMITS = { rooms: 40, photos: 120, name: 60, fact: 200, connections: 120 } as const
// Kling 3.0 Standard (motor do tour, `_shared/tourEngine.ts`): trecho a partir de foto real, com foto final opcional.
// Custo medido no extrato da Higgsfield (11/10): US$ 0,084 por segundo. Estimativa, nunca preço.
export const SECONDS = { room: { calmo: 6, normal: 5, dinamico: 5 }, walk: { calmo: 6, normal: 6, dinamico: 5 } } as const
export const COST_PER_SECOND_USD = 0.084
// Piso de qualidade da foto (medido no navegador, sem IA e sem custo).
export const QUALITY = { minSide: 720, minSharp: 12, minLight: 45, maxLight: 235, dupBits: 5, minPanoHeight: 1000 } as const

export function categoryFromName(name: string): RoomCategory {
  for (const [cat, re] of KEYWORDS) if (re.test(name)) return cat
  return 'outro'
}
export const isOutdoor = (c: RoomCategory) => OUTDOOR.includes(c)

const clean = (s: unknown, max: number) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

/** Primeiro rascunho a partir do cadastro do Espaço (fotos com "ambiente"): o cliente só confirma ou corrige. */
export function seedFromSpace(photos: { url: string; path: string; ambiente?: string }[], newId: () => string, overview: TOverview = {}): TourDraft {
  const rooms: TRoom[] = []
  const byName = new Map<string, TRoom>()
  const out: TPhoto[] = []
  for (const p of photos) {
    if (!p || typeof p.url !== 'string' || !p.url.startsWith('https://')) continue
    const label = clean(p.ambiente, LIMITS.name)
    let room: TRoom | null = null
    if (label) {
      room = byName.get(label.toLowerCase()) ?? null
      if (!room) {
        room = { id: newId(), name: label, category: categoryFromName(label), floor: 0, order: rooms.length + 1, included: true }
        rooms.push(room); byName.set(label.toLowerCase(), room)
      }
    }
    const first = room ? !out.some(o => o.room_id === room!.id) : false
    out.push({ id: newId(), room_id: room?.id ?? null, url: p.url, path: p.path, role: first ? 'principal' : 'extra', position: out.length, approved: true, quality: null })
  }
  return { overview, rooms, connections: [], photos: out, prefs: { ...DEFAULT_PREFS } }
}

// ── Fotos ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
export type PhotoFlag = 'baixa_resolucao' | 'borrada' | 'escura' | 'estourada' | 'duplicada' | 'vertical_em_externa'
export function hamming(a: string, b: string): number {
  if (!a || !b || a.length !== b.length) return 64
  let d = 0
  for (let i = 0; i < a.length; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1 } }
  return d
}
/** Problemas de cada foto (medidas tiradas no navegador). Foto sem medida não é acusada de nada. */
export function photoFlags(photos: TPhoto[]): Record<string, PhotoFlag[]> {
  const out: Record<string, PhotoFlag[]> = {}
  photos.forEach((p, i) => {
    const q = p.quality ?? {}
    const f: PhotoFlag[] = []
    if (q.width && q.height && Math.min(q.width, q.height) < (p.role === 'panorama' ? QUALITY.minPanoHeight : QUALITY.minSide)) f.push('baixa_resolucao')
    if (typeof q.sharp === 'number' && q.sharp < QUALITY.minSharp) f.push('borrada')
    if (typeof q.light === 'number' && q.light < QUALITY.minLight) f.push('escura')
    if (typeof q.light === 'number' && q.light > QUALITY.maxLight) f.push('estourada')
    if (q.hash && photos.slice(0, i).some(o => o.quality?.hash && hamming(o.quality.hash, q.hash!) <= QUALITY.dupBits)) f.push('duplicada')
    out[p.id] = f
  })
  return out
}
// Borrada é só aviso: a medida de nitidez no navegador ainda não foi calibrada com fotos reais (docs/TOUR-INTAKE.md).
export const BAD_FLAGS: PhotoFlag[] = ['baixa_resolucao', 'escura']
export function usable(p: TPhoto, flags: PhotoFlag[]): boolean {
  return p.approved && p.url.startsWith('https://') && !flags.some(f => BAD_FLAGS.includes(f))
}
/** Foto principal do ambiente: a marcada "principal" e utilizável; senão a primeira utilizável. */
export function mainPhoto(d: TourDraft, roomId: string, flags = photoFlags(d.photos)): TPhoto | null {
  const mine = d.photos.filter(p => p.room_id === roomId && p.role !== 'panorama').sort((x, y) => x.position - y.position)
  return mine.find(p => p.role === 'principal' && usable(p, flags[p.id] ?? [])) ?? mine.find(p => usable(p, flags[p.id] ?? [])) ?? null
}

// ── Ligações ──────────────────────────────────────────────────────────────────────────────────────────────────────────
export function connectionBetween(d: Pick<TourDraft, 'connections'>, a: string, b: string): TConnection | null {
  return d.connections.find(c => (c.a === a && c.b === b) || (c.a === b && c.b === a)) ?? null
}
/** Caminho físico mais curto (BFS) por ligações acessíveis — para sugerir o ambiente de passagem que falta. */
export function shortestPath(d: Pick<TourDraft, 'connections'>, from: string, to: string): string[] | null {
  const adj = new Map<string, string[]>()
  for (const c of d.connections) {
    if (!c.accessible) continue
    adj.set(c.a, [...(adj.get(c.a) ?? []), c.b]); adj.set(c.b, [...(adj.get(c.b) ?? []), c.a])
  }
  const prev = new Map<string, string | null>([[from, null]])
  const q = [from]
  while (q.length) {
    const cur = q.shift()!
    if (cur === to) break
    for (const n of adj.get(cur) ?? []) if (!prev.has(n)) { prev.set(n, cur); q.push(n) }
  }
  if (!prev.has(to)) return null
  const path: string[] = []
  for (let x: string | null = to; x; x = prev.get(x) ?? null) path.unshift(x)
  return path
}

/** Ambientes do tour, na ordem escolhida (fora os desmarcados e a área externa quando o cliente não quer). */
export function tourRooms(d: TourDraft): TRoom[] {
  return d.rooms
    .filter(r => r.included && r.order !== null && (d.prefs.include_outdoor || !isOutdoor(r.category)))
    .sort((x, y) => (x.order ?? 0) - (y.order ?? 0))
}

export type TransitionKind = 'caminhada' | 'corte'
export interface Transition { from: string; to: string; kind: TransitionKind; why: string; via?: string[] }
/** Como ir de um ambiente ao seguinte. Caminhada só com ligação física informada, visível e acessível. */
export function transitionFor(d: TourDraft, a: TRoom, b: TRoom): Transition {
  const c = connectionBetween(d, a.id, b.id)
  const floorChange = a.floor !== b.floor
  if (d.prefs.transitions === 'cortes') return { from: a.id, to: b.id, kind: 'corte', why: 'preferência: cortes entre ambientes' }
  if (c && c.accessible && c.shown && c.confirmed && (!floorChange || c.kind === 'escada' || c.kind === 'elevador')) return { from: a.id, to: b.id, kind: 'caminhada', why: `ligação: ${CONNECTION_LABEL[c.kind]}` }
  const via = shortestPath(d, a.id, b.id)
  const why = floorChange && c ? 'troca de andar sem escada ou elevador informado' : c && !c.shown ? 'ligação marcada para não aparecer' : c && !c.accessible ? 'ligação sem acesso' : c && !c.confirmed ? 'ligação sugerida, ainda não confirmada' : 'sem ligação física informada'
  return { from: a.id, to: b.id, kind: 'corte', why, ...(via && via.length > 2 ? { via: via.slice(1, -1) } : {}) }
}

// ── Validação antes de gastar ─────────────────────────────────────────────────────────────────────────────────────────
export type Severity = 'bloqueia' | 'aviso' | 'sugestao'
export type Step = 'visao' | 'ambientes' | 'ligacoes' | 'fotos' | 'sequencia' | 'preferencias'
export interface Issue { sev: Severity; step: Step; code: string; text: string; room?: string }
export interface Readiness { issues: Issue[]; blocking: number; score: number; ok: boolean }

export function validateDraft(d: TourDraft): Readiness {
  const is: Issue[] = []
  const add = (sev: Severity, step: Step, code: string, text: string, room?: string) => is.push({ sev, step, code, text, ...(room ? { room } : {}) })
  const flags = photoFlags(d.photos)
  const roomIds = new Set(d.rooms.map(r => r.id))
  const name = (id: string) => d.rooms.find(r => r.id === id)?.name ?? '?'

  if (!clean(d.overview.name, 80)) add('aviso', 'visao', 'sem_nome', 'Dê um nome ao espaço.')
  if (!d.rooms.length) add('bloqueia', 'ambientes', 'sem_ambientes', 'Cadastre pelo menos um ambiente.')
  if (d.rooms.length > LIMITS.rooms) add('bloqueia', 'ambientes', 'muitos_ambientes', `No máximo ${LIMITS.rooms} ambientes.`)
  const names = new Map<string, number>()
  for (const r of d.rooms) {
    if (!clean(r.name, LIMITS.name)) add('bloqueia', 'ambientes', 'ambiente_sem_nome', 'Há um ambiente sem nome.', r.id)
    const k = clean(r.name, LIMITS.name).toLowerCase(); names.set(k, (names.get(k) ?? 0) + 1)
  }
  for (const [k, n] of names) if (k && n > 1) add('aviso', 'ambientes', 'nome_repetido', `Dois ambientes com o nome "${k}". Diferencie (ex.: Quarto 1, Quarto 2) para não trocar as fotos.`)

  const tour = tourRooms(d)
  if (d.rooms.length && !tour.length) add('bloqueia', 'sequencia', 'tour_vazio', 'Escolha pelo menos um ambiente para aparecer no tour.')
  const orders = tour.map(r => r.order)
  if (new Set(orders).size !== orders.length) add('bloqueia', 'sequencia', 'ordem_repetida', 'Dois ambientes estão na mesma posição. Reorganize a sequência.')
  if (d.prefs.start_room && tour.length && tour[0].id !== d.prefs.start_room) add('aviso', 'sequencia', 'inicio_diferente', `O tour começa em "${tour[0].name}", mas você escolheu começar em "${name(d.prefs.start_room)}".`)
  if (d.prefs.end_room && tour.length && tour[tour.length - 1].id !== d.prefs.end_room) add('aviso', 'sequencia', 'fim_diferente', `O tour termina em "${tour[tour.length - 1].name}", mas você escolheu terminar em "${name(d.prefs.end_room)}".`)

  for (const r of tour) {
    const mine = d.photos.filter(p => p.room_id === r.id && p.role !== 'panorama')
    if (!mine.length) add('bloqueia', 'fotos', 'ambiente_sem_foto', `"${r.name}" está no tour, mas não tem foto.`, r.id)
    else if (!mainPhoto(d, r.id, flags)) add('bloqueia', 'fotos', 'sem_foto_boa', `As fotos de "${r.name}" estão escuras ou pequenas demais. Envie outra.`, r.id)
    else if (mine.length === 1) add('sugestao', 'fotos', 'uma_foto', `"${r.name}" tem só uma foto. Uma segunda, de outro ângulo, ajuda a manter o ambiente fiel.`, r.id)
  }
  for (const p of d.photos) {
    const f = flags[p.id] ?? []
    if (!p.url.startsWith('https://') || !p.path) add('bloqueia', 'fotos', 'foto_quebrada', 'Uma foto não terminou de enviar. Envie de novo.')
    if (p.room_id && !roomIds.has(p.room_id)) add('bloqueia', 'fotos', 'foto_sem_ambiente_valido', 'Uma foto aponta para um ambiente que não existe mais.')
    if (f.includes('duplicada')) add('aviso', 'fotos', 'duplicada', 'Há fotos repetidas. Apague a cópia para não repetir cena.', p.room_id ?? undefined)
    if (f.includes('borrada')) add('aviso', 'fotos', 'borrada', 'Uma foto parece tremida ou fora de foco. Se tiver outra mais nítida, prefira.', p.room_id ?? undefined)
    if (f.includes('estourada')) add('aviso', 'fotos', 'estourada', 'Uma foto está clara demais (janela estourada). Se tiver outra, prefira.', p.room_id ?? undefined)
  }
  const loose = d.photos.filter(p => !p.room_id).length
  if (loose) add('aviso', 'fotos', 'fotos_soltas', `${loose} foto${loose > 1 ? 's' : ''} sem ambiente. Diga de que ambiente ${loose > 1 ? 'são' : 'é'} ou apague.`)

  for (const c of d.connections) {
    if (!roomIds.has(c.a) || !roomIds.has(c.b) || c.a === c.b) add('bloqueia', 'ligacoes', 'ligacao_invalida', 'Há uma ligação com ambiente que não existe.')
    else if (!c.confirmed) add('aviso', 'ligacoes', 'ligacao_sugerida', `Confirme se "${name(c.a)}" e "${name(c.b)}" se ligam de verdade.`)
    else {
      const ra = d.rooms.find(r => r.id === c.a)!, rb = d.rooms.find(r => r.id === c.b)!
      if (ra.floor !== rb.floor && c.kind !== 'escada' && c.kind !== 'elevador') add('aviso', 'ligacoes', 'andar_sem_escada', `"${ra.name}" e "${rb.name}" estão em andares diferentes. A ligação deveria ser escada ou elevador.`)
    }
  }
  if (tour.length > 1 && !d.connections.length && d.prefs.transitions === 'ligadas') add('aviso', 'ligacoes', 'sem_ligacoes', 'Nenhuma ligação entre ambientes foi informada. O tour sai só com cortes, sem caminhar de um ambiente ao outro.')
  for (let i = 1; i < tour.length; i++) {
    const t = transitionFor(d, tour[i - 1], tour[i])
    if (t.kind === 'corte' && d.prefs.transitions === 'ligadas' && t.via?.length) {
      add('sugestao', 'sequencia', 'passagem_sugerida', `De "${tour[i - 1].name}" para "${tour[i].name}" não há passagem direta. Incluir "${t.via.map(name).join(' → ')}" no meio deixa o caminho real.`)
    }
  }
  const secs = estimateSeconds(d)
  if (d.prefs.target_seconds && secs > d.prefs.target_seconds * 1.25) add('aviso', 'preferencias', 'longo', `Com estes ambientes o tour fica com cerca de ${secs} s, mais que os ${d.prefs.target_seconds} s desejados. Tire ambientes ou aumente a duração.`)

  const blocking = is.filter(i => i.sev === 'bloqueia').length
  const warn = is.filter(i => i.sev === 'aviso').length
  const sug = is.filter(i => i.sev === 'sugestao').length
  const score = blocking ? Math.min(49, Math.max(0, 49 - blocking * 10)) : Math.max(50, 100 - warn * 8 - sug * 2)
  return { issues: is, blocking, score, ok: blocking === 0 }
}

// ── Roteiro cena a cena ───────────────────────────────────────────────────────────────────────────────────────────────
export interface Scene {
  order: number; kind: 'ambiente' | 'caminhada'; room: string; to_room?: string
  start_photo: string; end_photo: string | null; seconds: number; move: Exclude<Move, 'auto'>
  prompt: string; negative: string; preserve: string[]
  facts: Record<string, string>; inferred: string[]; missing: string[]
  transition_after: TransitionKind | null
  part?: number
}
// Prompt em 7 partes (dono, 09/12 (7)): preservação · plano · câmera · movimento · luz · tratamento · restrições (+ final
// estável). A CÂMERA fica separada do ESTILO: trocar o movimento não muda a direção visual, e vice-versa. Nunca forçar uma
// lente: a perspectiva tem de ser a da foto de referência (lente forçada distorce o ambiente).
const TREATMENT: Record<Style, string> = {
  realista: 'Natural, true-to-life colors and realistic exposure. No HDR look, no artificial glow.',
  cinematografico: 'High-end architectural film: refined contrast, subtle cinematic depth, gentle highlight roll-off. No excessive HDR or artificial glow.',
  luxo: 'Premium property commercial: rich natural materials, soft contrast, elegant unhurried pacing. No artificial glow.',
  minimalista: 'Clean and calm: neutral grading, balanced composition, generous negative space.',
}
export const MOVE_SPEC: Record<Exclude<Move, 'auto'>, { shot: string; movement: string }> = {
  avancar: { shot: 'Wide establishing shot of the room.', movement: 'Slow, controlled forward dolly with subtle natural parallax. No sudden acceleration, rotation or shake.' },
  panoramica: { shot: 'Wide shot from a fixed position.', movement: 'Slow, steady horizontal pan from the same position, revealing the room. No camera translation.' },
  parada: { shot: 'Medium shot, stable composition.', movement: 'Almost static camera with a very subtle push-in.' },
  lateral: { shot: 'Medium-wide shot.', movement: 'Slow lateral tracking movement parallel to the main wall, with gentle parallax between foreground and background.' },
  detalhe: { shot: 'Architectural detail close-up of a real element visible in the reference (finish, material, fixture).', movement: 'Very slow slide across the detail. Do not invent details that are not in the photo.' },
  ambiente: { shot: 'Static wide composition.', movement: 'Locked-off camera; only natural environmental movement already plausible in the scene (light shifting, leaves, water, curtains). Nothing else moves.' },
}
const CAMERA = 'Eye-level camera at about 1.5 m. Keep the same perspective and field of view as the reference photo; do not change the lens.'
// HDR (dono, 10/12 (4)): janela com sol e reflexo no vidro visíveis, sem estourar o céu nem escurecer o interior.
export const HDR = 'HDR look: balanced exposure with detail in both highlights and shadows; windows, sunlight and the view stay visible without blowing out; reflections on glass stay readable; the interior never goes dark.'
const lighting = (luz?: string) => `Preserve the real light direction and color temperature of the reference${luz ? ` (${luz})` : ''}; daylight from the actual windows, soft natural highlights and realistic shadows. No added light sources. ${HDR}`
const ENDING = 'End on a stable, well-composed frame that can cut or blend naturally into the next scene.'
export const PROMPT_PARTS = ['PRESERVATION:', 'SHOT:', 'CAMERA:', 'MOVEMENT:', 'LIGHTING:', 'VISUAL TREATMENT:', 'ENDING:'] as const
function scenePrompt(o: { preserve: string; shot: string; movement: string; luz?: string; style: Style; ending?: string }): string {
  return [`PRESERVATION: ${o.preserve}`, `SHOT: ${o.shot}`, `CAMERA: ${CAMERA}`, `MOVEMENT: ${o.movement}`, `LIGHTING: ${lighting(o.luz)}`, `VISUAL TREATMENT: ${TREATMENT[o.style]}`, `ENDING: ${o.ending ?? ENDING}`].join('\n')
}
export const NEGATIVE = 'Do not add, remove or move doors, windows, walls, furniture or objects. Do not change flooring, wall colors, materials, room proportions or the view outside the windows. No people, no text, no logos, no new rooms. Keep the exact architecture of the reference photos.'
const FACT_KEYS = ['paredes', 'piso', 'teto', 'janelas', 'portas', 'fixos', 'manter', 'luz'] as const

function roomFacts(r: TRoom): { facts: Record<string, string>; missing: string[] } {
  const facts: Record<string, string> = {}
  const missing: string[] = []
  for (const k of FACT_KEYS) { const v = clean(r.facts?.[k], LIMITS.fact); if (v) facts[k] = v; else missing.push(k) }
  return { facts, missing }
}

export function buildScenes(d: TourDraft): Scene[] {
  const flags = photoFlags(d.photos)
  const tour = tourRooms(d)
  const style = d.prefs.style
  const scenes: Scene[] = []
  let autoCount = 0
  tour.forEach((r, i) => {
    const main = mainPhoto(d, r.id, flags)
    if (!main) return
    const { facts, missing } = roomFacts(r)
    const inferred: string[] = []
    let move: Exclude<Move, 'auto'>
    const want = r.direction?.move && r.direction.move !== 'auto' ? r.direction.move : d.prefs.move
    if (want !== 'auto') move = want
    else {
      // Ritmo (09/12 (7)): nem toda cena avança — os ambientes sociais alternam avançar e lateral; vista e piscina ficam
      // paradas com o movimento natural; externas giram; passagens e molhados ficam quase parados.
      if (['banheiro', 'lavabo', 'corredor', 'escada', 'deposito'].includes(r.category)) move = 'parada'
      else if (r.category === 'vista' || r.category === 'piscina') move = 'ambiente'
      else if (isOutdoor(r.category)) move = 'panoramica'
      else move = (autoCount++ % 2 === 0) ? 'avancar' : 'lateral'
      inferred.push(`movimento escolhido pela regra para ${CATEGORY_LABEL[r.category].toLowerCase()}`)
    }
    const preserve = [...Object.entries(facts).map(([k, v]) => `${k}: ${v}`), ...(r.direction?.highlight ? [`destaque: ${clean(r.direction.highlight, LIMITS.fact)}`] : [])]
    const next = tour[i + 1]
    const tr = next ? transitionFor(d, r, next) : null
    scenes.push({
      order: scenes.length + 1, kind: 'ambiente', room: r.id, start_photo: main.id, end_photo: null, seconds: SECONDS.room[d.prefs.pacing], move,
      prompt: scenePrompt({
        preserve: `Use the reference photo of the ${CATEGORY_LABEL[r.category].toLowerCase()} ("${r.name}") as the exact architectural and visual source. Keep the exact architecture, furniture, materials, windows, doors, floor, wall proportions and exterior view.${preserve.length ? ' Keep exactly: ' + preserve.join('; ') + '.' : ''}`,
        shot: MOVE_SPEC[move].shot, movement: MOVE_SPEC[move].movement, luz: facts.luz, style,
      }),
      negative: NEGATIVE, preserve, facts, inferred, missing, transition_after: tr?.kind ?? null,
    })
    if (next && tr?.kind === 'caminhada') {
      const exit = d.photos.filter(p => p.room_id === r.id && (p.role === 'ligacao' || p.role === 'entrada') && usable(p, flags[p.id] ?? []))[0] ?? main
      const nextMain = mainPhoto(d, next.id, flags)
      if (nextMain) scenes.push({
        order: scenes.length + 1, kind: 'caminhada', room: r.id, to_room: next.id, start_photo: exit.id, end_photo: nextMain.id, seconds: SECONDS.walk[d.prefs.pacing], move: 'avancar',
        prompt: scenePrompt({
          preserve: `The first reference frame is "${r.name}", the second is "${next.name}". Keep the exact architecture of both; the path goes only through the real ${CONNECTION_LABEL[connectionBetween(d, r.id, next.id)!.kind].toLowerCase()}.`,
          shot: 'Continuous first-person walkthrough shot.', movement: `Smooth continuous walk from "${r.name}" through the real ${CONNECTION_LABEL[connectionBetween(d, r.id, next.id)!.kind].toLowerCase()} into "${next.name}" at walking pace, steady and level.`,
          style, ending: 'End exactly on the second reference frame.',
        }),
        negative: NEGATIVE, preserve: [], facts: {}, inferred: [], missing: [], transition_after: null,
      })
    }
  })
  return scenes
}

// ── Partes (dono, 08/12 (3)): um roteiro só para o espaço inteiro; passou de 1 minuto, o sistema divide sozinho em
// partes de até ~50 s (regra de 20/11: social, íntima e lazer). Corta de preferência onde muda a área; a caminhada que
// cruzaria de uma parte para a outra não é gerada (vira corte, e não se paga por ela).
export const SPLIT_OVER_SECONDS = 60
export const PART_MAX_SECONDS = 50
const PART_MIN_TO_BREAK = 25
export type Area = 'social' | 'intima' | 'lazer' | 'servico' | 'fora'
export const AREA_OF: Record<RoomCategory, Area> = {
  entrada: 'social', sala: 'social', jantar: 'social', cozinha: 'social', escritorio: 'social', salao: 'social', recepcao: 'social', atendimento: 'social',
  corredor: 'intima', escada: 'intima', quarto: 'intima', suite: 'intima', banheiro: 'intima', lavabo: 'social',
  varanda: 'lazer', externa: 'lazer', piscina: 'lazer', garagem: 'servico', servico: 'servico', deposito: 'servico', fachada: 'fora', vista: 'fora', outro: 'social',
}
export const AREA_LABEL: Record<Area, string> = { social: 'área social', intima: 'área íntima', lazer: 'área externa e lazer', servico: 'área de serviço', fora: 'fachada e vista' }
export interface TourPart { index: number; label: string; seconds: number; scenes: Scene[] }

export function planParts(d: TourDraft): { parts: TourPart[]; scenes: Scene[] } {
  const raw = buildScenes(d)
  const total = raw.reduce((s, x) => s + x.seconds, 0)
  const areaOf = (id: string) => AREA_OF[d.rooms.find(r => r.id === id)?.category ?? 'outro']
  // unidade = cena do ambiente + a caminhada que sai dele (se houver)
  const units: Scene[][] = []
  for (const s of raw) { if (s.kind === 'ambiente') units.push([s]); else units[units.length - 1]?.push(s) }
  const groups: Scene[][][] = [[]]
  let sec = 0, area: Area | null = null
  for (const u of units) {
    const a = areaOf(u[0].room)
    const us = u.reduce((x, s) => x + s.seconds, 0)
    const cur = groups[groups.length - 1]
    const brk = total > SPLIT_OVER_SECONDS && cur.length > 0 && (sec + us > PART_MAX_SECONDS || (a !== area && sec >= PART_MIN_TO_BREAK))
    if (brk) { groups.push([u]); sec = us } else { cur.push(u); sec += us }
    area = a
  }
  // última parte muito curta (< 12 s) junta com a anterior
  if (groups.length > 1) {
    const last = groups[groups.length - 1].flat().reduce((x, s) => x + s.seconds, 0)
    if (last < 12) { const tail = groups.pop()!; groups[groups.length - 1].push(...tail) }
  }
  const parts: TourPart[] = []
  const scenes: Scene[] = []
  groups.forEach((g, gi) => {
    const list = g.flatMap((u, ui) => {
      const lastUnit = ui === g.length - 1
      // a caminhada do último ambiente da parte iria para a parte seguinte: não gera, vira corte
      if (lastUnit && u.length > 1 && gi < groups.length - 1) return [{ ...u[0], transition_after: 'corte' as TransitionKind }]
      return u
    })
    const count = new Map<Area, number>()
    for (const s of list) if (s.kind === 'ambiente') { const a = areaOf(s.room); count.set(a, (count.get(a) ?? 0) + s.seconds) }
    const main = [...count.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'social'
    const withPart = list.map(s => ({ ...s, part: gi + 1 }))
    parts.push({ index: gi + 1, label: groups.length > 1 ? `Parte ${gi + 1} — ${AREA_LABEL[main]}` : 'Tour completo', seconds: withPart.reduce((x, s) => x + s.seconds, 0), scenes: withPart })
    scenes.push(...withPart)
  })
  scenes.forEach((s, i) => { s.order = i + 1 })
  return { parts, scenes }
}

export function estimateSeconds(d: TourDraft): number {
  return planParts(d).scenes.reduce((s, x) => s + x.seconds, 0)
}
export function estimateCostUsd(d: TourDraft): number {
  return Math.round(estimateSeconds(d) * COST_PER_SECOND_USD * 100) / 100
}

/** Sanitiza o que veio da tela antes de gravar (ids, tamanhos, enums). Não confia em nada. */
export function sanitizeDraft(raw: unknown): TourDraft {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const id = (v: unknown) => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v.toLowerCase() : null
  const num = (v: unknown, lo: number, hi: number) => { const n = Number(v); return v === null || v === '' || v === undefined || !Number.isFinite(n) ? null : Math.min(hi, Math.max(lo, Math.round(n * 100) / 100)) }
  const pick = <T extends string>(v: unknown, list: readonly T[], dflt: T): T => (list as readonly string[]).includes(v as string) ? v as T : dflt
  const ov = (o.overview && typeof o.overview === 'object' ? o.overview : {}) as Record<string, unknown>
  const overview: TOverview = {
    name: clean(ov.name, 80), space_kind: clean(ov.space_kind, 30), area_m2: num(ov.area_m2, 0, 100000), bedrooms: num(ov.bedrooms, 0, 50), bathrooms: num(ov.bathrooms, 0, 50),
    suites: num(ov.suites, 0, 50), floors: num(ov.floors, 0, 200), furnished: (['sim', 'parcial', 'nao'] as const).find(x => x === ov.furnished) ?? null,
    occupied: typeof ov.occupied === 'boolean' ? ov.occupied : null, outdoor: typeof ov.outdoor === 'boolean' ? ov.outdoor : null,
    features: clean(ov.features, 300), ceiling: clean(ov.ceiling, 80), flooring: clean(ov.flooring, 80), style: clean(ov.style, 80), finishes: clean(ov.finishes, 200), light: clean(ov.light, 120), orientation: clean(ov.orientation, 40),
  }
  const rooms: TRoom[] = (Array.isArray(o.rooms) ? o.rooms : []).slice(0, LIMITS.rooms).flatMap((r: Record<string, unknown>) => {
    const rid = id(r?.id); if (!rid) return []
    const facts: Record<string, string> = {}
    const f = (r.facts && typeof r.facts === 'object' ? r.facts : {}) as Record<string, unknown>
    for (const k of FACT_KEYS) { const v = clean(f[k], LIMITS.fact); if (v) facts[k] = v }
    const dir = (r.direction && typeof r.direction === 'object' ? r.direction : {}) as Record<string, unknown>
    return [{ id: rid, name: clean(r.name, LIMITS.name), category: pick(r.category, ROOM_CATEGORIES, 'outro'), floor: num(r.floor, -5, 200) ?? 0,
      order: r.order === null ? null : num(r.order, 1, 999), included: r.included !== false, facts,
      direction: { move: pick(dir.move, MOVES, 'auto'), highlight: clean(dir.highlight, LIMITS.fact), entry: clean(dir.entry, LIMITS.fact) } }]
  })
  const ids = new Set(rooms.map(r => r.id))
  const seen = new Set<string>()
  const connections: TConnection[] = (Array.isArray(o.connections) ? o.connections : []).slice(0, LIMITS.connections).flatMap((c: Record<string, unknown>) => {
    const cid = id(c?.id), a = id(c?.a), b = id(c?.b)
    if (!cid || !a || !b || a === b || !ids.has(a) || !ids.has(b)) return []
    const k = [a, b].sort().join('|'); if (seen.has(k)) return []; seen.add(k)
    return [{ id: cid, a, b, kind: pick(c.kind, CONNECTION_KINDS, 'porta'), shown: c.shown !== false, accessible: c.accessible !== false, source: pick(c.source, ['cliente', 'planta', 'ia'] as const, 'cliente'), confirmed: c.source === 'cliente' || c.source === undefined ? true : c.confirmed === true }]
  })
  const photos: TPhoto[] = (Array.isArray(o.photos) ? o.photos : []).slice(0, LIMITS.photos).flatMap((p: Record<string, unknown>, i: number) => {
    const pid = id(p?.id); if (!pid || typeof p.url !== 'string' || !p.url.startsWith('https://') || typeof p.path !== 'string') return []
    const q = (p.quality && typeof p.quality === 'object' ? p.quality : null) as Record<string, unknown> | null
    const rid = id(p.room_id)
    return [{ id: pid, room_id: rid && ids.has(rid) ? rid : null, url: p.url.slice(0, 600), path: p.path.slice(0, 300), role: pick(p.role, PHOTO_ROLES, 'extra'), position: num(p.position, 0, 9999) ?? i, approved: p.approved !== false,
      quality: q ? { width: num(q.width, 0, 20000) ?? undefined, height: num(q.height, 0, 20000) ?? undefined, sharp: num(q.sharp, 0, 10000) ?? undefined, light: num(q.light, 0, 255) ?? undefined, hash: typeof q.hash === 'string' && /^[0-9a-f]{16}$/.test(q.hash) ? q.hash : undefined } : null }]
  })
  const pr = (o.prefs && typeof o.prefs === 'object' ? o.prefs : {}) as Record<string, unknown>
  const roomOrNull = (v: unknown) => { const x = id(v); return x && ids.has(x) ? x : null }
  const prefs: TPrefs = {
    style: pick(pr.style, STYLES, 'realista'), pacing: pick(pr.pacing, PACINGS, 'normal'), move: pick(pr.move, MOVES, 'auto'),
    target_seconds: num(pr.target_seconds, 10, 300), start_room: roomOrNull(pr.start_room), end_room: roomOrNull(pr.end_room),
    include_outdoor: pr.include_outdoor !== false, transitions: pick(pr.transitions, ['ligadas', 'cortes'] as const, 'ligadas'), priority: pick(pr.priority, ['planta', 'estetica'] as const, 'planta'),
  }
  return { overview, rooms, connections, photos, prefs }
}

// ── Tour interativo (dono, 09/12: "Interativo + 360 opcional") ────────────────────────────────────────────────────────
// Navega pelas fotos REAIS: cada ambiente em tela cheia; setas só para ambientes com ligação física informada (a mesma
// regra da caminhada do vídeo). Quem enviou foto 360 (2:1) num ambiente ganha o giro completo nele. Nada é inventado.
export const PANO_RATIO = { min: 1.9, max: 2.1 } as const
export const PANO_MAX_WIDTH = 8192
/** É foto 360 equiretangular? Proporção 2:1 (com folga) e largura mínima para não ficar borrada ao girar. */
export function isPanorama(width: number, height: number): boolean {
  if (!width || !height) return false
  const r = width / height
  return r >= PANO_RATIO.min && r <= PANO_RATIO.max && width >= 2000
}
export interface IRoom { id: string; name: string; floor: number; photo: string; panorama: string | null; links: { to: string; kind: ConnectionKind }[] }
export interface ITour { name: string; start: string; rooms: IRoom[] }

/** Monta o tour interativo publicável. null se algum ambiente do tour não tem foto boa (a mesma trava do vídeo). */
export function interactiveTour(d: TourDraft): ITour | null {
  const flags = photoFlags(d.photos)
  const list = tourRooms(d)
  if (!list.length) return null
  const ids = new Set(list.map(r => r.id))
  const rooms: IRoom[] = []
  for (const r of list) {
    const main = mainPhoto(d, r.id, flags)
    if (!main) return null
    const pano = d.photos.find(p => p.room_id === r.id && p.role === 'panorama' && p.approved && p.url.startsWith('https://') && !(flags[p.id] ?? []).includes('baixa_resolucao'))
    const links = d.connections
      .filter(c => c.shown && c.accessible && c.confirmed && (c.a === r.id || c.b === r.id))
      .map(c => ({ to: c.a === r.id ? c.b : c.a, kind: c.kind }))
      .filter(l => ids.has(l.to))
    rooms.push({ id: r.id, name: clean(r.name, LIMITS.name), floor: r.floor, photo: main.url, panorama: pano?.url ?? null, links })
  }
  return { name: clean(d.overview.name, 80), start: rooms[0].id, rooms }
}
