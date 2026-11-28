// Mensagem de erro que o cliente pode ler (revisão de 28/11: telas mostravam erro bruto da IA ou do servidor).
// Texto do servidor já pensado para o cliente (curto, sem cara de código) passa; o resto vira a mensagem padrão da tela.
// Função PURA; teste em scripts/test-friendly-error.mjs.
const TECH = /[{}[\]<>]|\b(error|exception|stack|undefined|null|fetch|failed to|status \d{3}|http|json|token|anthropic|claude|supabase|deno|sql|timeout|econn|typeerror|syntaxerror)\b/i

export function friendlyError(raw: unknown, fallback: string): string {
  const msg = raw instanceof Error ? raw.message : typeof raw === 'string' ? raw : ''
  const s = msg.trim()
  if (!s || s.length > 220 || TECH.test(s)) return fallback
  return s
}
