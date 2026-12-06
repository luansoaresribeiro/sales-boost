// Celular do hero (dono, 07/12): toca um vídeo de motion graphics feito pela Sales Boost — a prova do que fazemos.
// Arquivo em public/videos (720x1280, ~3 MB, faststart) com capa. Começa mudo (regra dos navegadores para tocar sozinho);
// o botão liga o som. "Reduzir movimento": não toca sozinho, mostra a capa e o botão de tocar.
import { useEffect, useRef, useState } from 'react'
import { L_BG, L_ORANGE, prefersReducedMotion } from './examples'

type Tx = { phoneTag: string; phoneSound: string; phoneMute: string; phonePlay: string }
const SRC = '/videos/salesboost-motion.mp4'
const POSTER = '/videos/salesboost-motion.jpg'

export default function PitchPhone({ tx }: { tx: Tx }) {
  const v = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  const [paused, setPaused] = useState(true)
  useEffect(() => {
    const el = v.current
    if (!el || prefersReducedMotion()) return
    el.muted = true
    void el.play().catch(() => { /* navegador recusou tocar sozinho: fica a capa com o botão */ })
  }, [])
  const toggleSound = () => { const el = v.current; if (!el) return; el.muted = !el.muted; setMuted(el.muted); if (el.paused) void el.play().catch(() => null) }
  const play = () => { const el = v.current; if (el) void el.play().catch(() => null) }
  return (
    <div className="relative">
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '380px', maxWidth: '120vw', height: '480px', background: 'radial-gradient(ellipse,rgba(175,60,0,0.55) 0%,rgba(210,95,0,0.28) 45%,transparent 72%)', pointerEvents: 'none', zIndex: -1 }} />
      <div style={{ width: '234px', height: '468px', borderRadius: '50px', background: '#100600', border: '2.5px solid rgba(255,255,255,0.1)', boxShadow: '0 50px 120px rgba(0,0,0,0.65),inset 0 1px 0 rgba(255,255,255,0.07)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: '3px', borderRadius: '47px', background: L_BG, overflow: 'hidden' }}>
          <video ref={v} src={SRC} poster={POSTER} muted loop playsInline preload="metadata" onPlay={() => setPaused(false)} onPause={() => setPaused(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} aria-label={tx.phoneTag} />
          <div style={{ position: 'absolute', top: 12, left: 0, right: 0, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
            <div style={{ width: '76px', height: '20px', borderRadius: '12px', background: '#100600' }} />
          </div>
          <div style={{ position: 'absolute', top: 42, left: 14, padding: '4px 9px', borderRadius: '99px', background: 'rgba(0,0,0,0.55)', fontSize: '8px', fontWeight: 700, letterSpacing: '0.06em', color: 'white', textTransform: 'uppercase', pointerEvents: 'none' }}>● {tx.phoneTag}</div>
          {paused && (
            <button onClick={play} aria-label={tx.phonePlay} style={{ position: 'absolute', inset: 0, margin: 'auto', width: 58, height: 58, borderRadius: 99, border: 'none', background: L_ORANGE, color: '#000', fontSize: 20, cursor: 'pointer' }}>▶</button>
          )}
          <button onClick={toggleSound} aria-pressed={!muted} style={{ position: 'absolute', right: 12, bottom: 14, padding: '6px 10px', borderRadius: 99, border: '1px solid rgba(255,255,255,0.25)', background: 'rgba(0,0,0,0.55)', color: 'white', fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
            {muted ? `🔇 ${tx.phoneSound}` : `🔊 ${tx.phoneMute}`}
          </button>
        </div>
      </div>
    </div>
  )
}
