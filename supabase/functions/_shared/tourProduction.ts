// Produção do tour virtual a partir do roteiro travado (dono, 08/12 (3)). Funções PURAS (tela e servidor, cópia idêntica em
// supabase/functions/_shared, testadas em scripts/test-tour-production.mjs).
// Como funciona (docs/TOUR-INTAKE.md §5): cada PARTE do roteiro vira uma linha em video_tours (o motor do tour que já
// produziu no produto antigo). A rotina de 5 em 5 minutos que já existe (item-videos tick) manda cada cena ao Higgsfield
// (Kling 3.0, foto inicial e, na caminhada, foto final), acompanha e, com todas prontas, entrega ao estúdio que monta o
// vídeo vertical. Nenhum cron novo.
// Regras de gasto:
//  · cena gerada que falha NÃO é refeita sozinha (decisão de 11/11: "o dono decide") → botão "Refazer cena", que só
//    reenvia aquela cena; as prontas ficam;
//  · pedido que o Higgsfield nem aceitou não é cobrado e é reenviado sozinho (até 2 vezes);
//  · teto por tour definido pelo dono; refazer só se couber no teto.
export const COST_PER_SECOND_USD = 0.084 // medido no extrato da Higgsfield (11/10); estimativa, nunca preço
export const PART_PATH_PREFIX = 'plan'

export interface SceneRow { position: number; part: number; kind: 'ambiente' | 'caminhada'; seconds: number; start_photo_url: string; end_photo_url: string | null; brief: { prompt: string; negative: string } }
export interface Clip { job_ref: string | null; status: string; attempts: number; from: number; to?: number; prompt?: string; seconds?: number; max_attempts?: number; error?: string; scene?: number }
export type PartState = 'fila' | 'gerando' | 'montando' | 'pronta' | 'falhou'

/** Texto que vai ao Higgsfield: o prompt da cena + as restrições (a API do Kling 3.0 usada aqui só recebe prompt). */
export function clipPrompt(brief: SceneRow['brief']): string {
  return `${brief.prompt} ${brief.negative}`.replace(/\s+/g, ' ').trim().slice(0, 2400)
}

/** Monta fotos e trechos de UMA parte, no formato do motor (video_tours.photos / clips). Nada é enviado aqui. */
export function partToClips(scenes: SceneRow[]): { photos: string[]; clips: Clip[]; seconds: number } {
  const photos: string[] = []
  const idx = (u: string) => { let i = photos.indexOf(u); if (i < 0) { photos.push(u); i = photos.length - 1 } return i }
  const clips = [...scenes].sort((a, b) => a.position - b.position).map(s => ({
    job_ref: null, status: 'processing', attempts: 0, from: idx(s.start_photo_url), ...(s.end_photo_url ? { to: idx(s.end_photo_url) } : {}),
    prompt: clipPrompt(s.brief), seconds: s.seconds, max_attempts: 1, scene: s.position,
  }))
  return { photos, clips, seconds: scenes.reduce((x, s) => x + s.seconds, 0) }
}

export function estimateUsd(seconds: number): number {
  return Math.round(seconds * COST_PER_SECOND_USD * 100) / 100
}

/** Gasto das cenas como estão agora: prontas e geradas que falharam (a Higgsfield cobra a geração). O que foi refeito antes
 * fica somado à parte em tour_projects.redo_usd (redoClip apaga o rastro da tentativa anterior). */
export function spentUsd(clips: Clip[]): number {
  const paid = clips.filter(c => c.status === 'completed' || (c.status === 'failed' && !!c.job_ref))
  return Math.round(paid.reduce((s, c) => s + (Number(c.seconds) || 0) * COST_PER_SECOND_USD, 0) * 100) / 100
}

export function partState(rowStatus: string, clips: Clip[]): PartState {
  if (rowStatus === 'completed') return 'pronta'
  if (rowStatus === 'failed') return 'falhou'
  if (rowStatus === 'assembling') return 'montando'
  return clips.some(c => c.job_ref || c.attempts > 0) ? 'gerando' : 'fila'
}

/** Pode refazer esta cena? Só cena que falhou, numa parte parada por falha, e cabendo no teto. */
export function canRedo(rowStatus: string, clips: Clip[], i: number, spentTotal: number, budget: number): { ok: boolean; why?: string } {
  const c = clips[i]
  if (!c) return { ok: false, why: 'Cena não encontrada.' }
  if (c.status !== 'failed') return { ok: false, why: 'Só dá para refazer cena que falhou.' }
  if (rowStatus !== 'failed' && rowStatus !== 'generating') return { ok: false, why: 'Esta parte não está em geração.' }
  const cost = (Number(c.seconds) || 0) * COST_PER_SECOND_USD
  if (spentTotal + cost > budget + 1e-9) return { ok: false, why: `Refazer custa ~US$ ${cost.toFixed(2)} e passa do teto deste tour (US$ ${budget.toFixed(2)}).` }
  return { ok: true }
}

/** Reabre só a cena que falhou; as prontas continuam prontas (não são geradas de novo). */
export function redoClip(clips: Clip[], i: number): Clip[] {
  return clips.map((c, k) => k === i ? { ...c, job_ref: null, status: 'processing', attempts: 0, error: undefined, max_attempts: 1 } : c)
}

/** Situação do tour inteiro a partir das partes. */
export function projectState(parts: PartState[]): 'producing' | 'review' | 'attention' {
  if (parts.length && parts.every(p => p === 'pronta')) return 'review'
  if (parts.some(p => p === 'falhou')) return 'attention'
  return 'producing'
}
