// Visão geral do dono (fase 1, 06/12): o funil da apresentação (começou → briefing → pagou → produção → entregue), a
// conversão entre etapas, a receita do mês (pagamentos reais) e os prazos que pedem atenção. Dados do CRM.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { brl, deadlineState, isPaidStage, revisionState, viewStage } from '../../../lib/presentationFlow'
import { STEP_INFO } from '../../../lib/motionProduction'
import { DUE_COLOR, DUE_TEXT, eventLine, nameOf, type Req, usePresentationData } from './data'
import RequestDrawer from './RequestDrawer'
import MarginPanel from './MarginPanel'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const rowBtn: React.CSSProperties = { width: '100%', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2px 8px', padding: '9px 0', border: 'none', borderTop: `1px solid ${BORDER}`, background: 'transparent', color: 'white', cursor: 'pointer', textAlign: 'left' }
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—')

export default function OwnerHomePage() {
  const data = usePresentationData()
  const { requests, events, error } = data
  const [open, setOpen] = useState<Req | null>(null)
  const navigate = useNavigate()
  const rs = requests ?? []
  const started = rs.length, briefed = rs.filter(r => ['briefing_done', 'paid', 'in_production', 'delivered'].includes(viewStage(r.status)) || !!r.paid_at).length, paid = rs.filter(r => isPaidStage(r.status) || !!r.paid_at).length, delivered = rs.filter(r => r.status === 'delivered').length
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()
  const revenue = rs.filter(r => r.paid_at && new Date(r.paid_at).getTime() >= monthStart).reduce((a, r) => a + (r.price_cents ?? 0), 0)
  const now = new Date()
  const alerts = rs.map(r => ({ r, d: deadlineState(r.due_at ? new Date(r.due_at) : null, now, r.status) })).filter(x => x.d === 'late' || x.d === 'today' || x.d === 'soon')
    .sort((a, b) => new Date(a.r.due_at!).getTime() - new Date(b.r.due_at!).getTime())
  const stuck = rs.filter(r => viewStage(r.status) === 'briefing_done' && Date.now() - new Date(r.updated_at).getTime() > 86400_000)
  const byId = new Map(rs.map(r => [r.id, r]))
  const waiting = rs.filter(r => (r.status === 'in_production' && r.production_step && STEP_INFO[r.production_step].owner) || revisionState(r) === 'open')

  const stat = (label: string, value: string | number, sub?: string, color = 'white') => (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '18px 20px' }}>
      <div style={{ fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>{label}</div>
      <div className="ow-stat-v" style={{ fontFamily: D, fontSize: '2rem', fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: MUTED, marginTop: 8 }}>{sub}</div>}
    </div>
  )
  return (
    <div className="ow-page" style={{ maxWidth: 1200, margin: '0 auto' }}>
      <h1 className="ow-h1" style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', marginBottom: 4 }}>Visão geral</h1>
      <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 22 }}>Apresentações comerciais em vídeo: quem começou, quem pagou, o que vence e quanto entrou no mês.</p>
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 13, marginBottom: 14 }}>{error}</div>}
      {!requests ? <div style={{ color: MUTED, fontSize: 13 }}>Carregando…</div> : (
        <>
          <div className="ow-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 14 }}>
            {stat('Receita do mês', brl(revenue), 'Pagamentos confirmados no Stripe', ORANGE)}
            {stat('Começaram', started, 'Contatos com pedido iniciado')}
            {stat('Briefing completo', briefed, `${pct(briefed, started)} de quem começou`)}
            {stat('Pagaram', paid, `${pct(paid, briefed)} de quem completou o briefing`, '#4ade80')}
            {stat('Entregues', delivered, `${pct(delivered, paid)} dos pagos`, '#A78BFA')}
          </div>
          <MarginPanel />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 14 }}>
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: 'white', marginBottom: 10 }}>🎬 Esperando você</div>
              {waiting.length === 0 ? <div style={{ fontSize: 13, color: MUTED, marginBottom: 16 }}>Nenhum storyboard, vídeo final ou revisão esperando você.</div> : <div style={{ marginBottom: 16 }}>{waiting.map(r => (
                <button key={r.id} onClick={() => setOpen(r)} style={{ ...rowBtn, fontSize: 13 }}>
                  <span>{nameOf(r)}</span><span style={{ color: revisionState(r) === 'open' ? '#FBBF24' : ORANGE, fontWeight: 800 }}>{revisionState(r) === 'open' ? '✏️ Revisão pedida' : STEP_INFO[r.production_step!].label} →</span>
                </button>))}</div>}
              <div style={{ fontSize: 13, fontWeight: 800, color: 'white', marginBottom: 10 }}>⏱ Prazos que pedem atenção</div>
              {alerts.length === 0 ? <div style={{ fontSize: 13, color: MUTED }}>Nenhum prazo perto de vencer.</div> : alerts.map(({ r, d }) => (
                <button key={r.id} onClick={() => setOpen(r)} style={{ ...rowBtn, fontSize: 13 }}>
                  <span>{nameOf(r)}</span><span style={{ color: DUE_COLOR[d], fontWeight: 800 }}>{DUE_TEXT[d]} · {new Date(r.due_at!).toLocaleDateString('pt-BR')}</span>
                </button>))}
              <div style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: '16px 0 10px' }}>💬 Briefing pronto, sem pagar há mais de 1 dia</div>
              {stuck.length === 0 ? <div style={{ fontSize: 13, color: MUTED }}>Ninguém parado no pagamento.</div> : stuck.map(r => (
                <button key={r.id} onClick={() => setOpen(r)} style={{ ...rowBtn, fontSize: 13 }}>
                  <span>{nameOf(r)}</span><span style={{ color: '#FBBF24' }}>chamar no WhatsApp →</span>
                </button>))}
            </div>
            <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: 'white' }}>Últimos movimentos</span>
                <button onClick={() => navigate('/owner/crm')} style={{ background: 'none', border: 'none', color: ORANGE, fontWeight: 700, cursor: 'pointer', fontSize: 12.5 }}>abrir CRM →</button>
              </div>
              {events.length === 0 ? <div style={{ fontSize: 13, color: MUTED }}>Nada ainda.</div> : events.slice(0, 12).map(e => {
                const r = byId.get(e.request_id)
                return (
                  <button key={e.id} onClick={() => r && setOpen(r)} style={{ ...rowBtn, padding: '8px 0', fontSize: 12.5 }}>
                    <span><b>{r ? nameOf(r) : '—'}</b> · {eventLine(e)}</span>
                    <span style={{ color: MUTED, whiteSpace: 'nowrap' }}>{new Date(e.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                  </button>)
              })}
            </div>
          </div>
        </>
      )}
      {open && <RequestDrawer r={(requests ?? []).find(x => x.id === open.id) ?? open} data={data} onClose={() => setOpen(null)} />}
    </div>
  )
}
