// Margem por vídeo (dono, 10/12 (18)/(19)): preço pago (R$) − custo de IA daquele pedido (US$ × dólar oficial do dia do
// gasto, PTAX venda do Banco Central; o dono pode corrigir um dia à mão). Vale para os vídeos (empresa, produto,
// comercial) e o passeio pelo espaço. Nunca inventa número: dia sem cotação → a margem fica "sem câmbio".
// PURO; cópia idêntica em supabase/functions/_shared/orderMargin.ts (conferida em scripts/test-order-margin.mjs).

export interface CostItem { usd: number; day: string }
export interface MarginInput { kind: 'video' | 'passeio'; id: string; label: string; paidAt: string | null; priceCents: number | null; costs: CostItem[] }
export interface MarginRow extends MarginInput {
  costUsd: number
  costCents: number | null
  marginCents: number | null
  marginPct: number | null
  missingDays: string[]
  note: string
}

const r2 = (x: number) => Math.round(x * 100) / 100
export const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

/** Uma venda: custo em US$, em R$ (com o dólar de cada dia) e a margem. */
export function marginOf(o: MarginInput, rates: Record<string, number>): MarginRow {
  const costUsd = r2(o.costs.reduce((a, c) => a + c.usd, 0))
  const missingDays = [...new Set(o.costs.filter(c => c.usd > 0 && !(rates[c.day] > 0)).map(c => c.day))].sort()
  const costCents = missingDays.length ? null : Math.round(o.costs.reduce((a, c) => a + (c.usd > 0 ? c.usd * rates[c.day] * 100 : 0), 0))
  const priced = o.priceCents !== null && o.priceCents > 0
  const marginCents = priced && costCents !== null ? o.priceCents! - costCents : null
  const marginPct = marginCents !== null ? Math.round((marginCents / o.priceCents!) * 1000) / 10 : null
  const note = !priced ? 'ainda sem venda (teste ou não pago)' : missingDays.length ? `sem câmbio de ${missingDays.join(', ')}` : !o.costs.length ? 'sem gasto de IA registrado' : ''
  return { ...o, costUsd, costCents, marginCents, marginPct, missingDays, note }
}

/** Totais de um período (só as vendas pagas; custo de teste aparece à parte, como gasto sem receita). */
export function totals(rows: MarginRow[]) {
  const sold = rows.filter(r => r.priceCents !== null && r.priceCents > 0)
  const revenueCents = sold.reduce((a, r) => a + r.priceCents!, 0)
  const complete = sold.every(r => r.costCents !== null)
  const costCents = complete ? sold.reduce((a, r) => a + (r.costCents ?? 0), 0) : null
  const unsoldUsd = r2(rows.filter(r => !sold.includes(r)).reduce((a, r) => a + r.costUsd, 0))
  return {
    sales: sold.length, revenueCents, costCents, costUsd: r2(sold.reduce((a, r) => a + r.costUsd, 0)),
    marginCents: costCents !== null ? revenueCents - costCents : null,
    marginPct: costCents !== null && revenueCents ? Math.round(((revenueCents - costCents) / revenueCents) * 1000) / 10 : null,
    unsoldUsd,
  }
}

/** Gasto do livro que conta como custo: pelo cobrado, ou pelo estimado enquanto não se sabe (falhou = não cobrado; conciliado = só o cobrado). */
export function spendUsd(row: { state: string; charged_usd: number | string | null; estimated_usd: number | string }): number {
  if (row.state === 'falhou') return 0
  if (row.state === 'conciliado') return Number(row.charged_usd) || 0
  const charged = row.charged_usd === null ? null : Number(row.charged_usd)
  return charged !== null && Number.isFinite(charged) ? charged : Number(row.estimated_usd) || 0
}

// ─────────────── Dólar oficial (PTAX venda, Banco Central — grátis, sem chave) ───────────────
const mdy = (day: string) => { const [y, m, d] = day.split('-'); return `${m}-${d}-${y}` }
/** Período que cobre os dias pedidos (com 7 dias antes do primeiro: fim de semana e feriado usam o último dia útil). */
export function ptaxUrl(days: string[]): string | null {
  const ok = days.filter(isDay).sort()
  if (!ok.length) return null
  const first = new Date(`${ok[0]}T12:00:00Z`); first.setUTCDate(first.getUTCDate() - 7)
  const from = first.toISOString().slice(0, 10), to = ok[ok.length - 1]
  return `https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@dataInicial='${mdy(from)}'&@dataFinalCotacao='${mdy(to)}'&$format=json&$select=cotacaoVenda,dataHoraCotacao`
}

/** Resposta do Banco Central → dólar de cada dia pedido (o do próprio dia, ou o último dia útil antes dele). */
export function ratesFromPtax(json: unknown, days: string[]): Record<string, number> {
  const vals = ((json as { value?: unknown[] })?.value ?? []).flatMap(v => {
    const o = v as { cotacaoVenda?: unknown; dataHoraCotacao?: unknown }
    const rate = Number(o.cotacaoVenda), day = String(o.dataHoraCotacao ?? '').slice(0, 10)
    return Number.isFinite(rate) && rate > 0 && rate < 100 && isDay(day) ? [{ day, rate }] : []
  }).sort((a, b) => a.day.localeCompare(b.day))
  const out: Record<string, number> = {}
  for (const d of days.filter(isDay)) {
    const prev = vals.filter(v => v.day <= d).pop()
    if (prev && (Date.parse(d) - Date.parse(prev.day)) / 86400_000 <= 7) out[d] = prev.rate
  }
  return out
}

/** Correção à mão do dono: um dia, um valor plausível de dólar em reais. */
export function validRate(day: unknown, rate: unknown): { day: string; rate: number } | null {
  const r = Number(rate)
  return isDay(day) && Number.isFinite(r) && r >= 1 && r <= 20 ? { day, rate: Math.round(r * 10000) / 10000 } : null
}
