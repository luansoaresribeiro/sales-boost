// Os 4 robozinhos do estúdio de motion (dono, 07/12): o que cada um mostra, a partir da ETAPA REAL do pedido. Puro (sem
// three, sem React), testado em scripts/test-motion-studio.mjs. A animação é ilustrativa (andar, gesticular), mas o robô em
// destaque e a legenda seguem a etapa de verdade — nunca afirmam o que não está acontecendo.
import type { Stage } from '../../../lib/presentationFlow'

export type RobotKey = 'briefing' | 'director' | 'production' | 'quality'
export const ROBOT_KEYS: RobotKey[] = ['briefing', 'director', 'production', 'quality']
export const ROBOT_NAMES: Record<RobotKey, { pt: string; en: string }> = {
  briefing: { pt: 'Briefing', en: 'Briefing' },
  director: { pt: 'Diretor Criativo', en: 'Creative Director' },
  production: { pt: 'Produção', en: 'Production' },
  quality: { pt: 'Controle de Qualidade', en: 'Quality Control' },
}
export const ROBOT_ROLE: Record<RobotKey, { pt: string; en: string }> = {
  briefing: { pt: 'organiza as suas respostas', en: 'organizes your answers' },
  director: { pt: 'escolhe o estilo e monta o roteiro', en: 'picks the style and writes the storyboard' },
  production: { pt: 'anima cena por cena', en: 'animates scene by scene' },
  quality: { pt: 'confere texto, marca e cada quadro', en: 'checks text, brand and every frame' },
}

export type Focus = RobotKey | 'all' | null

/**
 * Quem está em destaque. briefing (começou / briefing completo) → Briefing · pago → Diretor Criativo · em produção →
 * Produção e, na reta final do prazo (≥ 70% do tempo entre o início da produção e a entrega prevista), Controle de
 * Qualidade (se o dono marcou o passo da linha de produção, vale o passo) · entregue → todos comemoram · cancelado → ninguém.
 */
export function focusFor(stage: Stage, opts: { inProductionAt?: string | null; dueAt?: string | null; now?: number; step?: string | null } = {}): Focus {
  if (stage === 'started' || stage === 'briefing_done' || stage === 'submitted') return 'briefing'
  if (stage === 'paid' || stage === 'approved') return 'director'
  if (stage === 'in_production') {
    // Passo real da linha de produção (painel do dono, 07/12) vence a estimativa pelo tempo.
    const byStep: Record<string, RobotKey> = { storyboard: 'director', storyboard_review: 'director', production: 'production', quality: 'quality', final_review: 'quality' }
    if (opts.step && byStep[opts.step]) return byStep[opts.step]
    const a = opts.inProductionAt ? Date.parse(opts.inProductionAt) : NaN, b = opts.dueAt ? Date.parse(opts.dueAt) : NaN
    const now = opts.now ?? Date.now()
    if (Number.isFinite(a) && Number.isFinite(b) && b > a && (now - a) / (b - a) >= 0.7) return 'quality'
    return 'production'
  }
  if (stage === 'delivered') return 'all'
  return null
}

export function caption(focus: Focus, lang: 'pt' | 'en'): string {
  if (focus === 'all') return lang === 'en' ? 'Your video is ready — the team is celebrating!' : 'Seu vídeo está pronto — a equipe está comemorando!'
  if (!focus) return ''
  const n = ROBOT_NAMES[focus][lang], r = ROBOT_ROLE[focus][lang]
  return lang === 'en' ? `Now: ${n} ${r}.` : `Agora: ${n} ${r}.`
}

/**
 * Caminho de quem não está em destaque: sai da bancada, vai até o quadro do centro, volta (ida e volta suave, períodos
 * diferentes por robô para não andarem juntos). Devolve [x, z] e a fase da passada (0..1). t em segundos.
 */
export function walkPos(home: [number, number], center: [number, number], t: number, period: number, offset: number): { x: number; z: number; walking: boolean; dir: number } {
  const u = (((t + offset) % period) + period) % period / period           // 0..1
  // 0–0.25 parado na bancada · 0.25–0.5 vai · 0.5–0.75 parado no quadro · 0.75–1 volta
  const seg = u < 0.25 ? 0 : u < 0.5 ? (u - 0.25) / 0.25 : u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25
  const ease = seg * seg * (3 - 2 * seg)
  const walking = (u >= 0.25 && u < 0.5) || u >= 0.75
  return { x: home[0] + (center[0] - home[0]) * ease, z: home[1] + (center[1] - home[1]) * ease, walking, dir: u < 0.5 ? 1 : -1 }
}
