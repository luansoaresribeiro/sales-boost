// Raspagem Apify DESLIGADA (dono, 30/11 (7): "só a raspagem Apify"; notícias do mercado via Tavily ficam).
// Regra PURA: sem a linha do interruptor = ligada (comportamento antigo); a virada grava apify_enabled=false.
export function apifyOn(row: { enabled?: unknown } | null | undefined): boolean {
  return row?.enabled !== false
}
