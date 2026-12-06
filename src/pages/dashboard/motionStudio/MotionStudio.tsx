// Estúdio dos 4 robozinhos na tela do cliente (dono, 07/12): aparece em "Minha apresentação" enquanto o vídeo é
// produzido. O 3D baixa à parte (import()) e só em aparelho capaz; aparelho fraco, "reduzir movimento" ou falha do 3D → versão
// leve (2D). Os nomes ficam em texto de verdade, abaixo da cena (nada de texto dentro do 3D).
import { useEffect, useRef, useState } from 'react'
import type { Stage } from '../../../lib/presentationFlow'
import { caption, focusFor, ROBOT_KEYS, ROBOT_NAMES, ROBOT_ROLE } from './studioState'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'

function weakDevice(): boolean {
  try {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
    if (nav.connection?.saveData) return true
    if ((nav.deviceMemory ?? 8) < 3 || (navigator.hardwareConcurrency ?? 8) < 4) return true
    const c = document.createElement('canvas')
    return !(c.getContext('webgl2') || c.getContext('webgl'))
  } catch { return true }
}
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }

export default function MotionStudio({ stage, inProductionAt, dueAt, lang }: { stage: Stage; inProductionAt?: string | null; dueAt?: string | null; lang: 'pt' | 'en' }) {
  const focus = focusFor(stage, { inProductionAt, dueAt })
  const box = useRef<HTMLDivElement>(null)
  const api = useRef<{ setFocus: (f: typeof focus) => void; dispose: () => void } | null>(null)
  const [lite, setLite] = useState(() => weakDevice())

  useEffect(() => {
    if (lite || !box.current) return
    let alive = true
    void import('./MotionStudioScene').then(m => {
      if (!alive || !box.current) return
      try { api.current = m.createStudio(box.current, { reduceMotion: calm(), low: false, onFail: () => setLite(true) }); api.current.setFocus(focus) }
      catch { setLite(true) }
    }).catch(() => setLite(true))
    return () => { alive = false; api.current?.dispose(); api.current = null }
  }, [lite]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.current?.setFocus(focus) }, [focus])

  return (
    <div style={{ border: `1px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden', background: '#0E0B0A', marginTop: 18 }}>
      <style>{'@keyframes sbBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes sbWalk{0%{transform:translateX(-10px)}50%{transform:translateX(10px)}100%{transform:translateX(-10px)}}'}</style>
      {lite ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, padding: '22px 12px 8px' }} role="img" aria-label={caption(focus, lang)}>
          {ROBOT_KEYS.map((k, i) => { const on = focus === 'all' || focus === k; return (
            <div key={k} style={{ textAlign: 'center', fontSize: 34, animation: calm() ? 'none' : on ? `sbBob 0.8s ease-in-out ${i * 0.1}s infinite` : `sbWalk ${5 + i}s ease-in-out infinite`, filter: on ? 'none' : 'grayscale(0.7) opacity(0.7)' }}>🤖</div>) })}
        </div>
      ) : <div ref={box} style={{ width: '100%', height: 'clamp(210px, 42vw, 330px)' }} />}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 6, padding: 12, borderTop: `1px solid ${BORDER}` }}>
        {ROBOT_KEYS.map(k => { const on = focus === 'all' || focus === k; return (
          <div key={k} style={{ padding: '8px 10px', borderRadius: 10, border: `1px solid ${on ? 'rgba(255,109,41,0.5)' : BORDER}`, background: on ? 'rgba(255,109,41,0.1)' : 'transparent' }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: on ? ORANGE : 'white' }}>{on ? '● ' : ''}{ROBOT_NAMES[k][lang]}</div>
            <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{ROBOT_ROLE[k][lang]}</div>
          </div>) })}
      </div>
      <div style={{ padding: '0 14px 12px', fontSize: 13, color: 'white' }}>{caption(focus, lang)} <span style={{ color: MUTED, fontSize: 11 }}>· {lang === 'en' ? 'illustration' : 'ilustração'}</span></div>
    </div>
  )
}
