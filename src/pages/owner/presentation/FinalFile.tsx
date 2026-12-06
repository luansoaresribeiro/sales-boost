// Arquivo final do vídeo (dono, 07/12): o dono envia o arquivo ORIGINAL (MP4/MOV, até 50 MB) para o cofre privado,
// assiste aqui mesmo e só então aprova e entrega. O cliente baixa o mesmo arquivo, byte por byte (sem recompressão).
import { useState } from 'react'
import { DELIVERY_MAX_BYTES, deliveryFileProblem, deliveryInfo } from '../../../lib/presentationFlow'
import type { PresentationData, Req } from './data'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.08)'

/** Lê largura, altura e duração do próprio arquivo, no navegador (nada é recomprimido). */
function readMeta(file: File): Promise<{ width?: number; height?: number; duration?: number }> {
  return new Promise(resolve => {
    const v = document.createElement('video'); const url = URL.createObjectURL(file)
    const done = (m: { width?: number; height?: number; duration?: number }) => { URL.revokeObjectURL(url); resolve(m) }
    v.preload = 'metadata'; v.muted = true
    v.onloadedmetadata = () => done({ width: v.videoWidth || undefined, height: v.videoHeight || undefined, duration: Number.isFinite(v.duration) ? v.duration : undefined })
    v.onerror = () => done({})
    setTimeout(() => done({}), 8000)
    v.src = url
  })
}

export default function FinalFile({ r, data, editable }: { r: Req; data: PresentationData; editable: boolean }) {
  const [pct, setPct] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const pick = async (file: File | undefined) => {
    if (!file) return
    const bad = deliveryFileProblem(file.type, file.size)
    if (bad) { setMsg(bad); return }
    setMsg(''); setPct(0)
    const meta = await readMeta(file)
    const ok = await data.uploadFinal(r.id, file, meta, p => setPct(p))
    setPct(null); setMsg(ok ? 'Arquivo enviado. Assista abaixo antes de aprovar.' : '')
  }
  const info = deliveryInfo(r.video_bytes ?? null, r.video_meta ?? null)
  return (
    <div style={{ padding: 12, borderRadius: 10, border: `1px solid ${BORDER}`, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <span style={{ fontSize: 12.5, fontWeight: 800, color: 'white' }}>📦 Arquivo final</span>
        {info && <span style={{ fontSize: 12, color: MUTED }}>{info}</span>}
      </div>
      {r.video_play_url
        ? <video key={r.video_path ?? ''} src={r.video_play_url} controls playsInline preload="metadata" style={{ width: '100%', maxHeight: 420, borderRadius: 10, background: '#000' }} />
        : <div style={{ fontSize: 12.5, color: MUTED }}>Envie o arquivo original que saiu do Higgsfield (MP4 ou MOV, até {DELIVERY_MAX_BYTES / 1048576} MB). O cliente baixa exatamente este arquivo, sem perder qualidade.</div>}
      {pct !== null && (
        <div aria-label="Enviando" style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <div style={{ width: `${Math.round(pct * 100)}%`, height: '100%', background: ORANGE, transition: 'width .2s' }} />
        </div>)}
      {msg && <div role="status" style={{ fontSize: 12.5, color: msg.startsWith('Arquivo enviado') ? '#4ade80' : '#FBBF24' }}>{msg}</div>}
      {editable && (
        <label style={{ justifySelf: 'start', padding: '8px 12px', borderRadius: 9, border: `1px dashed ${ORANGE}`, color: ORANGE, fontWeight: 800, fontSize: 12.5, cursor: pct !== null ? 'default' : 'pointer', opacity: pct !== null ? 0.5 : 1 }}>
          {r.video_path ? 'Trocar arquivo' : '⬆ Enviar arquivo final'}
          <input type="file" accept="video/mp4,video/quicktime" disabled={pct !== null} onChange={e => { void pick(e.target.files?.[0]); e.target.value = '' }} style={{ display: 'none' }} />
        </label>)}
    </div>
  )
}
