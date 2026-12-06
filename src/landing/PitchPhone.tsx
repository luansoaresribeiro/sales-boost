// Celular do hero (dono, 07/12): toca um vídeo de motion graphics feito pela Sales Boost — a prova do que fazemos.
// Arquivo em public/videos (720x1280, ~3 MB, faststart) com capa. Toca SOZINHO e mudo, sem botão de play: só o botão de som
// (dono, 07/12). Por decisão do dono, este vídeo toca mesmo com "Reduzir movimento" ligado (é a vitrine e começa mudo).
// Se o navegador bloquear o play automático (ex.: iPhone em Pouca Energia), tenta de novo ao entrar na tela, ao voltar
// para a aba e no primeiro toque/rolagem da pessoa — nunca aparece botão de play.
import { useEffect, useRef, useState } from 'react'
import { L_BG } from './examples'

type Tx = { phoneTag: string; phoneSound: string; phoneMute: string }
const SRC = '/videos/salesboost-motion.mp4'
const POSTER = '/videos/salesboost-motion.jpg'

export default function PitchPhone({ tx }: { tx: Tx }) {
  const v = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const el = v.current
    if (!el) return
    el.defaultMuted = true; el.muted = true
    el.setAttribute('muted', '') // o React não escreve o atributo; o Safari do iPhone exige para tocar sozinho
    const tryPlay = () => { if (el.paused) void el.play().catch(() => { /* bloqueado: tenta de novo no próximo sinal */ }) }
    tryPlay()
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) tryPlay() })
    io.observe(el)
    const onVis = () => { if (!document.hidden) tryPlay() }
    const onFirst = () => { tryPlay(); off() }
    const evs = ['pointerdown', 'touchstart', 'scroll', 'keydown'] as const
    const off = () => evs.forEach(e => window.removeEventListener(e, onFirst))
    evs.forEach(e => window.addEventListener(e, onFirst, { passive: true }))
    document.addEventListener('visibilitychange', onVis)
    return () => { io.disconnect(); off(); document.removeEventListener('visibilitychange', onVis) }
  }, [])

  const toggleSound = () => {
    const el = v.current
    if (!el) return
    el.muted = !el.muted; setMuted(el.muted)
    if (el.paused) void el.play().catch(() => null)
  }

  return (
    <div className="relative">
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '380px', maxWidth: '120vw', height: '480px', background: 'radial-gradient(ellipse,rgba(175,60,0,0.55) 0%,rgba(210,95,0,0.28) 45%,transparent 72%)', pointerEvents: 'none', zIndex: -1 }} />
      <div style={{ width: '234px', height: '468px', borderRadius: '50px', background: '#100600', border: '2.5px solid rgba(255,255,255,0.1)', boxShadow: '0 50px 120px rgba(0,0,0,0.65),inset 0 1px 0 rgba(255,255,255,0.07)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: '3px', borderRadius: '47px', background: L_BG, overflow: 'hidden' }}>
          <video ref={v} src={SRC} poster={POSTER} autoPlay muted loop playsInline preload="auto" disablePictureInPicture
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} aria-label={tx.phoneTag} />
          <div style={{ position: 'absolute', top: 12, left: 0, right: 0, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
            <div style={{ width: '76px', height: '20px', borderRadius: '12px', background: '#100600' }} />
          </div>
          <div style={{ position: 'absolute', top: 42, left: 14, padding: '4px 9px', borderRadius: '99px', background: 'rgba(0,0,0,0.55)', fontSize: '8px', fontWeight: 700, letterSpacing: '0.06em', color: 'white', textTransform: 'uppercase', pointerEvents: 'none' }}>● {tx.phoneTag}</div>
          <button onClick={toggleSound} aria-pressed={!muted} style={{ position: 'absolute', right: 12, bottom: 14, padding: '6px 10px', borderRadius: 99, border: '1px solid rgba(255,255,255,0.25)', background: 'rgba(0,0,0,0.55)', color: 'white', fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
            {muted ? `🔇 ${tx.phoneSound}` : `🔊 ${tx.phoneMute}`}
          </button>
        </div>
      </div>
    </div>
  )
}
