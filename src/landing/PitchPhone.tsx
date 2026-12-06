// Celular do hero (dono, 06/12): ilustração de um vídeo de apresentação comercial — as cenas passam como num vídeo
// (quem somos → o que fazemos → por que nós → chamada). Marcado "Ilustração": não é cliente real nem vídeo pronto.
import { useEffect, useState } from 'react'
import { L_BG, L_D, L_ORANGE, prefersReducedMotion } from './examples'

type Tx = { phoneTag: string; phoneTitle: string; phoneSub: string; phoneCta: string; sideLabels: readonly string[] }

export default function PitchPhone({ tx }: { tx: Tx }) {
  const scenes = tx.sideLabels
  const [i, setI] = useState(0)
  useEffect(() => {
    if (prefersReducedMotion()) return
    const id = setInterval(() => setI(n => (n + 1) % scenes.length), 2200)
    return () => clearInterval(id)
  }, [scenes.length])
  const last = i === scenes.length - 1
  return (
    <div className="relative">
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '380px', maxWidth: '120vw', height: '480px', background: 'radial-gradient(ellipse,rgba(175,60,0,0.55) 0%,rgba(210,95,0,0.28) 45%,transparent 72%)', pointerEvents: 'none', zIndex: -1 }} />
      <div style={{ width: '234px', height: '468px', borderRadius: '50px', background: '#100600', border: '2.5px solid rgba(255,255,255,0.1)', boxShadow: '0 50px 120px rgba(0,0,0,0.65),inset 0 1px 0 rgba(255,255,255,0.07)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: '3px', borderRadius: '47px', background: `radial-gradient(120% 80% at 30% 20%, rgba(255,109,41,0.35), transparent 60%), ${L_BG}`, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 12, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: '76px', height: '20px', borderRadius: '12px', background: '#100600' }} />
          </div>
          <div style={{ position: 'absolute', top: 42, left: 14, padding: '4px 9px', borderRadius: '99px', background: 'rgba(0,0,0,0.55)', fontSize: '8px', fontWeight: 700, letterSpacing: '0.06em', color: 'white', textTransform: 'uppercase' }}>● {tx.phoneTag}</div>
          {/* cena atual */}
          <div key={i} style={{ position: 'absolute', left: 18, right: 18, top: 120, animation: 'pitchIn 0.6s ease both' }}>
            <div style={{ fontSize: '9px', letterSpacing: '0.14em', textTransform: 'uppercase', color: L_ORANGE, fontWeight: 800 }}>{String(i + 1).padStart(2, '0')} / {String(scenes.length).padStart(2, '0')}</div>
            <div style={{ fontFamily: L_D, fontSize: '30px', lineHeight: 1, fontWeight: 900, color: 'white', marginTop: 10, letterSpacing: '-0.03em' }}>{scenes[i]}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 16 }}>
              {[0.9, 0.7, 0.5].map((w, k) => <div key={k} style={{ height: 6, width: `${w * 100}%`, borderRadius: 4, background: 'rgba(255,255,255,0.16)' }} />)}
            </div>
          </div>
          {/* barra de progresso do "vídeo" */}
          <div style={{ position: 'absolute', left: 18, right: 18, top: 92, display: 'flex', gap: 4 }}>
            {scenes.map((_, k) => <div key={k} style={{ flex: 1, height: 3, borderRadius: 2, background: k <= i ? L_ORANGE : 'rgba(255,255,255,0.18)' }} />)}
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '40px 16px 18px', background: 'linear-gradient(180deg,transparent,rgba(0,0,0,0.85))' }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'white' }}>{tx.phoneTitle}</div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>{tx.phoneSub}</div>
            <div style={{ marginTop: 10, padding: '8px', borderRadius: '11px', background: last ? L_ORANGE : 'rgba(255,255,255,0.12)', textAlign: 'center', fontSize: '10px', fontWeight: 800, color: last ? '#000' : 'white', transition: 'background 0.3s' }}>{tx.phoneCta} →</div>
          </div>
        </div>
      </div>
      <style>{'@keyframes pitchIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}'}</style>
    </div>
  )
}
