// Margem por vídeo — só o DONO (dono, 10/12 (19)). Para um mês: cada venda (vídeo da empresa/produto/comercial e passeio
// pelo espaço) com preço pago, custo de IA ligado ao pedido e margem; o dólar é o oficial do dia do gasto (PTAX venda do
// Banco Central, guardado em usd_brl_rates) ou o corrigido pelo dono. Gasto sem pedido (testes, benchmark) aparece à parte.
// actions: list {month?: 'YYYY-MM'} · set_rate {day, rate}
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { type CostItem, type MarginInput, marginOf, ptaxUrl, ratesFromPtax, spendUsd, totals, validRate } from '../_shared/orderMargin.ts'
import { videoType } from '../_shared/videoTypes.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const dayOf = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3600_000).toISOString().slice(0, 10) // horário de Brasília
// deno-lint-ignore no-explicit-any
type Admin = any

async function rates(admin: Admin, days: string[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {}
  if (!days.length) return out
  const { data } = await admin.from('usd_brl_rates').select('day, rate').in('day', days)
  for (const r of (data ?? []) as { day: string; rate: number }[]) out[r.day] = Number(r.rate)
  const today = dayOf(new Date().toISOString())
  const missing = days.filter(d => !out[d] && d <= today)
  const url = ptaxUrl(missing)
  if (url) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (res.ok) {
        const got = ratesFromPtax(await res.json(), missing)
        const rows = Object.entries(got).map(([day, rate]) => ({ day, rate, source: 'ptax' }))
        // Dia de hoje só entra depois do fechamento (a PTAX do dia pode não ter saído): guarda só dias passados.
        const keep = rows.filter(r => r.day < today)
        if (keep.length) await admin.from('usd_brl_rates').upsert(keep, { onConflict: 'day', ignoreDuplicates: true })
        Object.assign(out, got)
      }
    } catch { /* sem câmbio: a margem fica "sem câmbio", nunca inventada */ }
  }
  return out
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const auth = req.headers.get('Authorization')
    if (!auth) return json({ error: 'Unauthorized' }, 401)
    const url = Deno.env.get('SUPABASE_URL')!
    const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Unauthorized' }, 401)
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: role } = await admin.from('user_roles').select('role').eq('email', user.email!).maybeSingle()
    if (role?.role !== 'owner') return json({ error: 'Forbidden' }, 403)
    const body = await req.json().catch(() => ({}))

    if (body.action === 'set_rate') {
      const v = validRate(body.day, body.rate)
      if (!v) return json({ error: 'Dia ou valor do dólar inválido (entre R$ 1 e R$ 20).' }, 400)
      const { error } = await admin.from('usd_brl_rates').upsert({ day: v.day, rate: v.rate, source: 'dono', fetched_at: new Date().toISOString() }, { onConflict: 'day' })
      if (error) throw error
      return json({ ok: true })
    }

    const month = typeof body.month === 'string' && /^\d{4}-\d{2}$/.test(body.month) ? body.month : dayOf(new Date().toISOString()).slice(0, 7)
    const [y, m] = month.split('-').map(Number)
    const from = new Date(Date.UTC(y, m - 1, 1, 3)).toISOString(), to = new Date(Date.UTC(y, m, 1, 3)).toISOString()

    // Gasto de IA do mês (livro do Higgsfield): por pedido, e o que não tem pedido (testes e benchmark).
    const { data: spend } = await admin.from('api_spend').select('order_id, day, state, estimated_usd, charged_usd, purpose').gte('created_at', from).lt('created_at', to)
    const byOrder = new Map<string, CostItem[]>()
    const unlinked: CostItem[] = []
    for (const s of (spend ?? []) as { order_id: string | null; day: string; state: string; estimated_usd: number; charged_usd: number | null }[]) {
      const usd = spendUsd(s)
      if (!s.order_id) { unlinked.push({ usd, day: s.day }); continue }
      byOrder.set(s.order_id, [...(byOrder.get(s.order_id) ?? []), { usd, day: s.day }])
    }

    // Vídeos: pagos no mês, ou com gasto no mês.
    const ids = [...byOrder.keys()]
    const { data: paid } = await admin.from('presentation_requests').select('id, answers, contact_name, package, price_cents, currency, paid_at, cancelled_at, companies(business_name)').gte('paid_at', from).lt('paid_at', to)
    const { data: withCost } = ids.length ? await admin.from('presentation_requests').select('id, answers, contact_name, package, price_cents, currency, paid_at, cancelled_at, companies(business_name)').in('id', ids) : { data: [] }
    const reqs = new Map<string, Record<string, unknown>>()
    for (const r of [...(paid ?? []), ...(withCost ?? [])] as Record<string, unknown>[]) reqs.set(String(r.id), r)
    const inputs: MarginInput[] = []
    for (const r of reqs.values()) {
      const a = (r.answers ?? {}) as Record<string, unknown>
      const t = videoType(a.video_type)
      const name = String(a.business_name ?? (r.companies as { business_name?: string } | null)?.business_name ?? r.contact_name ?? '—')
      const sold = r.paid_at && !r.cancelled_at
      inputs.push({ kind: 'video', id: String(r.id), label: `${name} · ${t ? t.name.pt : 'vídeo'}${r.package ? ` · ${r.package} s` : ''}`, paidAt: (r.paid_at as string) ?? null, priceCents: sold ? Number(r.price_cents) || null : null, currency: r.currency === 'usd' ? 'usd' : 'brl', costs: byOrder.get(String(r.id)) ?? [] })
      byOrder.delete(String(r.id))
    }

    // Passeios: o motor do tour grava o custo em cada parte (video_tours.cost_usd); somados por passeio produzido no mês.
    const { data: tours } = await admin.from('tour_projects').select('id, parts, is_test, producing_at, companies(business_name)').gte('producing_at', from).lt('producing_at', to)
    for (const t of (tours ?? []) as { id: string; parts: { video_tour_id: string }[] | null; is_test: boolean; producing_at: string; companies: { business_name?: string } | null }[]) {
      const partIds = (t.parts ?? []).map(p => p.video_tour_id).filter(Boolean)
      const { data: vts } = partIds.length ? await admin.from('video_tours').select('cost_usd, created_at').in('id', partIds) : { data: [] }
      const costs = [...((vts ?? []) as { cost_usd: number | null; created_at: string }[]).map(v => ({ usd: Number(v.cost_usd) || 0, day: dayOf(v.created_at) })), ...(byOrder.get(t.id) ?? [])]
      byOrder.delete(t.id)
      // Venda do passeio (R$ 97) ainda não existe na tela (P3): sem pagamento registrado, fica "sem venda".
      inputs.push({ kind: 'passeio', id: t.id, label: `${t.companies?.business_name ?? '—'} · passeio pelo espaço${t.is_test ? ' (teste)' : ''}`, paidAt: null, priceCents: null, costs })
    }
    for (const items of byOrder.values()) unlinked.push(...items)

    // Dias com câmbio necessário: os de gasto e o dia do pagamento das vendas em dólar (11/12 (25)).
    const usdSaleDays = inputs.filter(i => i.currency === 'usd' && i.priceCents && i.paidAt).map(i => i.paidAt!.slice(0, 10))
    const days = [...new Set([...[...inputs.flatMap(i => i.costs), ...unlinked].filter(c => c.usd > 0).map(c => c.day), ...usdSaleDays])]
    const rateMap = await rates(admin, days)
    const rows = inputs.map(i => marginOf(i, rateMap)).sort((a, b) => (b.paidAt ?? '').localeCompare(a.paidAt ?? ''))
    const { data: manual } = days.length ? await admin.from('usd_brl_rates').select('day, rate, source').in('day', days) : { data: [] }
    const tests = marginOf({ kind: 'video', id: 'testes', label: 'testes', paidAt: null, priceCents: null, costs: unlinked }, rateMap)
    return json({ ok: true, month, rows, totals: { ...totals(rows), unlinkedUsd: tests.costUsd, unlinkedCents: tests.costCents }, rates: rateMap, sources: Object.fromEntries(((manual ?? []) as { day: string; source: string }[]).map(r => [r.day, r.source])) })
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'erro' }, 500)
  }
})
