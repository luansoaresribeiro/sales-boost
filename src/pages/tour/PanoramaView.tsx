// Foto 360 (equiretangular 2:1) com giro completo: arrastar para olhar em volta, roda/pinça para aproximar. Usa o three.js
// que o projeto já tem (sem biblioteca nova); carregado só quando o ambiente tem foto 360.
import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function PanoramaView({ src, onReady }: { src: string; onReady?: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = host.current
    if (!el) return
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100)
    const geo = new THREE.SphereGeometry(10, 64, 40)
    geo.scale(-1, 1, 1) // olhar por dentro da esfera
    const mat = new THREE.MeshBasicMaterial()
    scene.add(new THREE.Mesh(geo, mat))
    let lon = 0, lat = 0, fov = 75, raf = 0, alive = true
    new THREE.TextureLoader().setCrossOrigin('anonymous').load(src, tex => {
      if (!alive) return
      tex.colorSpace = THREE.SRGBColorSpace
      mat.map = tex; mat.needsUpdate = true; onReady?.()
    })
    const size = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix() }
    size()
    const ro = new ResizeObserver(size); ro.observe(el)
    const loop = () => {
      lat = Math.max(-85, Math.min(85, lat))
      const phi = THREE.MathUtils.degToRad(90 - lat), theta = THREE.MathUtils.degToRad(lon)
      camera.lookAt(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta))
      camera.fov = fov; camera.updateProjectionMatrix()
      renderer.render(scene, camera); raf = requestAnimationFrame(loop)
    }
    loop()
    // Arrastar (mouse e toque) e pinça/roda para o zoom.
    const pts = new Map<number, { x: number; y: number }>()
    let pinch = 0
    const down = (e: PointerEvent) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }) }
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return
      if (pts.size === 2) {
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
        const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (pinch) fov = Math.max(35, Math.min(95, fov - (d - pinch) * 0.1)); pinch = d; return
      }
      const k = fov / el.clientHeight
      lon -= (e.clientX - p.x) * k; lat += (e.clientY - p.y) * k
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0 }
    const wheel = (e: WheelEvent) => { e.preventDefault(); fov = Math.max(35, Math.min(95, fov + e.deltaY * 0.03)) }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      alive = false; cancelAnimationFrame(raf); ro.disconnect()
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel)
      mat.map?.dispose(); mat.dispose(); geo.dispose(); renderer.dispose(); renderer.domElement.remove()
    }
  }, [src, onReady])
  return <div ref={host} role="img" aria-label="Foto 360 — arraste para olhar em volta" style={{ position: 'absolute', inset: 0, touchAction: 'none', cursor: 'grab' }} />
}
