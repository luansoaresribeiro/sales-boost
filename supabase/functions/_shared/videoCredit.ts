// Saldo do Higgsfield (dono, 29/11: "no tour virtual não estava funcionando"). Tour e mobiliar dependem do Higgsfield, e a
// API dele não documenta como ler o saldo. Então: quando ele RECUSA por saldo, o sistema liga feature_flags.video_paused,
// manda UM e-mail ao dono e a tela pausa o tour e o mobiliar. Depois de PAUSE_HOURS a pausa vence sozinha e o próximo
// pedido tenta de novo — sem saldo o Higgsfield recusa antes de cobrar, então tentar não custa nada.
// Funções puras + 2 helpers de banco. Teste: scripts/test-video-credit.mjs.

export const PAUSE_HOURS = 6

/** A resposta do Higgsfield é falta de saldo? */
export function isCreditError(text: unknown): boolean {
  const t = String(text ?? '').toLowerCase()
  return /credit|balance|top.?up|insufficient|not enough|payment required|quota/.test(t)
}

/** Pausa valendo agora? Ligada e mais nova que PAUSE_HOURS. */
export function videoPausedNow(row: { enabled?: unknown; updated_at?: unknown } | null | undefined, nowMs = Date.now()): boolean {
  if (!row || row.enabled !== true) return false
  const at = Date.parse(String(row.updated_at ?? ''))
  return Number.isFinite(at) && nowMs - at < PAUSE_HOURS * 3600_000
}

export const VIDEO_PAUSED_MESSAGE = {
  pt: 'O tour e o mobiliar estão pausados por um problema nosso, já sendo resolvido. Nada foi cobrado. Tente de novo mais tarde.',
  en: 'Tour and furnishing are paused due to an issue on our side, already being fixed. Nothing was charged. Please try again later.',
} as const

// deno-lint-ignore no-explicit-any
type Admin = { from: (t: string) => any }

export async function isVideoPaused(admin: Admin): Promise<boolean> {
  try {
    const { data } = await admin.from('feature_flags').select('enabled, updated_at').eq('key', 'video_paused').maybeSingle()
    return videoPausedNow(data)
  } catch { return false }
}

/** Liga a pausa e avisa o dono por e-mail — só na virada (se já estava pausado, não repete o e-mail). */
export async function markVideoNoCredit(admin: Admin, where: string): Promise<void> {
  try {
    if (await isVideoPaused(admin)) return
    // A linha existe (migration 20261129120000; `label` é obrigatório na tabela), então só atualiza.
    await admin.from('feature_flags').update({ enabled: true, updated_at: new Date().toISOString() }).eq('key', 'video_paused')
    const { sendOwnerEmail } = await import('./ownerEmail.ts')
    await sendOwnerEmail(admin, '⚠️ Higgsfield sem saldo: tour e mobiliar pausados',
      `O Higgsfield recusou um pedido por falta de saldo (${where}).\n\n` +
      'O que acontece agora: o tour virtual e o mobiliar cômodo ficam pausados na tela dos clientes, com um aviso. Nada foi cobrado.\n\n' +
      'O que fazer: recarregar o saldo no Higgsfield. A pausa vence sozinha em ' + PAUSE_HOURS + ' horas; se recarregar antes, avise o Claude para liberar na hora.')
  } catch (e) { console.log('[video_paused] falhou ao marcar', String(e)) }
}
