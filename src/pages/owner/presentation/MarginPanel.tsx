// Margem por vídeo (dono, 10/12 (19)): cada venda do mês com preço, custo de IA e margem; o dólar é o oficial do dia do
// gasto (PTAX do Banco Central) ou o corrigido pelo dono. Dados: função owner-margins. Nunca inventa número.
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../../contexts/AuthContext'
import { brl, money } from '../../../lib/presentationFlow'
import type { MarginRow } from '../../../lib/orderMargin'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const usd = (x: number) => `US$ ${x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
interface Totals { sales: number; revenueCents: number; costCents: number | null; costUsd: number; marginCents: number | null; marginPct: number | null; unsoldUsd: number; unlinkedUsd: number; unlinkedCents: number | null }
interface Data { month: string; rows: MarginRow[]; totals: Totals; rates: Record<string, number>; sources: Record<string, string> }
const shift = (month: string, n: number) => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7) }
const monthPt = (month: string) => { const t = new Date(`${month}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1) }

export default function MarginPanel() {
  const { session } = useAuth()
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [fix, setFix] = useState({ day: '', rate: '' })
  const call = useCallback(async (body: Record<string, unknown>) => {
    if (!session) return null
    const r = await fetch(`${SUPABASE_URL}/functions/v1/owner-margins`, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const d = await r?.json().catch(() => ({})) as Record<string, unknown> | undefined
    if (!r?.ok) { setError(String(d?.error ?? 'Não consegui calcular a margem agora.')); return null }
    setError(''); return d ?? {}
  }, [session])
  const load = useCallback(async () => { const d = await call({ action: 'list', month }); if (d) setData(d as unknown as Data) }, [call, month])
  useEffect(() => { load() }, [load])
  const saveRate = async () => { if (await call({ action: 'set_rate', day: fix.day, rate: Number(fix.rate.replace(',', '.')) })) { setFix({ day: '', rate: '' }); load() } }

  const t = data?.totals
  const box = (label: string, value: string, sub?: string, color = 'white') => (
    <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px' }}>
      <div style={{ fontSize: 10.5, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 900, color, marginTop: 3 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{sub}</div>}
    </div>)
  return (
    <section aria-labelledby="margem-h" style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 18, marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <h2 id="margem-h" style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: 0 }}>💰 Margem por vídeo</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
          <button aria-label="Mês anterior" onClick={() => setMonth(m => shift(m, -1))} style={navBtn}>‹</button>
          <span style={{ minWidth: 120, textAlign: 'center' }}>{monthPt(month)}</span>
          <button aria-label="Próximo mês" onClick={() => setMonth(m => shift(m, 1))} style={navBtn}>›</button>
        </div>
      </div>
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 12.5, marginBottom: 8 }}>{error}</div>}
      {!data ? <div style={{ fontSize: 13, color: MUTED }}>Calculando…</div> : <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, marginBottom: 12 }}>
          {box('Vendas', String(t!.sales), t!.sales ? brl(t!.revenueCents) : 'nenhuma no mês')}
          {box('Custo de IA', t!.costCents !== null ? brl(t!.costCents) : 'sem câmbio', usd(t!.costUsd))}
          {box('Margem', t!.marginCents !== null ? brl(t!.marginCents) : '—', t!.marginPct !== null ? `${t!.marginPct.toLocaleString('pt-BR')}% do que entrou` : undefined, '#4ade80')}
          {box('Testes sem venda', t!.unsoldUsd === 0 && t!.unlinkedCents !== null ? brl(t!.unlinkedCents) : usd(t!.unlinkedUsd + t!.unsoldUsd), `${usd(t!.unlinkedUsd + t!.unsoldUsd)} de IA sem pedido pago`)}
        </div>
        {data.rows.length === 0 ? <div style={{ fontSize: 13, color: MUTED }}>Nenhuma venda nem produção neste mês.</div> : data.rows.map(r => (
          <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2px 10px', padding: '9px 0', borderTop: `1px solid ${BORDER}`, fontSize: 12.5 }}>
            <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}><b>{r.label}</b>{r.note && <span style={{ color: MUTED }}> · {r.note}</span>}</span>
            <span style={{ color: MUTED, whiteSpace: 'nowrap' }}>
              {r.priceUsdCents ? `${money(r.priceUsdCents, 'usd')}${r.priceCents ? ` (${brl(r.priceCents)})` : ''}` : r.priceCents ? brl(r.priceCents) : '—'} · IA {r.costCents !== null ? brl(r.costCents) : usd(r.costUsd)}
              {r.marginCents !== null && <b style={{ color: r.marginCents >= 0 ? '#4ade80' : '#f87171' }}> · {brl(r.marginCents)} ({r.marginPct!.toLocaleString('pt-BR')}%)</b>}
            </span>
          </div>))}
        <div style={{ fontSize: 11.5, color: MUTED, marginTop: 10, lineHeight: 1.5 }}>
          Dólar usado: {Object.keys(data.rates).length ? Object.entries(data.rates).sort().map(([d, v]) => `${dm(d)} R$ ${v.toLocaleString('pt-BR', { maximumFractionDigits: 4 })}${data.sources[d] === 'dono' ? ' (seu)' : ''}`).join(' · ') : 'nenhum gasto com dólar no mês'}. Oficial do Banco Central (PTAX venda) do dia do gasto.
        </div>
        <details style={{ marginTop: 8, fontSize: 12.5 }}>
          <summary style={{ cursor: 'pointer', color: ORANGE, fontWeight: 700 }}>Corrigir o dólar de um dia</summary>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <input type="date" aria-label="Dia" value={fix.day} onChange={e => setFix(f => ({ ...f, day: e.target.value }))} style={inp} />
            <input inputMode="decimal" aria-label="Dólar em reais" placeholder="ex.: 5,62" value={fix.rate} onChange={e => setFix(f => ({ ...f, rate: e.target.value }))} style={{ ...inp, width: 100 }} />
            <button onClick={saveRate} disabled={!fix.day || !fix.rate} style={{ ...navBtn, padding: '6px 12px', color: ORANGE, fontWeight: 700 }}>Salvar</button>
          </div>
        </details>
      </>}
    </section>
  )
}
const navBtn: React.CSSProperties = { background: 'rgba(255,255,255,0.05)', border: `1px solid ${BORDER}`, color: 'white', borderRadius: 8, padding: '4px 10px', cursor: 'pointer', fontSize: 13 }
const inp: React.CSSProperties = { background: '#0E0B0A', border: `1px solid ${BORDER}`, color: 'white', borderRadius: 8, padding: '6px 8px', fontSize: 13 }
