// Produção (fase 1, 06/12): a fila do que já foi pago, ordenada pelo prazo (5 dias úteis depois do pagamento), com alerta
// de cor e os atalhos para iniciar a produção e entregar. A produção em si ainda é feita fora (Higgsfield, com o dono).
import { useState } from 'react'
import { brl, businessDaysLeft, deadlineState, PACKAGES, STAGE_LABEL, viewStage } from '../../../lib/presentationFlow'
import { DUE_COLOR, DUE_TEXT, nameOf, type Req, usePresentationData } from './data'
import RequestDrawer from './RequestDrawer'

const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"

export default function OwnerProductionPage() {
  const { requests, events, error, setStage, addNote } = usePresentationData()
  const [open, setOpen] = useState<Req | null>(null)
  const now = new Date()
  const queue = (requests ?? []).filter(r => ['paid', 'in_production'].includes(viewStage(r.status)))
    .sort((a, b) => new Date(a.due_at ?? a.updated_at).getTime() - new Date(b.due_at ?? b.updated_at).getTime())
  const done = (requests ?? []).filter(r => r.status === 'delivered').slice(0, 10)
  return (
    <div style={{ padding: '28px 24px', maxWidth: 1100, margin: '0 auto' }}>
      <h1 style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', marginBottom: 4 }}>Produção</h1>
      <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 18 }}>Vídeos pagos, do prazo mais curto para o mais longo. Cada vídeo gasta crédito do Higgsfield.</p>
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      {!requests ? <div style={{ color: MUTED, fontSize: 13 }}>Carregando…</div> : queue.length === 0 ? <div style={{ color: MUTED, fontSize: 13, marginBottom: 20 }}>Nenhum vídeo na fila.</div> : queue.map(r => {
        const due = deadlineState(r.due_at ? new Date(r.due_at) : null, now, r.status)
        const left = r.due_at ? businessDaysLeft(new Date(r.due_at), now) : null
        return (
          <button key={r.id} onClick={() => setOpen(r)} style={{ width: '100%', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 12, alignItems: 'center', textAlign: 'left', background: CARD, border: `1px solid ${due === 'late' || due === 'today' ? DUE_COLOR[due] : BORDER}`, borderRadius: 12, padding: '14px 16px', marginBottom: 8, cursor: 'pointer', color: 'white' }}>
            <span>
              <span style={{ fontWeight: 800, fontSize: 14.5 }}>{nameOf(r)}</span>
              <span style={{ color: MUTED, fontSize: 12.5 }}> · {r.package ? `${PACKAGES[r.package].seconds} s` : '—'} · {r.price_cents ? brl(r.price_cents) : ''} · {STAGE_LABEL[viewStage(r.status)].pt}</span>
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: DUE_COLOR[due] }}>
              {r.due_at ? `${DUE_TEXT[due]} · ${new Date(r.due_at).toLocaleDateString('pt-BR')}${left !== null && left > 0 ? ` (${left} d.u.)` : ''}` : 'sem prazo'}
            </span>
          </button>)
      })}
      {done.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: 'white', marginBottom: 8 }}>Entregues recentemente</div>
          {done.map(r => (
            <button key={r.id} onClick={() => setOpen(r)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 0', border: 'none', borderTop: `1px solid ${BORDER}`, background: 'transparent', color: 'white', cursor: 'pointer', fontSize: 13, textAlign: 'left' }}>
              <span>{nameOf(r)}</span><span style={{ color: MUTED }}>{r.delivered_at ? new Date(r.delivered_at).toLocaleDateString('pt-BR') : ''}</span>
            </button>))}
        </div>
      )}
      {open && <RequestDrawer r={(requests ?? []).find(x => x.id === open.id) ?? open} events={events} onClose={() => setOpen(null)} setStage={setStage} addNote={addNote} />}
    </div>
  )
}
