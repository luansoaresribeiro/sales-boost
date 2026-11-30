// Posts diários e publicação no Instagram (dono, 30/11 (5) — virada para "vender a tecnologia"): DESLIGADOS, sem apagar.
// Interruptor feature_flags.content_posts. Sem a linha = ligado (comportamento antigo); a virada grava enabled=false.
// Quem gera post ou publica olha aqui ANTES de começar:
//  - agendamento/chamada interna → pula sem erro;
//  - botão do dono → 409 com texto claro.
// O tour, o mobiliado e os vídeos seguem (são o produto agora). Teste: scripts/test-content-posts.mjs.

// deno-lint-ignore no-explicit-any
type Admin = { from: (t: string) => any }

export const CONTENT_POSTS_OFF = {
  code: 'content_posts_off',
  pt: 'Os posts diários e a publicação no Instagram foram desligados. Agora o Sales Boost faz vídeos profissionais do seu imóvel para você baixar e usar onde quiser.',
  en: 'Daily posts and Instagram publishing were turned off. Sales Boost now makes professional videos of your property for you to download and use anywhere.',
} as const

/** Ações do creative-generate que continuam com os posts desligados (vídeo do imóvel). */
export const VIDEO_ACTIONS = new Set(['video_tick', 'tour_piece'])

/** Decisão PURA: a ação segue? */
export function contentPostsAllows(on: boolean, action: unknown): boolean {
  return on || VIDEO_ACTIONS.has(String(action ?? ''))
}

/** Lê o interruptor. Sem linha = ligado. Erro de leitura = ligado (não trava o que já funcionava). */
export async function isContentPostsOn(admin: Admin): Promise<boolean> {
  try {
    const { data } = await admin.from('feature_flags').select('enabled').eq('key', 'content_posts').maybeSingle()
    return (data as { enabled?: unknown } | null)?.enabled !== false
  } catch {
    return true
  }
}

export function contentPostsOffBody(lang: unknown): { error: string; code: string } {
  const en = String(lang ?? '').toLowerCase().startsWith('en')
  return { error: en ? CONTENT_POSTS_OFF.en : CONTENT_POSTS_OFF.pt, code: CONTENT_POSTS_OFF.code }
}
