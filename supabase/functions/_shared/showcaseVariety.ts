// Diretor de variedade do Product Showcase (dono, 10/12 (7)): "vídeos que não parecem ser AI e vídeos que são variados
// sobre o mesmo produto com approaches diferentes. Então a gente não pode fazer vídeos iguais."
// Escolhe a abordagem e a lista de planos de cada filme, diferente dos filmes anteriores do mesmo produto/conta, e sempre
// dentro do critério de direção e edição (showcaseEdit.ts). PURO; cópia idêntica em supabase/functions/_shared/.
import { type Shot, type ShotScale, type ShotAngle, type ShotMove, shotListIssues, beats, SHOT_RULES } from './showcaseEdit.ts'
import type { LensKey, EnergyKey } from './showcasePrompt.ts'
import { CAMERA, isApproved } from './showcaseCamera.ts'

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
  // + combinações só com movimentos aprovados (10/12 (11)), para a variedade não depender de movimento sem teste
  { key: 'g-34-lateral', scale: 'geral', angle: 'tres_quartos', move: 'lateral', pt: 'desliza em 3/4 mostrando o espaço' },
  { key: 'g-perfil-afast', scale: 'geral', angle: 'perfil', move: 'afastamento', pt: 'afasta de perfil, a silhueta no espaço' },
  { key: 'm-perfil-lateral', scale: 'medio', angle: 'perfil', move: 'lateral', pt: 'desliza de perfil ao longo do produto' },
  { key: 'm-baixo-aprox', scale: 'medio', angle: 'baixo', move: 'aproximacao', pt: 'aproxima de baixo, o produto cresce' },
  { key: 'm-34-afast', scale: 'medio', angle: 'tres_quartos', move: 'afastamento', pt: 'afasta em 3/4 do detalhe para o conjunto' },
  { key: 'm-cima-parado', scale: 'medio', angle: 'cima', move: 'parado', pt: 'quadro fixo de cima, desenho do produto' },
  { key: 'c-34-luz', scale: 'close', angle: 'tres_quartos', move: 'luz_varrendo', pt: 'luz varre a quina em 3/4' },
  { key: 'c-34-lateral', scale: 'close', angle: 'tres_quartos', move: 'lateral', pt: 'desliza perto em 3/4, a espessura passando' },
  { key: 'c-cima-parado', scale: 'close', angle: 'cima', move: 'parado', pt: 'close fixo de cima, a luz respira' },
  { key: 'c-perfil-rente', scale: 'close', angle: 'perfil', move: 'rente', pt: 'rente ao perfil, a aresta passando' },
  { key: 'x-34-luz', scale: 'macro', angle: 'tres_quartos', move: 'luz_varrendo', pt: 'macro em 3/4, luz varrendo o acabamento' },
  { key: 'x-34-aprox', scale: 'macro', angle: 'tres_quartos', move: 'aproximacao', pt: 'macro aproximando em 3/4' },
  { key: 'x-cima-descendo', scale: 'macro', angle: 'cima', move: 'descendo', pt: 'macro descendo de cima sobre a superfície' },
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
    open: ['x-baixo-rente', 'x-frente-luz', 'c-frente-luz'], close: ['g-34-orbita', 'g-34-afast', 'm-perfil-orbita', 'm-34-afast'],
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

// O "mundo" do filme (dono, 10/12 (9): "achei que os vídeos ficaram muito parecidos ainda… as cenas… o movimento da
// câmera"). Mudar só a lista de planos não basta: cada filme também muda cenário, luz, lente, energia, ritmo e cor.
export type Setting = 'banheiro_dia' | 'banheiro_noite' | 'manha_natural' | 'spa_concreto' | 'marmore_escuro' | 'estudio_escuro'
  | 'cozinha_dia' | 'cozinha_noite' | 'backsplash_dia' | 'backsplash_noite' | 'mesa_dia' | 'mesa_noite'
  | 'lareira_dia' | 'lareira_noite' | 'externa_dia' | 'externa_tarde' | 'piso_dia' | 'piso_noite' | 'escada_dia' | 'escada_noite'

/**
 * Ambientes de aplicação (dono, 11/12 (21): "uma pedra não é uma bancada… a mesma pedra serve cozinha, banheiro,
 * backsplash, mesa, lareira, cozinha externa"). Um MATERIAL (pedra, porcelanato, madeira…) aparece aplicado na superfície
 * do ambiente; a lista de aplicações que o cliente vê vem da ficha (vertical_playbooks 'materiais'), com estas mesmas chaves.
 * `settings[0]` = de dia, `settings[1]` = à noite/fim de tarde.
 */
export type EnvKey = 'banheiro' | 'cozinha' | 'backsplash' | 'mesa' | 'lareira' | 'externa' | 'piso' | 'escada'
export const ENVIRONMENTS: Record<EnvKey, { pt: string; surface: string; settings: Setting[] }> = {
  banheiro: { pt: 'bancada de banheiro', surface: 'the bathroom vanity countertop', settings: ['banheiro_dia', 'banheiro_noite', 'manha_natural', 'spa_concreto', 'marmore_escuro'] },
  cozinha: { pt: 'bancada de cozinha', surface: 'the kitchen countertops and the island top', settings: ['cozinha_dia', 'cozinha_noite'] },
  backsplash: { pt: 'parede / backsplash', surface: 'the full-height kitchen backsplash wall behind the countertop', settings: ['backsplash_dia', 'backsplash_noite'] },
  mesa: { pt: 'mesa e móveis', surface: 'the dining table top', settings: ['mesa_dia', 'mesa_noite'] },
  lareira: { pt: 'lareira', surface: 'the fireplace surround and hearth', settings: ['lareira_dia', 'lareira_noite'] },
  externa: { pt: 'cozinha externa / área gourmet', surface: 'the outdoor kitchen countertop', settings: ['externa_dia', 'externa_tarde'] },
  piso: { pt: 'piso', surface: 'the floor', settings: ['piso_dia', 'piso_noite'] },
  escada: { pt: 'escada', surface: 'the staircase treads and risers', settings: ['escada_dia', 'escada_noite'] },
}
export const ENV_KEYS = Object.keys(ENVIRONMENTS) as EnvKey[]
export const isEnv = (k: unknown): k is EnvKey => typeof k === 'string' && (ENV_KEYS as string[]).includes(k)
/** O ambiente de um cenário (estúdio escuro não é ambiente de aplicação). */
export const envOf = (s: Setting): EnvKey | null => ENV_KEYS.find(k => ENVIRONMENTS[k].settings.includes(s)) ?? null
/** Cenário do mesmo período do dia em outro ambiente (para o filme "Versatilidade" manter a luz). */
export const sameDaypart = (env: EnvKey, like: Setting): Setting => {
  const night = /noite|tarde|escuro/.test(like)
  const ss = ENVIRONMENTS[env].settings
  return night ? ss.find(x => /noite|tarde/.test(x)) ?? ss[0] : ss[0]
}
export type LightKey = 'quente' | 'fria' | 'dura' | 'suave'
export type Rhythm = 'constante' | 'acelerando' | 'pulsado'
export type Grade = 'quente_natural' | 'fria_limpa' | 'ambar_contraste' | 'neutra_suave'
export interface Look { setting: Setting; light: LightKey; lens: LensKey; energy: EnergyKey; rhythm: Rhythm; grade: Grade }

export const LOOK_OPTIONS = {
  setting: { banheiro_dia: 'banheiro de dia', banheiro_noite: 'banheiro à noite', manha_natural: 'manhã com luz natural', spa_concreto: 'spa de concreto', marmore_escuro: 'mármore escuro e dourado', estudio_escuro: 'estúdio escuro',
    cozinha_dia: 'cozinha de dia', cozinha_noite: 'cozinha à noite', backsplash_dia: 'backsplash de dia', backsplash_noite: 'backsplash à noite', mesa_dia: 'sala de jantar de dia', mesa_noite: 'jantar à noite',
    lareira_dia: 'sala com lareira de dia', lareira_noite: 'lareira acesa à noite', externa_dia: 'área gourmet de dia', externa_tarde: 'área gourmet no fim de tarde', piso_dia: 'piso de dia', piso_noite: 'piso à noite', escada_dia: 'escada de dia', escada_noite: 'escada à noite' },
  light: { quente: 'luz quente', fria: 'luz fria', dura: 'luz dura com contraste', suave: 'luz suave' },
  lens: { wide: 'grande-angular perto', normal: 'lente normal', tele: 'teleobjetiva de longe' },
  energy: { calm: 'câmera calma', decisive: 'câmera decidida' },
  rhythm: { constante: 'ritmo constante', acelerando: 'ritmo acelerando', pulsado: 'ritmo pulsado' },
  grade: { quente_natural: 'cor quente natural', fria_limpa: 'cor fria e limpa', ambar_contraste: 'âmbar com contraste', neutra_suave: 'cor neutra e suave' },
} as const
const DIMS = Object.keys(LOOK_OPTIONS) as (keyof Look)[]

/** Look dos 2 primeiros filmes da bancada (10/12): mesmo banheiro de dia, luz quente, câmera calma, 1,8 s por plano. */
export const LOOK_BANHEIRO_DIA: Look = { setting: 'banheiro_dia', light: 'quente', lens: 'normal', energy: 'calm', rhythm: 'constante', grade: 'quente_natural' }

/** Quantas das 6 dimensões mudam de um look para outro. */
export const lookChanges = (a: Look, b: Look) => DIMS.filter(d => a[d] !== b[d]).length
export const lookPt = (l: Look) => DIMS.map(d => (LOOK_OPTIONS[d] as Record<string, string>)[l[d]]).join(' · ')

/** Durações (s) de cada ritmo, sempre dentro do critério de edição (máx. 2,5 s; o último segura 3 s para o logo). */
export function rhythmSeconds(r: Rhythm): number[] {
  if (r === 'acelerando') return [beats(4), beats(4), beats(3), beats(3), beats(2), beats(2), beats(1), beats(1), beats(5)]
  if (r === 'pulsado') return [beats(4), beats(1), beats(4), beats(1), beats(4), beats(1), beats(4), beats(1), beats(5)]
  return [beats(4), beats(3), beats(3), beats(3), beats(3), beats(3), beats(3), beats(5)]
}

export const VARIETY_RULES = {
  minLookChanges: 4,     // o filme novo muda pelo menos 4 das 6 dimensões do look em relação a cada filme anterior
  maxSharedShare: 0.25,  // contra os 3 últimos filmes: no máximo 25% dos planos com a mesma combinação (10/12 (9); era 40%)
  maxSharedOld: 0.5,     // contra filmes mais antigos do mesmo produto: no máximo 50%
  recent: 3,             // "recentes" = os 3 últimos filmes do mesmo produto/conta
  openingMemory: 3,      // a abertura não repete a dos 3 últimos filmes
  approachMemory: 1,     // a abordagem não repete a do último filme
} as const

/** `takes`: tomadas geradas usadas no filme — nunca reaproveitadas entre filmes do mesmo produto (10/12 (9)). */
export interface PlannedFilm { approach: ApproachKey; shots: Shot[]; look?: Look; takes?: string[] }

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
    const recent = i >= history.length - VARIETY_RULES.recent
    const sim = similarity(film, h)
    if (sim > (recent ? VARIETY_RULES.maxSharedShare : VARIETY_RULES.maxSharedOld)) out.push(`${Math.round(sim * 100)}% dos planos iguais ao filme ${i + 1}`)
    if (recent && film.look && h.look && lookChanges(film.look, h.look) < VARIETY_RULES.minLookChanges) out.push(`só ${lookChanges(film.look, h.look)} de 6 mudanças de look em relação ao filme ${i + 1} (mín. ${VARIETY_RULES.minLookChanges})`)
    const reused = (film.takes ?? []).filter(t => (h.takes ?? []).includes(t))
    if (reused.length) out.push(`tomada reaproveitada do filme ${i + 1}: ${reused.join(', ')}`)
  })
  // Câmera sob controle (10/12 (11)): só movimento aprovado; corte curto só com movimento que se vê rápido; tomada 1 vez.
  film.shots.forEach(s => {
    if (!isApproved(s.move)) out.push(`plano ${s.id}: movimento "${CAMERA[s.move].pt}" não está aprovado`)
    if (s.seconds <= 1.2 && !CAMERA[s.move].shortCut) out.push(`plano ${s.id}: "${CAMERA[s.move].pt}" é lento demais para corte de ${s.seconds} s`)
  })
  const dup = (film.takes ?? []).filter((t, i, a) => a.indexOf(t) !== i)
  if (dup.length) out.push(`a mesma tomada aparece 2 vezes no filme: ${[...new Set(dup)].join(', ')}`)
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

function draft(ap: Approach, look: Look, history: PlannedFilm[], r: () => number): PlannedFilm {
  const secs = rhythmSeconds(look.rhythm)
  const recentOpen = new Set(history.slice(-VARIETY_RULES.openingMemory).map(h => h.shots[0] && key(h.shots[0])))
  const byKey = (k: string) => CATALOG.find(c => c.key === k)!
  // Só movimento aprovado e com foto-base possível naquele ângulo (ex.: "descer do alto" só de cima) — 10/12 (11)/(12)
  const ok = (c: CatalogShot) => isApproved(c.move) && (CAMERA[c.move].bases.includes(c.angle) || ((c.scale === 'macro' || c.scale === 'close') && CAMERA[c.move].bases.includes('detalhe')))
  const allOpens = ap.open.map(byKey).filter(ok)
  const opens = allOpens.filter(c => !recentOpen.has(key(c)))
  const open = pick(opens.length ? opens : allOpens, r)
  const close = pick(ap.close.map(byKey).filter(c => ok(c) && c.key !== open.key), r)
  // Peso: o que a abordagem gosta pesa mais; planos usados em filmes anteriores pesam menos.
  const used = new Map<string, number>()
  history.forEach(h => h.shots.forEach(s => used.set(key(s), (used.get(key(s)) ?? 0) + 1)))
  const pool = CATALOG.filter(c => ok(c) && c.key !== open.key && c.key !== close.key)
  const weight = (c: CatalogShot) => (ap.likes.scales.includes(c.scale) ? 3 : 1) * (ap.likes.moves.includes(c.move) ? 3 : 1) / (1 + 2 * (used.get(key(c)) ?? 0))
  const middle: CatalogShot[] = []
  while (middle.length < secs.length - 2) {
    const cand = pool.filter(c => !middle.includes(c))
    const total = cand.reduce((s, c) => s + weight(c), 0)
    let x = r() * total
    middle.push(cand.find(c => (x -= weight(c)) <= 0) ?? cand[cand.length - 1])
  }
  const asc = (a: CatalogShot, b: CatalogShot) => SCALE_RANK[a.scale] - SCALE_RANK[b.scale]
  if (ap.order === 'abrindo') middle.sort((a, b) => asc(b, a))       // do macro para o geral
  else if (ap.order === 'fechando') middle.sort(asc)                 // do geral para o macro
  else { middle.sort(asc); const m = [...middle]; middle.length = 0; while (m.length) { middle.push(m.shift()!); if (m.length) middle.push(m.pop()!) } }
  // Corte curto só com movimento que se vê rápido: troca o lento de lugar com um que mexe e está num corte longo.
  const midSecs = secs.slice(1, -1)
  midSecs.forEach((sec, i) => {
    if (sec > 1.2 || CAMERA[middle[i].move].shortCut) return
    const j = midSecs.findIndex((s2, k) => s2 > 1.2 && CAMERA[middle[k].move].shortCut)
    if (j >= 0) [middle[i], middle[j]] = [middle[j], middle[i]]
  })
  const seq = [open, ...middle, close]
  const shots: Shot[] = seq.map((c, i) => ({
    id: String(i + 1), scale: c.scale, angle: c.angle, move: c.move,
    seconds: secs[i],
    transition: i === 0 ? 'escurecer' : 'corte',
  }))
  return { approach: ap.key, shots, look }
}

/** Cenários que o planejador sorteia quando ninguém fixa o cenário (peça pronta, como a bancada). Os ambientes de aplicação
 *  de material só entram quando o motor fixa o cenário pelo ambiente escolhido. */
export const PIECE_SETTINGS: Setting[] = ['banheiro_dia', 'banheiro_noite', 'manha_natural', 'spa_concreto', 'marmore_escuro', 'estudio_escuro']
function chooseLook(r: () => number, fixed: Partial<Look> = {}): Look {
  const any = <K extends keyof Look>(d: K) => (fixed[d] ?? pick(d === 'setting' ? PIECE_SETTINGS : Object.keys(LOOK_OPTIONS[d]), r)) as Look[K]
  return { setting: any('setting'), light: any('light'), lens: any('lens'), energy: any('energy'), rhythm: any('rhythm'), grade: any('grade') }
}

/** Planeja um filme novo: dentro do critério de edição e diferente do histórico do mesmo produto/conta (planos e look). */
export function planShots(opts: { seed: number; history?: PlannedFilm[]; approach?: ApproachKey; look?: Partial<Look> }): PlannedFilm & { tries: number } {
  const history = opts.history ?? []
  const r = rng(opts.seed)
  for (let tries = 1; tries <= 600; tries++) {
    const film = draft(chooseApproach(history, r, opts.approach), chooseLook(r, opts.look), history, r)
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
  `O "mundo" do filme muda: cenário, luz, lente, energia da câmera, ritmo e cor — pelo menos ${VARIETY_RULES.minLookChanges} das 6 em relação aos ${VARIETY_RULES.recent} últimos filmes do mesmo produto (dono, 10/12).`,
  'Nenhuma tomada gerada é reaproveitada entre filmes do mesmo produto.',
  `Cada filme escolhe uma abordagem: ${APPROACHES.map(a => a.pt).join(', ')}. Nunca a mesma do filme anterior do mesmo produto.`,
  `Abertura diferente dos ${VARIETY_RULES.openingMemory} últimos filmes e no máximo ${VARIETY_RULES.maxSharedShare * 100}% dos planos com a mesma combinação dos ${VARIETY_RULES.recent} últimos filmes (${VARIETY_RULES.maxSharedOld * 100}% dos mais antigos).`,
  `Os planos saem de um catálogo de ${CATALOG.length} (escala × ângulo × movimento); planos já usados pesam menos no sorteio.`,
  `Pelo menos ${SHOT_RULES.minPremium} planos premium e todo o critério de edição acima continuam valendo.`,
]
