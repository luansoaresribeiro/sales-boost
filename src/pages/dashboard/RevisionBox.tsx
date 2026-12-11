// Revisão do vídeo pelo cliente (dono, 07/12 (2)): 1 rodada incluída — ajustes de texto, cor ou troca de imagem —,
// entregue em até 2 dias úteis. Mudar o roteiro é pedido novo. Aparece depois da entrega, em "Minha apresentação".
import { useState } from 'react'
import { REVISION_RULE, revisionState, validateRevision } from '../../lib/presentationFlow'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string

const TX = {
  pt: { q: 'Precisa de um ajuste?', ask: 'Pedir revisão', ph: 'O que você quer ajustar? Ex.: trocar o telefone no final para (21) 9…, deixar o logo maior, usar o azul da marca.', sending: 'Enviando…', open: (d: string) => `Revisão pedida — entregamos até ${d}.`, done: 'Revisão entregue. O vídeo acima já é a versão final.', fail: 'Não consegui enviar. Tente de novo.' },
  en: { q: 'Need an adjustment?', ask: 'Request revision', ph: 'What should we adjust? E.g. change the phone number at the end, make the logo bigger, use the brand blue.', sending: 'Sending…', open: (d: string) => `Revision requested — we deliver by ${d}.`, done: 'Revision delivered. The video above is the final version.', fail: 'Could not send. Please try again.' },
}

export interface RevReq { id?: string; status: string; revision_requested_at?: string | null; revision_text?: string | null; revision_due_at?: string | null; revision_delivered_at?: string | null }

export default function RevisionBox({ req, lang, token, onChange }: { req: RevReq; lang: 'pt' | 'en'; token: string; onChange: () => void }) {
  const tx = TX[lang]
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const st = revisionState(req)
  const send = async () => {
    const v = validateRevision(text)
    if (!v.text) { setMsg(lang === 'en' ? 'Describe the adjustment (at least 10 letters).' : v.error!); return }
    setBusy(true); setMsg('')
    const r = await fetch(`${SUPABASE_URL}/functions/v1/presentation-request`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'revise', id: req.id, text: v.text }) }).catch(() => null)
    setBusy(false)
    if (!r?.ok) { setMsg(tx.fail); return }
    onChange()
  }
  const box: React.CSSProperties = { marginTop: 16, padding: 14, borderRadius: 12, border: `1px solid ${BORDER}` }
  if (st === 'done') return <div style={{ ...box, color: '#4ade80', fontSize: 13.5 }}>✓ {tx.done}</div>
  if (st === 'open') return (
    <div style={{ ...box, borderColor: 'rgba(251,191,36,0.45)' }}>
      <div style={{ color: '#FBBF24', fontWeight: 800, fontSize: 13.5 }}>✏️ {tx.open(req.revision_due_at ? new Date(req.revision_due_at).toLocaleDateString(lang === 'en' ? 'en-US' : 'pt-BR') : '—')}</div>
      <div style={{ color: 'white', fontSize: 13.5, whiteSpace: 'pre-wrap', marginTop: 6 }}>{req.revision_text}</div>
    </div>)
  return (
    <div style={box}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ color: 'white', fontWeight: 800, fontSize: 14 }}>{tx.q}</span>
        {!open && <button onClick={() => setOpen(true)} style={{ padding: '9px 14px', borderRadius: 9, border: `1px solid ${ORANGE}`, background: 'transparent', color: ORANGE, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>{tx.ask}</button>}
      </div>
      <div style={{ color: MUTED, fontSize: 12.5, marginTop: 6 }}>{REVISION_RULE[lang]}</div>
      {open && (
        <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={4} maxLength={1500} placeholder={tx.ph} aria-label={tx.ask}
            style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.04)', border: `1px solid ${BORDER}`, borderRadius: 9, color: 'white', padding: 10, fontSize: 14, fontFamily: 'inherit' }} />
          {msg && <div role="alert" style={{ color: '#FBBF24', fontSize: 12.5 }}>{msg}</div>}
          <button disabled={busy} onClick={() => void send()} style={{ justifySelf: 'start', padding: '11px 16px', borderRadius: 10, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 14, cursor: busy ? 'default' : 'pointer' }}>{busy ? tx.sending : tx.ask}</button>
        </div>)}
    </div>
  )
}
