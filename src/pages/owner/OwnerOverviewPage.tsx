// Visão geral do dono (dono, 02/12): a primeira tela do painel no modelo novo — receita do mês (assinaturas + avulsos),
// clientes por plano, o que o Estúdio produziu e o que está pausado/desligado. Dados: owner-companies (overview + flags)
// e api-usage (custo do mês). Custo é em US$ e receita em R$: sem câmbio, a margem não é calculada (nunca inventar número).
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

interface Overview {
  subscribers: number; free: number; manual: number; blocked: number; new_week: number
  revenue_month_cents: number; subscriptions_month_cents: number; addons_month_cents: number
  videos_month: number; creatives_month: number; downloads_month: number
}
const brl = (c: number) => `R$ ${(c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
// Interruptores que importam no modelo novo: o que está desligado de propósito e o que está pausado por problema.
const PAUSES: [string, string][] = [['ai_paused', 'IA pausada (sem crédito na Anthropic)'], ['video_paused', 'Vídeo pausado (sem saldo no Higgsfield)']]
const OFF: [string, string][] = [['content_posts', 'Posts e publicação'], ['meta_enabled', 'Meta / Instagram'], ['apify_enabled', 'Raspagem Apify'], ['telegram_enabled', 'Telegram']]

function Stat({ label, value, sub, color = 'white' }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px' }}>
      <div style={{ fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>{label}</div>
      <div style={{ fontFamily: D, fontSize: '2rem', fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: MUTED, marginTop: 8 }}>{sub}</div>}
    </div>
  )
}

export default function OwnerOverviewPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [ov, setOv] = useState<Overview | null>(null)
  const [flags, setFlags] = useState<Record<string, boolean>>({})
  const [cost, setCost] = useState<number | null>(null)
  // Pedidos de apresentação (06/12): quantos esperam a decisão do dono.
  const [newReqs, setNewReqs] = useState<number | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!session) return
    const h = { Authorization: `Bearer ${session.access_token}` }
    void fetch(`${SUPABASE_URL}/functions/v1/owner-companies`, { headers: h }).then(r => r.json()).then((d: { overview?: Overview; flags?: Record<string, boolean>; error?: string }) => {
      if (d.error || !d.overview) { setErr(d.error ?? 'Não consegui carregar.'); return }
      setOv(d.overview); setFlags(d.flags ?? {})
    }).catch(() => setErr('Não consegui carregar.'))
    void fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'list', status: 'submitted' }) })
      .then(r => r.json()).then((d: { requests?: unknown[] }) => setNewReqs(d.requests?.length ?? null)).catch(() => setNewReqs(null))
    const month = new Date().toISOString().slice(0, 7)
    void fetch(`${SUPABASE_URL}/functions/v1/api-usage`, { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'costs', month }) })
      .then(r => r.json()).then((d: { summary?: { variable?: { total?: number } } }) => setCost(d.summary?.variable?.total ?? null)).catch(() => setCost(null))
  }, [session])

  // Interruptor sem linha no banco = ligado (regra dos feature_flags).
  const isOn = (k: string) => flags[k] !== false
  const pauses = PAUSES.filter(([k]) => flags[k] === true)

  return (
    <div style={{ padding: '28px 24px', maxWidth: 1200, margin: '0 auto' }}>
      <h1 style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', marginBottom: 4 }}>Visão geral</h1>
      <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 22 }}>Este mês: receita, clientes e o que o Estúdio produziu.</p>
      {err && <div role="alert" style={{ color: '#f87171', fontSize: 13, marginBottom: 16 }}>{err}</div>}

      {(newReqs ?? 0) > 0 && (
        <div role="status" style={{ padding: '12px 16px', marginBottom: 18, borderRadius: 12, background: 'rgba(255,109,41,0.12)', border: '1px solid rgba(255,109,41,0.4)', color: 'white', fontSize: 13 }}>
          🎬 {newReqs} {newReqs === 1 ? 'pedido de apresentação esperando' : 'pedidos de apresentação esperando'} a sua decisão — <button onClick={() => navigate('/owner/pedidos')} style={{ background: 'none', border: 'none', color: ORANGE, cursor: 'pointer', fontWeight: 700, padding: 0 }}>ver Pedidos</button>
        </div>
      )}
      {pauses.length > 0 && (
        <div role="status" style={{ padding: '12px 16px', marginBottom: 18, borderRadius: 12, background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.4)', color: 'white', fontSize: 13 }}>
          ⚠️ {pauses.map(([, l]) => l).join(' · ')} — <button onClick={() => navigate('/owner/health')} style={{ background: 'none', border: 'none', color: ORANGE, cursor: 'pointer', fontWeight: 700, padding: 0 }}>ver Saúde</button>
        </div>
      )}

      {!ov ? <div style={{ color: MUTED, fontSize: 13 }}>{err ? '' : 'Carregando…'}</div> : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 14 }}>
            <Stat label="Receita do mês" value={brl(ov.revenue_month_cents)} color={ORANGE} sub={`Assinaturas ${brl(ov.subscriptions_month_cents)} (estimado: assinantes × R$ 199) · avulsos ${brl(ov.addons_month_cents)}`} />
            <Stat label="Custo variável do mês" value={cost == null ? '—' : `US$ ${cost.toFixed(2)}`} sub="IA e vídeo medidos. Margem não calculada (custo em US$, receita em R$)." />
            <Stat label="Assinantes" value={ov.subscribers} color="#4ade80" sub={`${ov.free} grátis · ${ov.manual} liberados à mão · ${ov.blocked} bloqueados`} />
            <Stat label="Contas novas (7 dias)" value={ov.new_week} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 22 }}>
            <Stat label="Vídeos prontos no mês" value={ov.videos_month} color="#A78BFA" sub="Tour + vídeo do cômodo mobiliado" />
            <Stat label="Criativos no mês" value={ov.creatives_month} color="#FBBF24" />
            <Stat label="Baixados no mês" value={ov.downloads_month} sub="Vídeos e criativos que o cliente baixou" />
          </div>
          <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '16px 20px' }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'white', marginBottom: 10 }}>Interruptores</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {OFF.map(([k, l]) => (
                <span key={k} style={{ fontSize: 12, padding: '5px 10px', borderRadius: 99, border: `1px solid ${BORDER}`, color: isOn(k) ? '#4ade80' : MUTED }}>{isOn(k) ? '● ligado' : '○ desligado'} · {l}</span>
              ))}
              {PAUSES.map(([k, l]) => (
                <span key={k} style={{ fontSize: 12, padding: '5px 10px', borderRadius: 99, border: `1px solid ${BORDER}`, color: flags[k] === true ? '#f87171' : '#4ade80' }}>{flags[k] === true ? '⚠ ' + l : '● ' + l.split(' (')[0].replace('pausada', 'funcionando').replace('pausado', 'funcionando')}</span>
              ))}
            </div>
            <div style={{ fontSize: 11.5, color: MUTED, marginTop: 10 }}>Desligados de propósito pela direção de 30/11 (sem apagar). Mudança só com a sua decisão.</div>
          </div>
        </>
      )}
    </div>
  )
}
