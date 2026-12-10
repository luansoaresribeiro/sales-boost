// Critério de direção e edição do Cérebro 01 — Product Showcase (dono, 10/12): "os cortes… devem ser secos e não
// transicionais… Plum" · "devem ter mais direções. Senão não tem motivo de uma pessoa pagar um preço mais caro" ·
// "o critério melhorar… do agente da Product Showcase". Adendo ao texto do cérebro (brains.ts), que não muda.
// PURO; cópia idêntica em supabase/functions/_shared/showcaseEdit.ts (conferida em scripts/test-showcase-edit.mjs).

export type ShotScale = 'geral' | 'medio' | 'close' | 'macro'
export type ShotAngle = 'frente' | 'tres_quartos' | 'baixo' | 'cima' | 'perfil'
export type ShotMove = 'aproximacao' | 'lateral' | 'descendo' | 'rente' | 'luz_varrendo' | 'foco' | 'afastamento' | 'orbita' | 'parado'

export interface Shot { id: string; scale: ShotScale; angle: ShotAngle; move: ShotMove; seconds: number; transition?: 'corte' | 'fusao' | 'escurecer' }

/** Movimentos que o cliente não consegue fazer com o celular (valor percebido do vídeo pago). */
export const PREMIUM_MOVES: ShotMove[] = ['descendo', 'rente', 'luz_varrendo', 'foco']

export const SHOT_RULES = {
  shots: [7, 9] as const,        // filme de ~15 s
  minScales: 4, minAngles: 3, minMoves: 4,
  maxShotSeconds: 2.5,           // cada plano
  maxFinalSeconds: 3,            // o último segura para o logo
  minPremium: 2,                 // planos "impossíveis com celular"
  bpm: 100,                      // grade de corte: a música entra depois sem reeditar
} as const

/** Resumo em português (card do Cérebro 01 no Fluxo). */
export const EDIT_RULES_PT = [
  'Corte seco entre os planos — nunca fusão. Escurecer só no começo e no fim.',
  `${SHOT_RULES.shots[0]} a ${SHOT_RULES.shots[1]} planos em ~15 s, cada um com até ${SHOT_RULES.maxShotSeconds} s (o último segura até ${SHOT_RULES.maxFinalSeconds} s para o logo).`,
  `Pelo menos ${SHOT_RULES.minScales} escalas (geral, médio, close, macro), ${SHOT_RULES.minAngles} ângulos (frente, 3/4, baixo, de cima) e ${SHOT_RULES.minMoves} movimentos diferentes; nenhum plano repetido.`,
  `Pelo menos ${SHOT_RULES.minPremium} planos que o cliente não faria com o celular: câmera descendo de cima, rente à superfície, luz varrendo o material, foco passando de um ponto a outro.`,
  `Cortes no tempo de uma batida (${SHOT_RULES.bpm} BPM): acelera no meio, respira no fim.`,
  'Filme que não cumpre a lista é reprovado na checagem de direção, mesmo com o produto fiel.',
]

/** Tempo de uma batida (s) e a duração de um plano de N batidas, para cortar na grade. */
export const beatSeconds = (bpm: number = SHOT_RULES.bpm) => 60 / bpm
export const beats = (n: number, bpm: number = SHOT_RULES.bpm) => Math.round(n * beatSeconds(bpm) * 1000) / 1000

/** O que falta para o filme passar no critério (lista vazia = passa). */
export function shotListIssues(shots: Shot[]): string[] {
  const out: string[] = []
  const [min, max] = SHOT_RULES.shots
  if (shots.length < min || shots.length > max) out.push(`${shots.length} planos (precisa de ${min} a ${max})`)
  const n = (k: keyof Shot) => new Set(shots.map(s => s[k])).size
  if (n('scale') < SHOT_RULES.minScales) out.push(`só ${n('scale')} escala(s) (mín. ${SHOT_RULES.minScales})`)
  if (n('angle') < SHOT_RULES.minAngles) out.push(`só ${n('angle')} ângulo(s) (mín. ${SHOT_RULES.minAngles})`)
  if (n('move') < SHOT_RULES.minMoves) out.push(`só ${n('move')} movimento(s) (mín. ${SHOT_RULES.minMoves})`)
  const keys = shots.map(s => `${s.scale}/${s.angle}/${s.move}`)
  const dup = keys.filter((k, i) => keys.indexOf(k) !== i)
  if (dup.length) out.push(`plano repetido: ${[...new Set(dup)].join(', ')}`)
  shots.forEach((s, i) => {
    const last = i === shots.length - 1
    const cap = last ? SHOT_RULES.maxFinalSeconds : SHOT_RULES.maxShotSeconds
    if (s.seconds > cap) out.push(`plano ${s.id} com ${s.seconds} s (máx. ${cap})`)
    if (s.transition === 'fusao') out.push(`plano ${s.id} entra com fusão (tem que ser corte seco)`)
    if (s.transition === 'escurecer' && i !== 0) out.push(`plano ${s.id} escurece no meio do filme`)
  })
  const premium = shots.filter(s => PREMIUM_MOVES.includes(s.move)).length
  if (premium < SHOT_RULES.minPremium) out.push(`só ${premium} plano(s) premium (mín. ${SHOT_RULES.minPremium})`)
  return out
}
