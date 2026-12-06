// Arquivo final do vídeo (dono, 07/12): o dono envia o arquivo ORIGINAL (MP4/MOV, até 50 MB) para o cofre privado,
// assiste aqui mesmo e só então aprova e entrega. O cliente baixa o mesmo arquivo, byte por byte (sem recompressão).
import { useState } from 'react'
import { DELIVERY_MAX_BYTES, deliveryFileProblem, deliveryInfo } from '../../../lib/presentationFlow'
import { type PresentationData, readVideoMeta, type Req } from './data'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'

export default function FinalFile({ r, data, editable, pending = false }: { r: Req; data: PresentationData; editable: boolean; pending?: boolean }) {
  const [pct, setPct] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const pick = async (file: File | undefined) => {
    if (!file) return
    const bad = deliveryFileProblem(file.type, file.size)
    if (bad) { setMsg(bad); return }
    setMsg(''); setPct(0)
    const meta = await readVideoMeta(file)
    const ok = await data.uploadFinal(r.id, file, meta, p => setPct(p))
    setPct(null); setMsg(ok ? 'Arquivo enviado. Assista abaixo antes de aprovar.' : '')
  }
  // Revisão aberta (pending): mostra o arquivo novo, que o cliente só vê quando o dono entregar a revisão.
  const play = pending ? r.pending_play_url : r.video_play_url
  const hasFile = pending ? !!r.pending_video_path : !!r.video_path
  const info = pending ? deliveryInfo(r.pending_video_bytes ?? null, r.pending_video_meta ?? null) : deliveryInfo(r.video_bytes ?? null, r.video_meta ?? null)
  return (
    <div style={{ padding: 12, borderRadius: 10, border: `1px solid ${BORDER}`, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'white' }}>{pending ? '📦 Vídeo revisado' : '📦 Arquivo final'}</span>
        {info && <span style={{ fontSize: 12, color: MUTED }}>{info}</span>}
      </div>
      {play
        ? <video key={(pending ? r.pending_video_path : r.video_path) ?? ''} src={play} controls playsInline preload="metadata" style={{ width: '100%', maxHeight: 420, borderRadius: 10, background: '#000' }} />
        : <div style={{ fontSize: 12.5, color: MUTED }}>Use "Usar como vídeo final" num pedido ao Higgsfield (linha de produção, acima) — ou, se preferir, envie o arquivo (MP4 ou MOV, até {DELIVERY_MAX_BYTES / 1048576} MB). O cliente baixa exatamente este arquivo, sem perder qualidade.</div>}
      {pct !== null && (
        <div aria-label="Enviando" style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <div style={{ width: `${Math.round(pct * 100)}%`, height: '100%', background: ORANGE, transition: 'width .2s' }} />
        </div>)}
      {msg && <div role="status" style={{ fontSize: 12.5, color: msg.startsWith('Arquivo enviado') ? '#4ade80' : '#FBBF24' }}>{msg}</div>}
      {editable && (
        <label style={{ justifySelf: 'start', padding: '8px 12px', borderRadius: 9, border: `1px dashed ${ORANGE}`, color: ORANGE, fontWeight: 800, fontSize: 12.5, cursor: pct !== null ? 'default' : 'pointer', opacity: pct !== null ? 0.5 : 1 }}>
          {hasFile ? 'Trocar arquivo' : pending ? '⬆ Enviar vídeo revisado' : '⬆ Enviar arquivo final'}
          <input type="file" accept="video/mp4,video/quicktime" disabled={pct !== null} onChange={e => { void pick(e.target.files?.[0]); e.target.value = '' }} style={{ display: 'none' }} />
        </label>)}
    </div>
  )
}
