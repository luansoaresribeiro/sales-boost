// Diretor de variedade do Product Showcase (dono, 10/12 (7)): "vídeos que não parecem ser AI e vídeos que são variados
// sobre o mesmo produto com approaches diferentes. Então a gente não pode fazer vídeos iguais."
// Escolhe a abordagem e a lista de planos de cada filme, diferente dos filmes anteriores do mesmo produto/conta, e sempre
// dentro do critério de direção e edição (showcaseEdit.ts). PURO; cópia idêntica em supabase/functions/_shared/.
import { type Shot, type ShotScale, type ShotAngle, type ShotMove, shotListIssues, beats, SHOT_RULES } from './showcaseEdit.ts'

export interface CatalogShot { key: string; scale: ShotScale; angle: ShotAngle; move: ShotMove; pt: string; tested?: boolean }

/** Catálogo de planos (escala × ângulo × movimento). `tested`: já funcionou no Kling 3.0 Pro no teste da bancada. */
export const CATALOG: CatalogShot[] = [
  { key: 'g-frente-aprox', scale: 'geral', angle: 'frente', move: 'aproximacao', pt: 'entrada no espaço, chegando no produto', tested: true },
  { key: 'g-frente-afast', scale: 'geral', angle: 'frente', move: 'afastamento', pt: 'afasta e mostra o produto no espaço', tested: true },
  { key: 'g-frente-parado', scale: 'geral', angle: 'frente', move: 'parado', pt: 'quadro fixo, a luz muda no espaço' },
  { key: 'g-34-afast', scale: 'geral', angle: 'tres_quartos', move: 'afastamento', pt: 'afasta em 3/4, produto e espaço' },
  { key: 'g-34-orbita', scale: 'geral', angle: 'tres_quartos', move: 'orbita', pt: 'órbita curta em volta do produto' },
  { key: 'g-cima-descendo', scale: 'geral', angle: 'cima', move: 'descendo', pt: 'câmera desce do alto sobre o conjunto' },
  { key: 'g-perfil-lateral', scale: 'geral', angle: 'perfil', move: 'lateral', pt: 'desliza de lado mostrando a silhueta' },
  { key: 'g-baixo-aprox', scale: 'geral', angle: 'baixo', move: 'aproximacao', pt: 'de baixo, o produto ganha imponência' },
  { key: 'm-34-lateral', scale: 'medio', angle: 'tres_quartos', move: 'lateral', pt: 'desliza em 3/4 mostrando a espessura', tested: true },
  { key: 'm-cima-descendo', scale: 'medio', angle: 'cima', move: 'descendo', pt: 'desce sobre as peças principais', tested: true },
  { key: 'm-frente-aprox', scale: 'medio', angle: 'frente', move: 'aproximacao', pt: 'aproxima de frente, devagar' },
  { key: 'm-frente-luz', scale: 'medio', angle: 'frente', move: 'luz_varrendo', pt: 'faixa de luz atravessa o produto' },
  { key: 'm-perfil-orbita', scale: 'medio', angle: 'perfil', move: 'orbita', pt: 'contorna o perfil do produto' },
  { key: 'm-baixo-rente', scale: 'medio', angle: 'baixo', move: 'rente', pt: 'rente à superfície, a borda cresce no quadro' },
  { key: 'm-34-parado', scale: 'medio', angle: 'tres_quartos', move: 'parado', pt: 'quadro fixo em 3/4, sombras se movem' },
  { key: 'c-baixo-rente', scale: 'close', angle: 'baixo', move: 'rente', pt: 'rente à borda, deslizando', tested: true },
  { key: 'c-perfil-lateral', scale: 'close', angle: 'perfil', move: 'lateral', pt: 'perfil da borda passando' },
  { key: 'c-34-foco', scale: 'close', angle: 'tres_quartos', move: 'foco', pt: 'foco passa de um detalhe a outro' },
  { key: 'c-cima-descendo', scale: 'close', angle: 'cima', move: 'descendo', pt: 'desce sobre um detalhe' },
  { key: 'c-frente-luz', scale: 'close', angle: 'frente', move: 'luz_varrendo', pt: 'luz varre o acabamento' },
  { key: 'c-frente-aprox', scale: 'close', angle: 'frente', move: 'aproximacao', pt: 'aproxima de um detalhe de frente' },
  { key: 'c-34-orbita', scale: 'close', angle: 'tres_quartos', move: 'orbita', pt: 'pequena órbita num detalhe' },
  { key: 'x-frente-luz', scale: 'macro', angle: 'frente', move: 'luz_varrendo', pt: 'luz varrendo a textura do material', tested: true },
  { key: 'x-34-foco', scale: 'macro', angle: 'tres_quartos', move: 'foco', pt: 'macro com o foco correndo', tested: true },
  { key: 'x-baixo-rente', scale: 'macro', angle: 'baixo', move: 'rente', pt: 'macro rente à textura' },
  { key: 'x-cima-parado', scale: 'macro', angle: 'cima', move: 'parado', pt: 'macro fixo de cima, a luz respira' },
  { key: 'x-perfil-lateral', scale: 'macro', angle: 'perfil', move: 'lateral', pt: 'macro deslizando pela aresta' },
  { key: 'x-frente-aprox', scale: 'macro', angle: 'frente', move: 'aproximacao', pt: 'macro entrando na textura' },
]

export type ApproachKey = 'revelacao' | 'material' | 'ritual' | 'arquitetura' | 'luz_do_dia' | 'ambiente'
export interface Approach {
  key: ApproachKey; pt: string; idea: string
  /** Planos possíveis para abrir e fechar o filme (chaves do catálogo). */
  open: string[]; close: string[]
  /** Escalas e movimentos que esta abordagem prefere no meio do filme. */
  likes: { scales: ShotScale[]; moves: ShotMove[] }
  /** Ordem do meio: do geral ao macro, do macro ao geral, ou alternando. */
  order: 'abrindo' | 'fechando' | 'alternando'
}

export const APPROACHES: Approach[] = [
  { key: 'revelacao', pt: 'Revelação', idea: 'começa num detalhe que intriga e só no fim mostra o produto inteiro',
    open: ['x-frente-luz', 'x-34-foco', 'x-frente-aprox', 'x-perfil-lateral'], close: ['g-frente-afast', 'g-34-afast'],
    likes: { scales: ['macro', 'close'], moves: ['foco', 'luz_varrendo', 'lateral'] }, order: 'abrindo' },
  { key: 'material', pt: 'Material', idea: 'a matéria-prima é a estrela: textura, veio, acabamento e espessura',
    open: ['x-baixo-rente', 'x-frente-luz', 'c-frente-luz'], close: ['g-34-orbita', 'g-34-afast', 'm-perfil-orbita'],
    likes: { scales: ['macro', 'close'], moves: ['rente', 'luz_varrendo', 'parado'] }, order: 'alternando' },
  { key: 'ritual', pt: 'Ritual de uso', idea: 'o produto no momento de uso, com objetos reais em cena (sem pessoa gerada)',
    open: ['m-frente-aprox', 'c-frente-aprox', 'm-cima-descendo'], close: ['g-frente-afast', 'g-34-afast', 'g-frente-parado'],
    likes: { scales: ['medio', 'close'], moves: ['aproximacao', 'descendo', 'foco'] }, order: 'alternando' },
  { key: 'arquitetura', pt: 'Arquitetura', idea: 'linhas, proporção e geometria: ângulos de cima, de baixo e de perfil',
    open: ['g-cima-descendo', 'g-baixo-aprox', 'g-perfil-lateral'], close: ['g-34-orbita', 'g-perfil-lateral', 'g-frente-afast'],
    likes: { scales: ['geral', 'medio'], moves: ['descendo', 'lateral', 'rente'] }, order: 'fechando' },
  { key: 'luz_do_dia', pt: 'Luz do dia', idea: 'a luz passa pelo produto como o sol de um dia inteiro; quadros mais calmos',
    open: ['g-frente-parado', 'm-frente-luz', 'm-34-parado'], close: ['g-34-afast', 'g-frente-parado', 'g-frente-afast'],
    likes: { scales: ['medio', 'macro'], moves: ['luz_varrendo', 'parado', 'foco'] }, order: 'fechando' },
  { key: 'ambiente', pt: 'Ambiente', idea: 'o produto como parte do espaço: entra no ambiente e termina no desejo',
    open: ['g-frente-aprox', 'g-34-orbita', 'g-baixo-aprox'], close: ['g-34-afast', 'g-frente-afast'],
    likes: { scales: ['geral', 'medio', 'close'], moves: ['aproximacao', 'orbita', 'lateral'] }, order: 'fechando' },
]

export const VARIETY_RULES = {
  shots: 8,
  maxSharedShare: 0.4,   // no máximo 40% dos planos iguais a qualquer filme anterior do mesmo produto/conta
  openingMemory: 3,      // a abertura não repete a dos 3 últimos filmes
  approachMemory: 1,     // a abordagem não repete a do último filme
} as const

export interface PlannedFilm { approach: ApproachKey; shots: Shot[] }

const key = (s: Pick<Shot, 'scale' | 'angle' | 'move'>) => `${s.scale}/${s.angle}/${s.move}`
const SCALE_RANK: Record<ShotScale, number> = { geral: 0, medio: 1, close: 2, macro: 3 }

/** Parte dos planos de `a` que também está em `b` (0 = nada igual, 1 = idêntico). */
export function similarity(a: PlannedFilm, b: PlannedFilm): number {
  const kb = new Set(b.shots.map(key))
  const shared = a.shots.filter(s => kb.has(key(s))).length
  return shared / Math.max(a.shots.length, b.shots.length, 1)
}

/** O que torna `film` parecido demais com o histórico (lista vazia = variado o suficiente). */
export function varietyIssues(film: PlannedFilm, history: PlannedFilm[]): string[] {
  const out: string[] = []
  const last = history.slice(-VARIETY_RULES.approachMemory)
  if (last.some(h => h.approach === film.approach)) out.push(`mesma abordagem do último filme (${film.approach})`)
  const open = film.shots[0] && key(film.shots[0])
  if (history.slice(-VARIETY_RULES.openingMemory).some(h => h.shots[0] && key(h.shots[0]) === open)) out.push(`mesma abertura de um filme recente (${open})`)
  history.forEach((h, i) => {
    const sim = similarity(film, h)
    if (sim > VARIETY_RULES.maxSharedShare) out.push(`${Math.round(sim * 100)}% dos planos iguais ao filme ${i + 1}`)
  })
  return out
}

/** Sorteio repetível (mesma semente = mesmo filme). */
function rng(seed: number) {
  let t = seed >>> 0
  return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296 }
}
const pick = <T,>(arr: T[], r: () => number) => arr[Math.floor(r() * arr.length)]

function chooseApproach(history: PlannedFilm[], r: () => number, wanted?: ApproachKey): Approach {
  if (wanted) return APPROACHES.find(a => a.key === wanted)!
  const banned = new Set(history.slice(-VARIETY_RULES.approachMemory).map(h => h.approach))
  const uses = (k: ApproachKey) => history.filter(h => h.approach === k).length
  const free = APPROACHES.filter(a => !banned.has(a.key))
  const min = Math.min(...free.map(a => uses(a.key)))
  return pick(free.filter(a => uses(a.key) === min), r)
}

function draft(ap: Approach, history: PlannedFilm[], r: () => number): PlannedFilm {
  const recentOpen = new Set(history.slice(-VARIETY_RULES.openingMemory).map(h => h.shots[0] && key(h.shots[0])))
  const byKey = (k: string) => CATALOG.find(c => c.key === k)!
  const opens = ap.open.map(byKey).filter(c => !recentOpen.has(key(c)))
  const open = pick(opens.length ? opens : ap.open.map(byKey), r)
  const close = pick(ap.close.map(byKey).filter(c => c.key !== open.key), r)
  // Peso: o que a abordagem gosta pesa mais; planos usados em filmes anteriores pesam menos.
  const used = new Map<string, number>()
  history.forEach(h => h.shots.forEach(s => used.set(key(s), (used.get(key(s)) ?? 0) + 1)))
  const pool = CATALOG.filter(c => c.key !== open.key && c.key !== close.key)
  const weight = (c: CatalogShot) => (ap.likes.scales.includes(c.scale) ? 3 : 1) * (ap.likes.moves.includes(c.move) ? 3 : 1) / (1 + 2 * (used.get(key(c)) ?? 0))
  const middle: CatalogShot[] = []
  while (middle.length < VARIETY_RULES.shots - 2) {
    const cand = pool.filter(c => !middle.includes(c))
    const total = cand.reduce((s, c) => s + weight(c), 0)
    let x = r() * total
    middle.push(cand.find(c => (x -= weight(c)) <= 0) ?? cand[cand.length - 1])
  }
  const asc = (a: CatalogShot, b: CatalogShot) => SCALE_RANK[a.scale] - SCALE_RANK[b.scale]
  if (ap.order === 'abrindo') middle.sort((a, b) => asc(b, a))       // do macro para o geral
  else if (ap.order === 'fechando') middle.sort(asc)                 // do geral para o macro
  else { middle.sort(asc); const m = [...middle]; middle.length = 0; while (m.length) { middle.push(m.shift()!); if (m.length) middle.push(m.pop()!) } }
  const seq = [open, ...middle, close]
  const shots: Shot[] = seq.map((c, i) => ({
    id: String(i + 1), scale: c.scale, angle: c.angle, move: c.move,
    seconds: i === 0 ? beats(4) : i === seq.length - 1 ? beats(5) : beats(3),
    transition: i === 0 ? 'escurecer' : 'corte',
  }))
  return { approach: ap.key, shots }
}

/** Planeja um filme novo: dentro do critério de edição e diferente do histórico do mesmo produto/conta. */
export function planShots(opts: { seed: number; history?: PlannedFilm[]; approach?: ApproachKey }): PlannedFilm & { tries: number } {
  const history = opts.history ?? []
  const r = rng(opts.seed)
  for (let tries = 1; tries <= 400; tries++) {
    const film = draft(chooseApproach(history, r, opts.approach), history, r)
    if (!shotListIssues(film.shots).length && !varietyIssues(film, history).length) return { ...film, tries }
  }
  throw new Error('não achei um filme variado o suficiente: amplie o catálogo de planos')
}

/** Descrição em português do plano de um filme (para o agente e o Fluxo). */
export const describeShot = (s: Shot) => CATALOG.find(c => key(c) === key(s))?.pt ?? key(s)

/** "Não parece IA": checklist da checagem (adendo ao Cérebro 01 e à diretiva universal, dono 10/12 (7)). */
export const NOT_AI_PT = [
  'Câmera com física de verdade: peso, inércia e trilho; nenhum movimento que uma câmera real não faria.',
  'Nada se deforma: produto, reflexo e sombra estáveis do primeiro ao último quadro.',
  'Lente real: profundidade de campo, foco suave e perspectiva coerente.',
  'Luz com motivo (janela, sol, luminária) e sombras que batem com ela.',
  'Pequenas imperfeições reais e granulação leve; nada de brilho plástico ou nitidez artificial.',
  'O produto vem sempre da foto real do cliente; a IA não inventa peça, textura ou marca.',
]

/** Resumo da variedade (card do Cérebro 01 no Fluxo). */
export const VARIETY_RULES_PT = [
  `Cada filme escolhe uma abordagem: ${APPROACHES.map(a => a.pt).join(', ')}. Nunca a mesma do filme anterior do mesmo produto.`,
  `Abertura diferente dos ${VARIETY_RULES.openingMemory} últimos filmes e no máximo ${VARIETY_RULES.maxSharedShare * 100}% dos planos iguais a qualquer filme anterior.`,
  `Os planos saem de um catálogo de ${CATALOG.length} (escala × ângulo × movimento); planos já usados pesam menos no sorteio.`,
  `Pelo menos ${SHOT_RULES.minPremium} planos premium e todo o critério de edição acima continuam valendo.`,
]
