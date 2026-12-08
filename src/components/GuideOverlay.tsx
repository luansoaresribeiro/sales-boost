// Guia na tela (dono, 07/12 (3), Plataforma P5): escurece a tela, clareia o ponto `[data-guide=…]` onde tocar e mostra um
// balão curto com "Próximo / Pular". Recalcula ao rolar e ao mudar o tamanho. Regras puras em src/lib/guideSteps.ts.
import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { nextStep, spotlight, type GuideStep } from '../lib/guideSteps'

const ORANGE = '#FF6D29'
const D = "'Bricolage Grotesque', system-ui, sans-serif"
type Rect = { top: number; left: number; width: number; height: number }

export default function GuideOverlay({ steps, lang, onDone }: { steps: GuideStep[]; lang: 'pt' | 'en'; onDone: () => void }) {
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const step = steps[i]

  const measure = useCallback(() => {
    const el = step && document.querySelector(`[data-guide="${step.target}"]`)
    if (!el) { setRect(null); return }
    const r = el.getBoundingClientRect()
    setRect(spotlight({ top: r.top, left: r.left, width: r.width, height: r.height }, window.innerWidth, window.innerHeight))
  }, [step])

  useLayoutEffect(() => {
    const el = step && document.querySelector(`[data-guide="${step.target}"]`)
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const t = window.setTimeout(measure, 350)
    measure()
    return () => window.clearTimeout(t)
  }, [step, measure])

  useEffect(() => {
    window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true)
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone() }
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); window.removeEventListener('keydown', esc) }
  }, [measure, onDone])

  if (!step) return null
  const next = () => { const n = nextStep(i, steps.length); if (n === null) onDone(); else setI(n) }
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390
  const below = !rect || rect.top + rect.height + 190 < vh
  const boxW = Math.min(340, vw - 32)
  const boxLeft = rect ? Math.min(Math.max(16, rect.left), vw - boxW - 16) : (vw - boxW) / 2
  const boxPos: React.CSSProperties = rect
    ? below ? { top: rect.top + rect.height + 12 } : { bottom: vh - rect.top + 12 }
    : { top: vh / 2 - 80 }

  return (
    <div role="dialog" aria-modal="true" aria-label={step.title[lang]} style={{ position: 'fixed', inset: 0, zIndex: 1000, pointerEvents: 'none' }}>
      <style>{'@keyframes sbGuidePulse{0%,100%{box-shadow:0 0 0 9999px rgba(0,0,0,.72),0 0 0 2px #FF6D29,0 0 0 0 rgba(255,109,41,.55)}50%{box-shadow:0 0 0 9999px rgba(0,0,0,.72),0 0 0 2px #FF6D29,0 0 0 10px rgba(255,109,41,0)}}'}</style>
      {/* o toque fora do destaque avança o guia; o ponto destacado continua tocável ("clarear onde ela tem que tocar") */}
      {rect ? [
        { top: 0, left: 0, width: vw, height: rect.top },
        { top: rect.top + rect.height, left: 0, width: vw, height: Math.max(0, vh - rect.top - rect.height) },
        { top: rect.top, left: 0, width: rect.left, height: rect.height },
        { top: rect.top, left: rect.left + rect.width, width: Math.max(0, vw - rect.left - rect.width), height: rect.height },
      ].map((b, k) => <div key={k} onClick={next} style={{ position: 'fixed', pointerEvents: 'auto', ...b }} />)
        : <div onClick={next} style={{ position: 'absolute', inset: 0, pointerEvents: 'auto', background: 'rgba(0,0,0,.72)', backdropFilter: 'blur(2px)' }} />}
      {rect && <div style={{ position: 'fixed', top: rect.top, left: rect.left, width: rect.width, height: rect.height, borderRadius: 14, pointerEvents: 'none', animation: 'sbGuidePulse 1.6s ease-in-out infinite', transition: 'all .25s ease' }} />}
      <div style={{ position: 'fixed', pointerEvents: 'auto', left: boxLeft, width: boxW, ...boxPos, background: '#1C130B', border: `1px solid ${ORANGE}`, borderRadius: 14, padding: '14px 16px', boxShadow: '0 12px 40px rgba(0,0,0,.6)', boxSizing: 'border-box' }}>
        <div style={{ fontFamily: D, fontWeight: 900, fontSize: 16, color: 'white' }}>{step.title[lang]}</div>
        <div style={{ color: '#D6D6D6', fontSize: 14, lineHeight: 1.5, margin: '6px 0 12px' }}>{step.text[lang]}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <button onClick={onDone} style={{ background: 'none', border: 'none', color: '#BABABA', fontSize: 13, cursor: 'pointer', padding: 0 }}>{lang === 'pt' ? 'Pular' : 'Skip'}</button>
          <span style={{ color: '#BABABA', fontSize: 12 }}>{i + 1}/{steps.length}</span>
          <button autoFocus onClick={next} style={{ padding: '9px 16px', borderRadius: 9, border: 'none', background: ORANGE, color: '#000', fontWeight: 800, fontSize: 13.5, cursor: 'pointer', fontFamily: D }}>
            {i + 1 < steps.length ? (lang === 'pt' ? 'Próximo' : 'Next') : (lang === 'pt' ? 'Entendi' : 'Got it')}
          </button>
        </div>
      </div>
    </div>
  )
}
