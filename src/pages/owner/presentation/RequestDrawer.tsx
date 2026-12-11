// Ficha do cliente no CRM (fase 1, 06/12): contato (WhatsApp com mensagem pronta, e-mail), pacote e valor, prazo,
// briefing completo, histórico (etapas, e-mails, pagamento, anotações) e as ações do dono. Pedido pago ganha a linha de
// produção (07/12). No celular ocupa a tela toda.
import { useState } from 'react'
import { ALL_FIELDS } from '../../../lib/presentationForm'
import { money, briefingPercent, deadlineState, isPaidStage, revisionState, ownerCan, PACKAGES, STAGE_LABEL, viewStage } from '../../../lib/presentationFlow'
import { DUE_COLOR, DUE_TEXT, eventLine, nameOf, type PresentationData, type Req, whatsFor } from './data'
import { buildSheet, sheetText } from '../../../lib/clientSheet'
import { deliverySource } from '../../../lib/motionProduction'
import FinalFile from './FinalFile'
import ProductionLine from './ProductionLine'
import EnginePanel from './EnginePanel'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
const fmt = (s: string | null) => (s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—')
const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 8, color: 'white', padding: 10, fontSize: 13, fontFamily: 'inherit' }

export default function RequestDrawer({ r, data, onClose }: { r: Req; data: PresentationData; onClose: () => void }) {
  const { events, setStage, addNote } = data
  const [note, setNote] = useState('')
  const [clientMsg, setClientMsg] = useState(r.owner_note ?? '')
  const [busy, setBusy] = useState(false)
  const st = viewStage(r.status)
  const due = deadlineState(r.due_at ? new Date(r.due_at) : null, new Date(), r.status)
  const wa = whatsFor(r, st)
  const mine = events.filter(e => e.request_id === r.id)
  const run = async (f: () => Promise<boolean>) => { setBusy(true); await f(); setBusy(false) }
  const btn = (label: string, color: string, onClick: () => void, disabled = false) => (
    <button onClick={onClick} disabled={busy || disabled} style={{ padding: '10px 14px', borderRadius: 9, border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 800, fontSize: 13, cursor: busy || disabled ? 'default' : 'pointer', opacity: disabled ? 0.4 : 1 }}>{label}</button>
  )
  return (
    <div role="dialog" aria-modal="true" aria-label={nameOf(r)} style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', justifyContent: 'flex-end' }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)' }} />
      <aside className="ow-drawer" style={{ position: 'relative', width: 'min(600px, 100vw)', height: '100%', overflowY: 'auto', background: '#120D09', borderLeft: `1px solid ${BORDER}`, padding: '22px 22px 60px', boxSizing: 'border-box' }}>
        <button onClick={onClose} aria-label="Fechar" style={{ position: 'absolute', top: 14, right: 14, width: 32, height: 32, borderRadius: 8, border: `1px solid ${BORDER}`, background: 'transparent', color: 'white', cursor: 'pointer' }}>×</button>
        <div style={{ fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{STAGE_LABEL[st].pt}</div>
        <h2 style={{ fontFamily: D, fontSize: 24, fontWeight: 900, color: 'white', margin: '4px 40px 2px 0', overflowWrap: 'anywhere' }}>{nameOf(r)}</h2>
        <div style={{ fontSize: 13, color: MUTED, overflowWrap: 'anywhere' }}>{r.contact_name ?? '—'} · {r.contact_email ?? '—'} · {r.contact_whatsapp ?? '—'}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '14px 0' }}>
          {wa && <a href={wa} target="_blank" rel="noreferrer" style={{ padding: '10px 14px', borderRadius: 9, background: '#25D366', color: '#000', fontWeight: 800, fontSize: 13, textDecoration: 'none' }}>WhatsApp com mensagem pronta</a>}
          {r.contact_email && <a href={`mailto:${r.contact_email}`} style={{ padding: '10px 14px', borderRadius: 9, border: `1px solid ${BORDER}`, color: 'white', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>E-mail</a>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 8, marginBottom: 16 }}>
          {[['Pacote', r.package ? PACKAGES[r.package].name.pt : '—'], ['Valor', r.price_cents ? money(r.price_cents, r.currency ?? 'brl') : '—'], ['Briefing', `${briefingPercent(r.answers, ALL_FIELDS)}%`],
            ['Começou', fmt(r.created_at)], ['Pagou', fmt(r.paid_at)], ['Prazo', r.due_at ? new Date(r.due_at).toLocaleDateString('pt-BR') : '—']].map(([k, v]) => (
            <div key={k} style={{ padding: 10, borderRadius: 9, border: `1px solid ${BORDER}` }}>
              <div style={{ fontSize: 10.5, color: MUTED }}>{k}</div>
              <div style={{ fontSize: 13.5, color: k === 'Prazo' && due !== 'none' ? DUE_COLOR[due] : 'white', fontWeight: 700 }}>{v}{k === 'Prazo' && due !== 'none' ? ` · ${DUE_TEXT[due]}` : ''}</div>
            </div>))}
        </div>

        {revisionState(r) !== 'none' && (
          <div role="status" style={{ padding: 14, borderRadius: 12, marginBottom: 16, border: `1px solid ${revisionState(r) === 'open' ? '#FBBF24' : BORDER}`, background: revisionState(r) === 'open' ? 'rgba(251,191,36,0.07)' : 'transparent' }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: revisionState(r) === 'open' ? '#FBBF24' : '#4ade80' }}>
              {revisionState(r) === 'open' ? `✏️ Revisão pedida · entregar até ${r.revision_due_at ? new Date(r.revision_due_at).toLocaleDateString('pt-BR') : '—'}` : `✅ Revisão entregue em ${fmt(r.revision_delivered_at ?? null)}`}
            </div>
            <div style={{ fontSize: 13, color: 'white', whiteSpace: 'pre-wrap', marginTop: 6 }}>{r.revision_text}</div>
            {revisionState(r) === 'open' && <div style={{ fontSize: 11.5, color: MUTED, marginTop: 6 }}>Incluído: texto, cor ou troca de imagem. Mudar o roteiro é pedido novo.</div>}
          </div>)}

        {isPaidStage(r.status) && <ProductionLine r={r} data={data} />}
        {String(r.answers.video_type ?? '').startsWith('showcase') && <EnginePanel requestId={r.id} />}

        {/* Mensagem para o cliente (dono, 07/12): fica; aparece no balão dos robozinhos, no painel do cliente. */}
        <div style={{ padding: 14, borderRadius: 12, border: `1px solid ${BORDER}`, marginBottom: 16, display: 'grid', gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: 'white' }}>💬 Mensagem para o cliente</div>
          <textarea value={clientMsg} onChange={e => setClientMsg(e.target.value)} rows={2} maxLength={600} placeholder="Aparece no painel dele, no balão dos robozinhos (opcional)" style={field} />
          <button disabled={busy || clientMsg.trim() === (r.owner_note ?? '')} onClick={() => run(() => data.saveClientNote(r.id, clientMsg))} style={{ justifySelf: 'start', padding: '8px 13px', borderRadius: 9, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 12.5, cursor: 'pointer', opacity: clientMsg.trim() === (r.owner_note ?? '') ? 0.5 : 1 }}>Salvar mensagem</button>
        </div>

        {/* Vídeo pronto: vem da produção (agente / "Usar como vídeo final"); aqui só assiste, aprova e entrega. */}
        {(r.video_path || r.pending_video_path || ownerCan(r.status, 'delivered') || r.status === 'delivered' || revisionState(r) === 'open') && (
        <div style={{ padding: 14, borderRadius: 12, border: `1px solid ${BORDER}`, marginBottom: 16, display: 'grid', gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: 'white' }}>🎬 Vídeo</div>
          {(() => {
            // Vídeo final marcado pelo agente (07/12): assiste pelo link do Higgsfield; "Aprovar" copia para o cofre e entrega.
            const myJobs = data.jobs.filter(j => j.request_id === r.id)
            const rev = revisionState(r) === 'open'
            const final = myJobs.find(j => j.is_final && (!rev || (r.revision_requested_at && j.created_at > r.revision_requested_at)))
            const src = rev ? (r.pending_video_path ? 'file' : final ? deliverySource({}, [final]) : null) : deliverySource(r, myJobs)
            const approve = async () => {
              if (src === 'job' && final?.url && !(await data.pickJobAsFinal(r.id, final.id, final.url))) return false
              return rev ? data.revisionDone(r.id, { note: clientMsg }) : setStage(r.id, 'delivered', { note: clientMsg })
            }
            return (<>
              {rev && r.pending_video_path ? <FinalFile r={r} data={data} editable={false} pending />
                : !rev && r.video_path ? <FinalFile r={r} data={data} editable={false} />
                : src === 'job' && final?.url ? <div style={{ display: 'grid', gap: 6 }}><div style={{ fontSize: 12, color: '#4ade80', fontWeight: 700 }}>🎬 Vídeo final pronto pelo agente — assista e aprove</div><video src={final.url} controls playsInline preload="metadata" style={{ width: '100%', maxHeight: 420, borderRadius: 10, background: '#000' }} /></div>
                : <div style={{ fontSize: 12.5, color: MUTED }}>{rev ? 'O vídeo revisado aparece aqui quando a produção terminar.' : 'O vídeo aparece aqui quando a produção terminar. Aí é só assistir e aprovar.'}</div>}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {!rev && ownerCan(r.status, 'delivered') && btn('✓ Aprovar e entregar', '#4ade80', () => { if (confirm('Entregar ao cliente agora? O vídeo aparece na tela dele e sai o e-mail "Seu vídeo está pronto".')) void run(approve) }, !src)}
                {rev && btn('✓ Entregar revisão', '#4ade80', () => { if (confirm('Entregar a revisão agora? O vídeo novo substitui o anterior na tela do cliente e sai o e-mail "Seu vídeo está pronto".')) void run(approve) }, !src)}
              </div>
            </>)
          })()}
          {r.video_url && <a href={r.video_url} target="_blank" rel="noreferrer" style={{ color: ORANGE, fontSize: 13 }}>Ver vídeo entregue</a>}
        </div>)}
        {ownerCan(r.status, 'cancelled') && <div style={{ marginBottom: 16 }}>{btn('Cancelar pedido', '#f87171', () => { if (confirm(r.paid_at ? 'Cancelar este pedido pago? O reembolso é feito à parte, no Stripe.' : 'Cancelar este pedido?')) void run(() => setStage(r.id, 'cancelled', { note: clientMsg })) })}</div>}

        <div style={{ fontSize: 12, fontWeight: 800, color: 'white', marginBottom: 8 }}>Histórico</div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input value={note} onChange={e => setNote(e.target.value)} maxLength={1000} placeholder="Anotação (ex.: liguei, pediu mais fotos…)" style={field} />
          <button onClick={() => run(async () => { const ok = await addNote(r.id, note); if (ok) setNote(''); return ok })} disabled={busy || !note.trim()} style={{ padding: '0 14px', borderRadius: 8, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, cursor: 'pointer' }}>Salvar</button>
        </div>
        {mine.length === 0 ? <div style={{ fontSize: 13, color: MUTED }}>Sem histórico ainda.</div> : mine.map(e => (
          <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', padding: '7px 0', borderTop: `1px solid ${BORDER}`, fontSize: 12.5 }}>
            <span style={{ color: 'white' }}>{eventLine(e)}</span><span style={{ color: MUTED, whiteSpace: 'nowrap' }}>{fmt(e.created_at)}</span>
          </div>))}

        {/* Ficha do cliente (piloto M2): o briefing organizado para o Diretor Criativo, com o que falta. */}
        {st !== 'started' && (() => { const sh = buildSheet(r.answers, r.package ? PACKAGES[r.package].seconds : Number(r.answers.duration) || 60); const txt = sheetText(sh); return (
          <details style={{ margin: '18px 0 0', padding: 12, borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <summary style={{ fontSize: 12.5, fontWeight: 800, color: 'white', cursor: 'pointer' }}>📋 Ficha do cliente (para o Diretor Criativo){sh.missing.length ? <span style={{ color: '#FBBF24', fontWeight: 700 }}> · {sh.missing.length} {sh.missing.length === 1 ? 'aviso' : 'avisos'}</span> : null}</summary>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, color: 'white', fontFamily: 'inherit', margin: '10px 0', lineHeight: 1.5 }}>{txt}</pre>
            <button onClick={() => { void navigator.clipboard?.writeText(txt) }} style={{ padding: '7px 12px', borderRadius: 8, border: `1px solid ${BORDER}`, background: 'transparent', color: ORANGE, fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>Copiar ficha</button>
          </details>) })()}

        <div style={{ fontSize: 12, fontWeight: 800, color: 'white', margin: '18px 0 8px' }}>Briefing</div>
        {ALL_FIELDS.filter(f => r.answers[f.key] !== undefined).map(f => {
          const v = r.answers[f.key]
          return (
            <div key={f.key} style={{ padding: '8px 0', borderTop: `1px solid ${BORDER}` }}>
              <div style={{ fontSize: 11, color: MUTED }}>{f.label.pt}</div>
              {f.type === 'image' || f.type === 'images'
                ? <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>{([] as string[]).concat(v as string | string[]).map(u => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 7 }} /></a>)}</div>
                : <div style={{ fontSize: 13, color: 'white', whiteSpace: 'pre-wrap' }}>{v === true ? 'Sim' : f.options ? ([] as string[]).concat(v as string | string[]).map(x => f.options!.find(o => o.value === x)?.label.pt ?? x).join(' · ') : Array.isArray(v) ? v.join('\n') : String(v)}</div>}
            </div>)
        })}
      </aside>
    </div>
  )
}
