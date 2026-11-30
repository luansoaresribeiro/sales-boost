// XP de vídeo e desconto por nível (dono, 30/11 (7): "quanto mais vídeos mais XP… e mais desconto").
// Regra PURA, igual no servidor e na tela (cópia idêntica em src/lib/videoXp.ts, conferida por scripts/test-video-xp.mjs).
//  - Cada vídeo/criativo concluído dá XP; baixar dá um pouco mais (o vídeo foi usado). Assinante ganha em dobro.
//  - Nível → desconto extra: Bronze 0%, Prata +5%, Ouro +10%, Diamante +15%.
//  - Desconto total = assinante + nível, com teto de 40%.

export const XP_PER_VIDEO = 100
export const XP_PER_DOWNLOAD = 20
export const SUBSCRIBER_DISCOUNT_PCT = 30 // tour 97 → 67 e mobiliado 19 → 12 (decisão 30/11 (4))
export const MAX_DISCOUNT_PCT = 40

export type LevelKey = 'bronze' | 'prata' | 'ouro' | 'diamante'
export const LEVELS: { key: LevelKey; label: { pt: string; en: string }; minXp: number; extraPct: number }[] = [
  { key: 'bronze', label: { pt: 'Bronze', en: 'Bronze' }, minXp: 0, extraPct: 0 },
  { key: 'prata', label: { pt: 'Prata', en: 'Silver' }, minXp: 500, extraPct: 5 },
  { key: 'ouro', label: { pt: 'Ouro', en: 'Gold' }, minXp: 1500, extraPct: 10 },
  { key: 'diamante', label: { pt: 'Diamante', en: 'Diamond' }, minXp: 4000, extraPct: 15 },
]

/** XP a partir das contagens. `subscriber` = assinatura em dia (XP em dobro). */
export function videoXp(videos: number, downloads: number, subscriber: boolean): number {
  const base = Math.max(0, videos) * XP_PER_VIDEO + Math.max(0, downloads) * XP_PER_DOWNLOAD
  return subscriber ? base * 2 : base
}

/** Nível atual, próximo nível e quanto falta. */
export function levelOf(xp: number) {
  let i = 0
  for (let k = 0; k < LEVELS.length; k++) if (xp >= LEVELS[k].minXp) i = k
  const next = LEVELS[i + 1] ?? null
  return { level: LEVELS[i], next, toNext: next ? next.minXp - xp : 0 }
}

/** Desconto total em % (assinante + nível), com teto. */
export function discountPct(subscriber: boolean, xp: number): number {
  const total = (subscriber ? SUBSCRIBER_DISCOUNT_PCT : 0) + levelOf(xp).level.extraPct
  return Math.min(MAX_DISCOUNT_PCT, total)
}

/** Preço final em centavos a partir do preço cheio. */
export function priceWithDiscount(fullCents: number, pct: number): number {
  return Math.round(fullCents * (100 - Math.max(0, Math.min(MAX_DISCOUNT_PCT, pct))) / 100)
}

/**
 * Preço final (centavos) de uma geração avulsa: assinante parte do preço de assinante (R$ 67 / R$ 12, decisão 30/11 (4));
 * o nível tira mais `extraPct` do preço CHEIO; nunca abaixo de 40% de desconto sobre o cheio (teto).
 */
export function finalPriceCents(fullCents: number, memberCents: number, subscriber: boolean, xp: number): number {
  const base = subscriber ? memberCents : fullCents
  const price = base - Math.round(fullCents * levelOf(xp).level.extraPct / 100)
  const floor = Math.round(fullCents * (100 - MAX_DISCOUNT_PCT) / 100)
  return Math.max(price, floor)
}
