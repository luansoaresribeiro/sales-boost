// CRM (fase 1, 06/12): uma coluna por etapa — Começou · Briefing completo · Pagou · Em produção · Entregue (e Cancelados).
// Cada cartão: empresa, contato, pacote e valor, briefing %, prazo com alerta, origem e o botão do WhatsApp. Clique abre a ficha.
// Celular (07/12): em vez das colunas lado a lado, uma faixa de etapas (com a contagem) e a lista da etapa escolhida.
import { useMemo, useState } from 'react'
import { ALL_FIELDS } from '../../../lib/presentationForm'
import { revisionState, brl, briefingPercent, deadlineState, PACKAGES, PIPELINE, type Stage, STAGE_LABEL, viewStage } from '../../../lib/presentationFlow'
import { STEP_INFO } from '../../../lib/motionProduction'
import { videoType } from '../../../lib/videoTypes'
import { DUE_COLOR, DUE_TEXT, nameOf, type Req, useNarrow, usePresentationData, whatsFor } from './data'
import RequestDrawer from './RequestDrawer'

const ORANGE = '#FF6D29'
const CARD = '#150E08'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const pill: React.CSSProperties = { fontSize: 11, padding: '2px 8px', borderRadius: 99, border: `1px solid ${BORDER}`, color: 'white' }
const COL_COLOR: Partial<Record<Stage, string>> = { started: '#BABABA', briefing_done: '#FBBF24', paid: '#4ade80', in_production: '#A78BFA', delivered: '#60A5FA', cancelled: '#f87171' }

export default function OwnerCrmPage() {
  const data = usePresentationData()
  const { requests, events, error } = data
  const [open, setOpen] = useState<Req | null>(null)
  const narrow = useNarrow()
  const [tab, setTab] = useState<Stage>('started')
  const [q, setQ] = useState('')
  const [showCancelled, setShowCancelled] = useState(false)
  const now = new Date()
  const list = useMemo(() => (requests ?? []).filter(r => {
    if (!q.trim()) return true
    const t = q.toLowerCase()
    return [nameOf(r), r.contact_name, r.contact_email, r.contact_whatsapp].some(x => (x ?? '').toLowerCase().includes(t))
  }), [requests, q])
  const cols: Stage[] = showCancelled ? [...PIPELINE, 'cancelled'] : PIPELINE
  const lastEvent = (id: string) => events.find(e => e.request_id === id)
  const itemsOf = (col: Stage) => list.filter(r => viewStage(r.status) === col)
  const card = (r: Req, col: Stage) => {
    const due = deadlineState(r.due_at ? new Date(r.due_at) : null, now, r.status)
    const wa = whatsFor(r, col)
    const ev = lastEvent(r.id)
    return (
      <div key={r.id} onClick={() => setOpen(r)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') setOpen(r) }}
        style={{ background: CARD, border: `1px solid ${due === 'late' || due === 'today' ? DUE_COLOR[due] : BORDER}`, borderRadius: 11, padding: 12, marginBottom: 8, cursor: 'pointer' }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: 'white', overflowWrap: 'anywhere' }}>{nameOf(r)}</div>
        <div style={{ fontSize: 12, color: MUTED, marginTop: 2, overflowWrap: 'anywhere' }}>{r.contact_name ?? r.contact_email ?? '—'}</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          {r.package && <span style={pill}>{PACKAGES[r.package].seconds} s · {brl(r.price_cents ?? PACKAGES[r.package].cents)}</span>}
          {videoType(r.answers.video_type) && <span style={{ ...pill, color: MUTED }}>{videoType(r.answers.video_type)!.name.pt}</span>}
          {(col === 'started' || col === 'briefing_done') && <span style={{ ...pill, color: MUTED }}>briefing {briefingPercent(r.answers, ALL_FIELDS)}%</span>}
          {col === 'in_production' && r.production_step && <span style={{ ...pill, color: STEP_INFO[r.production_step].owner ? ORANGE : '#A78BFA' }}>{STEP_INFO[r.production_step].label}</span>}
          {revisionState(r) === 'open' && <span style={{ ...pill, color: '#000', background: '#FBBF24', border: 'none', fontWeight: 800 }}>✏️ revisão pedida</span>}
          {due !== 'none' && <span style={{ ...pill, color: '#000', background: DUE_COLOR[due], border: 'none', fontWeight: 800 }}>{DUE_TEXT[due]} · {new Date(r.due_at!).toLocaleDateString('pt-BR')}</span>}
          {r.origin?.utm_source && <span style={{ ...pill, color: MUTED }}>{r.origin.utm_source}</span>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8 }}>
          <span style={{ fontSize: 11, color: MUTED }}>{ev ? new Date(ev.created_at).toLocaleDateString('pt-BR') : new Date(r.updated_at).toLocaleDateString('pt-BR')}</span>
          {wa && <a href={wa} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ fontSize: 12, fontWeight: 800, color: '#25D366', textDecoration: 'none', padding: '4px 0' }}>WhatsApp →</a>}
        </div>
      </div>)
  }

  return (
    <div className="ow-page" style={{ maxWidth: 1500, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <div>
          <h1 className="ow-h1" style={{ fontFamily: D, fontSize: '1.7rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em', margin: 0 }}>CRM</h1>
          <p style={{ color: MUTED, fontSize: 13.5, margin: '4px 0 0' }}>Todo mundo que começou um pedido, em que etapa está e o próximo passo.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: narrow ? '1 1 100%' : undefined }}>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar empresa, nome, e-mail, WhatsApp" aria-label="Buscar" style={{ width: narrow ? '100%' : 280, minWidth: 0, flex: narrow ? 1 : undefined, background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 9, color: 'white', padding: '9px 12px', fontSize: 13 }} />
          <label style={{ fontSize: 12.5, color: MUTED, display: 'flex', gap: 6, alignItems: 'center', whiteSpace: 'nowrap' }}><input type="checkbox" checked={showCancelled} onChange={e => setShowCancelled(e.target.checked)} />Cancelados</label>
        </div>
      </div>
      {error && <div role="alert" style={{ color: '#f87171', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      {!requests ? <div style={{ color: MUTED, fontSize: 13 }}>Carregando…</div> : narrow ? (
        <>
          <div role="tablist" aria-label="Etapas" style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '0 -14px 12px', padding: '0 14px 4px', scrollbarWidth: 'none' }}>
            {cols.map(col => { const on = tab === col, k = itemsOf(col).length; return (
              <button key={col} role="tab" aria-selected={on} onClick={() => setTab(col)} style={{ flex: '0 0 auto', padding: '7px 11px', borderRadius: 99, fontSize: 12.5, fontWeight: 800, cursor: 'pointer', border: `1px solid ${on ? COL_COLOR[col] : BORDER}`, background: on ? 'rgba(255,255,255,0.06)' : 'transparent', color: on ? COL_COLOR[col] : MUTED }}>
                {STAGE_LABEL[col].pt} · {k}
              </button>) })}
          </div>
          {itemsOf(tab).length === 0 ? <div style={{ fontSize: 13, color: MUTED, padding: '10px 2px' }}>Ninguém nesta etapa.</div> : itemsOf(tab).map(r => card(r, tab))}
        </>
      ) : (
        <div style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(240px, 1fr)', gap: 12, overflowX: 'auto', paddingBottom: 12 }}>
          {cols.map(col => {
            const items = itemsOf(col)
            const total = items.reduce((a, r) => a + (r.price_cents ?? 0), 0)
            return (
              <div key={col} style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${BORDER}`, borderRadius: 14, padding: 10, minHeight: 200 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '4px 6px 10px' }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: COL_COLOR[col] }}>● {STAGE_LABEL[col].pt} <span style={{ color: MUTED, fontWeight: 600 }}>({items.length})</span></span>
                  {total > 0 && col !== 'started' && <span style={{ fontSize: 11.5, color: MUTED }}>{brl(total)}</span>}
                </div>
                {items.map(r => card(r, col))}
                {items.length === 0 && <div style={{ fontSize: 12, color: MUTED, padding: '6px' }}>—</div>}
              </div>)
          })}
        </div>
      )}
      <div style={{ fontSize: 12, color: ORANGE, marginTop: 6 }}>Pagar acontece sozinho pelo Stripe. Você move: iniciar produção, entregar e cancelar (na ficha).</div>
      {open && <RequestDrawer r={(requests ?? []).find(x => x.id === open.id) ?? open} data={data} onClose={() => setOpen(null)} />}
    </div>
  )
}
