// Estúdio dos 4 robozinhos na tela do cliente (dono, 07/12): aparece em "Minha apresentação" enquanto o vídeo é
// produzido. Tudo DENTRO da animação (dono, 07/12): o nome de cada robô flutua sobre a cabeça dele e acompanha o andar;
// a mensagem da equipe (o comentário do dono) aparece num balão saindo do robô em destaque — sem mensagem, o balão diz o
// que está acontecendo agora (etapa real). O 3D baixa à parte (import()) e só em aparelho capaz; aparelho fraco ou falha do
// 3D → versão leve (2D) com os mesmos nomes e o mesmo balão. Nomes e balão são HTML por cima da cena (texto nítido e lido
// por leitor de tela), posicionados a cada quadro pela projeção da cabeça do robô.
import { useEffect, useRef, useState } from 'react'
import type { Stage } from '../../../lib/presentationFlow'
import { caption, focusFor, type RobotKey, ROBOT_KEYS, ROBOT_NAMES } from './studioState'
import type { Places } from './MotionStudioScene'

const ORANGE = '#FF6D29'
const MUTED = '#BABABA'
const BORDER = 'rgba(255,255,255,0.06)'
const BUBBLE_W = 230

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

const nameStyle = (on: boolean): React.CSSProperties => ({
  padding: '3px 8px', borderRadius: 99, fontSize: 11, fontWeight: 800, whiteSpace: 'nowrap', pointerEvents: 'none',
  color: on ? '#000' : 'white', background: on ? ORANGE : 'rgba(14,11,10,0.78)', border: `1px solid ${on ? ORANGE : 'rgba(255,255,255,0.18)'}`,
})
const bubbleStyle: React.CSSProperties = {
  width: BUBBLE_W, maxWidth: '70vw', padding: '9px 12px', borderRadius: 14, background: '#F4F1EA', color: '#1b1816', fontSize: 12.5,
  lineHeight: 1.4, fontWeight: 600, boxShadow: '0 10px 30px rgba(0,0,0,0.45)', pointerEvents: 'none',
}

export default function MotionStudio({ stage, inProductionAt, dueAt, step, note, lang }: { stage: Stage; inProductionAt?: string | null; dueAt?: string | null; step?: string | null; note?: string | null; lang: 'pt' | 'en' }) {
  const focus = focusFor(stage, { inProductionAt, dueAt, step })
  const speaker: RobotKey = focus && focus !== 'all' ? focus : 'director'   // quem "fala" o balão
  const message = note?.trim() || caption(focus, lang)
  const noteLabel = lang === 'en' ? 'Message from our team' : 'Mensagem da equipe'
  const box = useRef<HTMLDivElement>(null)
  const names = useRef<Partial<Record<RobotKey, HTMLDivElement | null>>>({})
  const bubble = useRef<HTMLDivElement>(null)
  const api = useRef<{ setFocus: (f: typeof focus) => void; dispose: () => void } | null>(null)
  const speakerRef = useRef(speaker)
  useEffect(() => { speakerRef.current = speaker })
  const [lite, setLite] = useState(() => weakDevice())

  // Cada quadro: nome em cima da cabeça; balão em cima do nome de quem fala, preso dentro da cena.
  const place = (pIn: Places) => {
    let p = pIn
    const w = box.current?.clientWidth ?? 0
    // Nomes: em cima da cabeça; se dois se encostam, o de trás sobe um degrau (nunca um nome cobre o outro).
    const placed: { x: number; y: number; w: number; h: number }[] = []
    for (const k of [...ROBOT_KEYS].sort((a, c) => p[c].y - p[a].y)) {
      const el = names.current[k]
      if (!el) continue
      const nw = el.offsetWidth, nh = el.offsetHeight
      let y = p[k].y
      for (let guard = 0; guard < 4; guard++) {
        const hit = placed.find(q => Math.abs(q.x - p[k].x) < (q.w + nw) / 2 + 2 && Math.abs(q.y - y) < nh + 2)
        if (!hit) break
        y = hit.y - nh - 3
      }
      placed.push({ x: p[k].x, y, w: nw, h: nh })
      el.style.transform = `translate(${Math.round(p[k].x)}px, ${Math.round(y)}px) translate(-50%, -100%)`
      if (k === speakerRef.current) p = { ...p, [k]: { x: p[k].x, y } }
    }
    // Balão: no chão, embaixo dos robôs (área livre — nunca cobre um nome), com a ponta para cima apontando quem fala.
    const b = bubble.current, s = p[speakerRef.current]
    const h = box.current?.clientHeight ?? 0
    if (b && s) {
      const bw = b.offsetWidth, bh = b.offsetHeight
      const left = Math.min(Math.max(8, s.x - bw / 2), Math.max(8, w - bw - 8))
      const top = Math.max(8, h - bh - 14)
      b.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
      const tail = b.querySelector<HTMLDivElement>('[data-tail]')
      if (tail) tail.style.left = `${Math.min(Math.max(14, s.x - left), bw - 14)}px`
    }
  }

  useEffect(() => {
    if (lite || !box.current) return
    let alive = true
    void import('./MotionStudioScene').then(m => {
      if (!alive || !box.current) return
      try { api.current = m.createStudio(box.current, { reduceMotion: calm(), low: false, onFail: () => setLite(true), onPlace: place }); api.current.setFocus(focus) }
      catch { setLite(true) }
    }).catch(() => setLite(true))
    return () => { alive = false; api.current?.dispose(); api.current = null }
  }, [lite]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.current?.setFocus(focus) }, [focus])

  const bubbleBody = (
    <>
      {note?.trim() && <div style={{ fontSize: 10, fontWeight: 800, color: ORANGE, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>{noteLabel}</div>}
      <div style={{ whiteSpace: 'pre-wrap' }}>{message}</div>
    </>
  )
  const tag = <div style={{ position: 'absolute', top: 10, right: 12, fontSize: 10, color: MUTED, pointerEvents: 'none' }}>{lang === 'en' ? 'illustration' : 'ilustração'}</div>

  if (lite) return (
    <div role="img" aria-label={`${ROBOT_KEYS.map(k => ROBOT_NAMES[k][lang]).join(', ')}. ${message}`} style={{ position: 'relative', border: `1px solid ${BORDER}`, borderRadius: 16, background: '#0E0B0A', marginTop: 18, padding: '16px 10px 18px' }}>
      <style>{'@keyframes sbBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes sbWalk{0%{transform:translateX(-8px)}50%{transform:translateX(8px)}100%{transform:translateX(-8px)}}'}</style>
      {tag}
      {message && <div style={{ ...bubbleStyle, width: 'auto', maxWidth: 'none', margin: '8px 4px 14px', position: 'relative' }}>{bubbleBody}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
        {ROBOT_KEYS.map((k, i) => { const on = focus === 'all' || focus === k; return (
          <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{ ...nameStyle(on), whiteSpace: 'normal', textAlign: 'center', fontSize: 10 }}>{ROBOT_NAMES[k][lang]}</div>
            <div style={{ fontSize: 34, animation: calm() ? 'none' : on ? `sbBob 0.8s ease-in-out ${i * 0.1}s infinite` : `sbWalk ${5 + i}s ease-in-out infinite`, filter: on ? 'none' : 'grayscale(0.7) opacity(0.7)' }}>🤖</div>
          </div>) })}
      </div>
    </div>
  )

  return (
    <div style={{ position: 'relative', border: `1px solid ${BORDER}`, borderRadius: 16, overflow: 'hidden', background: '#0E0B0A', marginTop: 18 }}>
      <div ref={box} role="img" aria-label={`${ROBOT_KEYS.map(k => ROBOT_NAMES[k][lang]).join(', ')}. ${message}`} style={{ width: '100%', height: 'clamp(280px, 46vw, 400px)' }} />
      {/* Nomes sobre as cabeças (posição atualizada a cada quadro pela cena). */}
      {ROBOT_KEYS.map(k => { const on = focus === 'all' || focus === k; return (
        <div key={k} ref={el => { names.current[k] = el }} style={{ position: 'absolute', left: 0, top: 0, zIndex: on ? 1 : 0, transform: 'translate(-999px,-999px)', ...nameStyle(on) }}>{ROBOT_NAMES[k][lang]}</div>) })}
      {message && (
        <div ref={bubble} style={{ position: 'absolute', left: 0, top: 0, zIndex: 2, transform: 'translate(-999px,-999px)', ...bubbleStyle }}>
          {bubbleBody}
          <div data-tail style={{ position: 'absolute', top: -7, left: 20, width: 14, height: 14, background: '#F4F1EA', transform: 'translateX(-50%) rotate(45deg)' }} />
        </div>
      )}
      {tag}
    </div>
  )
}
