import { useEffect, useRef, useState } from 'react'
import { EXAMPLE_TOUR, prefersReducedMotion } from './examples'

// Vídeo de exemplo mudo, em loop. Sem movimento pedido pelo visitante ou se o vídeo falhar: fica a foto (poster).
export default function ExampleVideo({ style }: { style?: React.CSSProperties }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const still = failed || prefersReducedMotion()
  useEffect(() => {
    const v = ref.current
    if (!v || still) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) void v.play().catch(() => {}); else v.pause() })
    io.observe(v)
    return () => io.disconnect()
  }, [still])
  const base: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }
  if (still) return <img src={EXAMPLE_TOUR.poster} alt="" style={base} />
  return <video ref={ref} src={EXAMPLE_TOUR.video} poster={EXAMPLE_TOUR.poster} muted loop playsInline preload="metadata" onError={() => setFailed(true)} style={base} aria-hidden />
}
