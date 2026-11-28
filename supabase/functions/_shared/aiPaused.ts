// IA pausada (dono, 28/11: a A3 viu a faixa e os botões continuavam "gerando" sem IA).
// O platform-monitor liga feature_flags.ai_paused quando a Anthropic recusa por crédito ou chave. Aqui as funções que
// gastam IA olham o interruptor ANTES de começar:
//  - pedido do dono (botão) → recusa com 503 e um texto claro, nunca "gerando";
//  - agendamento/chamada interna → pula sem erro (não cria peça quebrada nem conta como falha).
// Erro ao ler o interruptor = segue (não trava a geração por causa de uma leitura). Teste: scripts/test-ai-paused.mjs.

export type AiCallOrigin = 'manual' | 'internal'
export type AiPausedDecision = 'go' | 'skip' | 'refuse'

/** Decisão PURA: o que fazer com o pedido, dado o interruptor e quem pediu. */
export function aiPausedDecision(paused: boolean, origin: AiCallOrigin): AiPausedDecision {
  if (!paused) return 'go'
  return origin === 'manual' ? 'refuse' : 'skip'
}

export const AI_PAUSED_MESSAGE = {
  pt: 'A criação de posts novos está pausada por um problema nosso, já sendo resolvido. Nada foi cobrado. Seus posts aprovados e agendados continuam saindo normalmente.',
  en: 'Creating new posts is paused due to an issue on our side, already being fixed. Nothing was charged. Your approved and scheduled posts keep going out normally.',
} as const

export const AI_PAUSED_CODE = 'ai_paused'

// deno-lint-ignore no-explicit-any
type Admin = { from: (t: string) => any }

/** Lê feature_flags.ai_paused. Falha na leitura = false (segue). */
export async function isAiPaused(admin: Admin): Promise<boolean> {
  try {
    const { data } = await admin.from('feature_flags').select('enabled').eq('key', 'ai_paused').maybeSingle()
    return (data as { enabled?: unknown } | null)?.enabled === true
  } catch {
    return false
  }
}

/** Corpo da recusa (503) para o pedido do dono. */
export function aiPausedBody(lang: unknown): { error: string; code: string } {
  const en = String(lang ?? '').toLowerCase().startsWith('en')
  return { error: en ? AI_PAUSED_MESSAGE.en : AI_PAUSED_MESSAGE.pt, code: AI_PAUSED_CODE }
}
