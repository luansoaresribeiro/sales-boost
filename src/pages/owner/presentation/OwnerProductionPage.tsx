// Produção (dono, 06/12 → 07/12): o controle de como cada vídeo está sendo criado. No topo, o que espera você (storyboard e
// aprovação final) e os créditos do Higgsfield usados contra a verba do piloto. Depois, a fila dos pagos pelo prazo (5 dias
// úteis), cada um com o passo atual da linha de produção e os créditos gastos. Clique abre a ficha com a linha de produção
// completa (passos + cada pedido ao Higgsfield).
import { useState } from 'react'
import { creditsOf, PILOT_CREDITS, STEP_INFO } from '../../../lib/motionProduction'
import { revisionState, money, businessDaysLeft, deadlineState, PACKAGES, STAGE_LABEL, viewStage } from '../../../lib/presentationFlow'
import { DUE_COLOR, DUE_TEXT, nameOf, type Req, usePresentationData } from './data'
import RequestDrawer from './RequestDrawer'
import TourProduction from './TourProduction'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const chip = (text: string, color: string, solid = false): React.ReactNode => (
  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 99, fontWeight: 800, whiteSpace: 'nowrap', border: `1px solid ${color}`, color: solid ? '#000' : color, background: solid ? color : 'transparent' }}>{text}</span>
)

export default function OwnerProductionPage() {
  const data = usePresentationData()
  const { requests, jobs, error } = data
  const [open, setOpen] = useState<Req | null>(null)
  const now = new Date()
  // Revisão aberta volta para a fila, com o prazo da revisão (2 dias úteis).
  const dueOf = (r: Req) => (revisionState(r) === 'open' ? r.revision_due_at : r.due_at) ?? r.updated_at
  const queue = (requests ?? []).filter(r => ['paid', 'in_production'].includes(viewStage(r.status)) || revisionState(r) === 'open')
    .sort((a, b) => new Date(dueOf(a)).getTime() - new Date(dueOf(b)).getTime())
  const waiting = queue.filter(r => r.production_step && STEP_INFO[r.production_step].owner)
  const done = (requests ?? []).filter(r => r.status === 'delivered' && revisionState(r) !== 'open').slice(0, 10)
  const used = creditsOf(jobs)
  const jobsOf = (id: string) => jobs.filter(j => j.request_id === id)

  const card = (r: Req) => {
    const rev = revisionState(r) === 'open'
    const dueAt = rev ? r.revision_due_at ?? null : r.due_at
    const due = deadlineState(dueAt ? new Date(dueAt) : null, now, rev ? 'in_production' : r.status)
    const left = dueAt ? businessDaysLeft(new Date(dueAt), now) : null
    const step = r.production_step
    const js = jobsOf(r.id)
    return (
      <button key={r.id} onClick={() => setOpen(r)} style={{ width: '100%', display: 'block', textAlign: 'left', background: CARD, border: `1px solid ${due === 'late' || due === 'today' ? DUE_COLOR[due] : BORDER}`, borderRadius: 12, padding: '13px 15px', marginBottom: 8, cursor: 'pointer', color: 'white' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '4px 12px', flexWrap: 'wrap', alignItems: 'baseline' }}>
          <span style={{ fontWeight: 800, fontSize: 14.5 }}>{nameOf(r)}</span>
          <span style={{ fontSize: 12.5, fontWeight: 800, color: DUE_COLOR[due] }}>
            {dueAt ? `${DUE_TEXT[due]} · ${new Date(dueAt).toLocaleDateString('pt-BR')}${left !== null && left > 0 ? ` (${left} d.u.)` : ''}` : 'sem prazo'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8, alignItems: 'center' }}>
          {rev ? chip('✏️ Revisão pedida', '#FBBF24', true) : step ? chip(`${STEP_INFO[step].owner ? '⏳ ' : ''}${STEP_INFO[step].label}`, STEP_INFO[step].owner ? ORANGE : '#A78BFA', STEP_INFO[step].owner) : chip(viewStage(r.status) === 'paid' ? 'Pago · não começou' : STAGE_LABEL[viewStage(r.status)].pt, MUTED)}
          {r.package && <span style={{ fontSize: 12, color: MUTED }}>{PACKAGES[r.package].seconds} s · {r.price_cents ? money(r.price_cents, r.currency ?? 'brl') : ''}</span>}
          <span style={{ fontSize: 12, color: MUTED, marginLeft: 'auto' }}>{creditsOf(js)} créditos · {js.length} {js.length === 1 ? 'pedido' : 'pedidos'}</span>
        </div>
      </button>)
  }

  const stat = (label: string, value: string | number, sub: string, color = 'white') => (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: '14px 16px' }}>
      <div style={{ fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>{label}</div>
      <div className="ow-stat-v" style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11.5, color: MUTED, marginTop: 6 }}>{sub}</div>
    </div>
  )

  return (
    <div className="ow-page" style={{ maxWidth: 1100, margin: '0 auto' }}>
      <h1 className="ow-h1" style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', marginBottom: 4 }}>Produção</h1>
      <p style={{ color: MUTED, fontSize: 13.5, marginBottom: 16 }}>Como cada vídeo está sendo criado: o passo atual, o que espera você e cada pedido ao Higgsfield com o crédito gasto.</p>
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      {!requests ? <div style={{ color: MUTED, fontSize: 13 }}>Carregando…</div> : (
        <>
          <div className="ow-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 18 }}>
            {stat('Créditos usados', `${used} / ${PILOT_CREDITS}`, 'Higgsfield, verba do piloto', used > PILOT_CREDITS ? '#f87171' : ORANGE)}
            {stat('Na fila', queue.length, 'Pagos ainda não entregues + revisões')}
            {stat('Esperando você', waiting.length, 'Storyboard ou vídeo final', waiting.length ? ORANGE : 'white')}
          </div>

          {waiting.length > 0 && (
            <section style={{ marginBottom: 18 }}>
              <h2 style={{ fontSize: 13, fontWeight: 800, color: ORANGE, margin: '0 0 8px' }}>⏳ Esperando a sua aprovação</h2>
              {waiting.map(card)}
            </section>)}

          <section>
            <h2 style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: '0 0 8px' }}>Fila, do prazo mais curto ao mais longo</h2>
            {queue.length === 0 ? <div style={{ color: MUTED, fontSize: 13, marginBottom: 20 }}>Nenhum vídeo na fila.</div> : queue.length === waiting.length ? <div style={{ color: MUTED, fontSize: 13 }}>Só o que espera você, acima.</div> : queue.filter(r => !waiting.includes(r)).map(card)}
          </section>

          {done.length > 0 && (
            <section style={{ marginTop: 22 }}>
              <h2 style={{ fontSize: 13, fontWeight: 800, color: 'white', margin: '0 0 8px' }}>Entregues recentemente</h2>
              {done.map(r => (
                <button key={r.id} onClick={() => setOpen(r)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2px 10px', padding: '9px 0', border: 'none', borderTop: `1px solid ${BORDER}`, background: 'transparent', color: 'white', cursor: 'pointer', fontSize: 13, textAlign: 'left' }}>
                  <span>{nameOf(r)}</span><span style={{ color: MUTED }}>{creditsOf(jobsOf(r.id))} créditos · {r.delivered_at ? new Date(r.delivered_at).toLocaleDateString('pt-BR') : ''}</span>
                </button>))}
            </section>)}
        </>
      )}
      <TourProduction />
      {open && <RequestDrawer r={(requests ?? []).find(x => x.id === open.id) ?? open} data={data} onClose={() => setOpen(null)} />}
    </div>
  )
}
