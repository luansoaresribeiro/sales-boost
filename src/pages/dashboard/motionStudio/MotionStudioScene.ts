// Cena 3D do estúdio de motion (dono, 07/12): 4 bancadas e 4 robôs low-poly no mesmo estilo da fábrica guardada
// (factory/robots.ts). Câmera FIXA (sem arrastar: não prende a rolagem no celular), laço ≤ 30 fps só com a cena na tela e a
// aba visível, sem sombra em aparelho fraco. O robô em destaque trabalha na bancada (luz laranja, gesto rápido); os outros
// andam até o quadro do centro e voltam. "Todos" = comemoração. Animação ilustrativa; o destaque segue a etapa real.
import * as THREE from 'three'
import { type Focus, type RobotKey, ROBOT_KEYS, walkPos } from './studioState'

const BG = 0x0e0b0a, ORANGE = 0xff6d29
// Bancadas em fila no fundo; cada robô "mora" na frente da sua. O quadro do storyboard fica no fundo, no meio.
const DESK_X: Record<RobotKey, number> = { briefing: -3.9, director: -1.3, production: 1.3, quality: 3.9 }
const DESK_Z = -1.4
const HOME: Record<RobotKey, [number, number]> = { briefing: [-3.9, -0.55], director: [-1.3, -0.55], production: [1.3, -0.55], quality: [3.9, -0.55] }
// Diante do quadro do storyboard, no fundo — cada robô tem o seu lugar (não se amontoam nem escondem o nome um do outro).
const SPOT: Record<RobotKey, [number, number]> = { briefing: [-1.05, -1.95], director: [-0.35, -2.05], production: [0.35, -2.05], quality: [1.05, -1.95] }
const PERIOD: Record<RobotKey, number> = { briefing: 9, director: 11, production: 10, quality: 12 }
const OFFSET: Record<RobotKey, number> = { briefing: 0, director: 3.1, production: 5.7, quality: 1.9 }

interface Bot { key: RobotKey; root: THREE.Group; head: THREE.Group; armL: THREE.Group; armR: THREE.Group; legL: THREE.Mesh; legR: THREE.Mesh; light: THREE.MeshStandardMaterial }

export interface Studio { setFocus: (f: Focus) => void; dispose: () => void }

/** Onde fica, na tela (px dentro do `el`), o ponto logo acima da cabeça de cada robô — para os nomes e o balão (HTML por cima). */
export type Places = Record<RobotKey, { x: number; y: number }>

export function createStudio(el: HTMLElement, opts: { reduceMotion: boolean; low: boolean; onFail: () => void; onPlace?: (p: Places) => void }): Studio {
  const tracked: { dispose(): void }[] = []
  const track = <T extends { dispose(): void }>(x: T) => { tracked.push(x); return x }
  const renderer = new THREE.WebGLRenderer({ antialias: !opts.low, powerPreference: 'low-power' })
  renderer.setPixelRatio(opts.low ? 1 : Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = !opts.low
  const dom = renderer.domElement
  dom.style.display = 'block'; dom.style.width = '100%'; dom.style.height = '100%'
  dom.setAttribute('role', 'img')
  el.appendChild(dom)
  dom.addEventListener('webglcontextlost', () => opts.onFail())

  const scene = new THREE.Scene(); scene.background = new THREE.Color(BG)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 100)
  const aim = new THREE.Vector3(0, 0.85, -1.15)
  scene.add(new THREE.HemisphereLight(0xdde3ec, 0x2e2620, 2.0))
  const key = new THREE.DirectionalLight(0xfff0dc, 2.8); key.position.set(-5, 10, 7); key.castShadow = !opts.low
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6 }); scene.add(key)

  const std = (color: number, m = 0.3, r = 0.6) => track(new THREE.MeshStandardMaterial({ color, metalness: m, roughness: r }))
  const floorM = std(0x16120f, 0, 0.95), deskM = std(0x2b2724, 0.4, 0.5), dark = std(0x14161a), body = std(0xaab3bd, 0.35, 0.5), accent = std(ORANGE, 0.2, 0.5)
  const box = (w: number, h: number, d: number) => track(new THREE.BoxGeometry(w, h, d))
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !opts.low; parent.add(o); return o }

  const floor = mesh(track(new THREE.PlaneGeometry(40, 30)), floorM, scene); floor.rotation.x = -Math.PI / 2
  mesh(box(40, 6, 0.2), std(0x120f0c, 0, 0.95), scene, 0, 3, -3.2)   // parede do fundo
  // Quadro do centro (storyboard) e as 4 bancadas, cada uma com uma tela que acende quando o robô dela está em destaque.
  const board = new THREE.Group(); board.position.set(0, 0, -2.6); scene.add(board)
  mesh(box(2.2, 1.2, 0.06), deskM, board, 0, 1.7, 0)
  for (let i = 0; i < 4; i++) mesh(box(0.42, 0.3, 0.02), i === 1 ? accent : std(0xdad4c8, 0.1, 0.6), board, -0.75 + i * 0.5, 1.75, 0.04)
  for (const dx of [-0.9, 0.9]) mesh(box(0.06, 1.1, 0.06), dark, board, dx, 0.55, 0)
  const screens: Record<RobotKey, THREE.MeshStandardMaterial> = {} as Record<RobotKey, THREE.MeshStandardMaterial>
  for (const k of ROBOT_KEYS) {
    const desk = new THREE.Group(); desk.position.set(DESK_X[k], 0, DESK_Z); scene.add(desk)
    mesh(box(1.3, 0.08, 0.6), deskM, desk, 0, 0.62, 0)
    for (const dx of [-0.55, 0.55]) mesh(box(0.06, 0.62, 0.5), dark, desk, dx, 0.31, 0)
    const sm = track(new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0x2a2a2a, emissiveIntensity: 0.2 }))
    mesh(box(0.7, 0.42, 0.04), sm, desk, 0, 0.98, -0.12); screens[k] = sm
  }

  const bots: Bot[] = ROBOT_KEYS.map(k => {
    const root = new THREE.Group(); root.scale.setScalar(1.15); scene.add(root)
    const light = track(new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0x2a2a2a, emissiveIntensity: 0 }))
    const legL = mesh(box(0.14, 0.42, 0.15), dark, root, -0.12, 0.21, 0), legR = mesh(box(0.14, 0.42, 0.15), dark, root, 0.12, 0.21, 0)
    legL.geometry.translate(0, -0.21, 0); legL.position.y = 0.42; legR.position.y = 0.42 // gira pelo quadril
    const torso = mesh(box(0.5, 0.52, 0.34), body, root, 0, 0.68, 0); mesh(box(0.14, 0.1, 0.02), light, torso, 0, 0.06, 0.18)
    const head = new THREE.Group(); head.position.set(0, 1.0, 0); root.add(head)
    mesh(box(0.4, 0.3, 0.34), body, head, 0, 0.15, 0); mesh(box(0.3, 0.08, 0.02), light, head, 0, 0.17, 0.18)
    const arm = (x: number) => { const a = new THREE.Group(); a.position.set(x, 0.88, 0); root.add(a); mesh(box(0.11, 0.4, 0.11), body, a, 0, -0.2, 0); mesh(box(0.14, 0.1, 0.14), dark, a, 0, -0.43, 0); return a }
    // um detalhe por papel: prancheta (Briefing), boina laranja (Diretor), cubo (Produção), lupa (Qualidade)
    const armL = arm(-0.34), armR = arm(0.34)
    if (k === 'briefing') mesh(box(0.22, 0.28, 0.03), std(0xdad4c8, 0.1, 0.6), armL, 0, -0.5, 0.08)
    if (k === 'director') { const beret = mesh(track(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 12)), accent, head, 0.03, 0.33, 0); beret.rotation.z = 0.15 }
    if (k === 'production') mesh(box(0.16, 0.16, 0.16), accent, armR, 0, -0.56, 0.04)
    if (k === 'quality') { mesh(track(new THREE.TorusGeometry(0.09, 0.025, 6, 12)), accent, armR, 0, -0.58, 0.06); }
    return { key: k, root, head, armL, armR, legL, legR, light }
  })

  let focus: Focus = null
  const look = () => {
    for (const b of bots) {
      const on = focus === 'all' || focus === b.key
      b.light.color.setHex(on ? ORANGE : 0xe8e2d8); b.light.emissive.setHex(on ? ORANGE : 0xe8e2d8); b.light.emissiveIntensity = on ? 2.2 : 0.35
      screens[b.key].emissive.setHex(on ? ORANGE : 0x2a2a2a); screens[b.key].emissiveIntensity = on ? 0.9 : 0.15
    }
  }

  const pose = (t: number) => {
    for (const b of bots) {
      const [hx, hz] = HOME[b.key]
      b.head.rotation.set(0, 0, 0); b.armL.rotation.set(0, 0, 0); b.armR.rotation.set(0, 0, 0); b.legL.rotation.x = 0; b.legR.rotation.x = 0; b.root.position.y = 0
      if (focus === 'all') { // comemoração: pula e levanta os braços
        b.root.position.set(hx, Math.abs(Math.sin(t * 4 + hx)) * 0.25, hz); b.root.rotation.y = 0
        b.armL.rotation.z = 2.6 + 0.3 * Math.sin(t * 8); b.armR.rotation.z = -2.6 - 0.3 * Math.sin(t * 8); continue
      }
      if (focus === b.key) { // trabalhando na bancada, de costas para a câmera olhando a tela
        b.root.position.set(hx, 0, hz); b.root.rotation.y = Math.PI + (hx > 0 ? -0.55 : 0.55)   // de 3/4, olhando a tela
        b.armL.rotation.x = -1.1 + 0.25 * Math.sin(t * 7); b.armR.rotation.x = -1.1 + 0.25 * Math.sin(t * 7 + Math.PI); b.head.rotation.y = 0.25 * Math.sin(t * 1.3); continue
      }
      const c = SPOT[b.key]
      const w = walkPos([hx, hz], c, t, PERIOD[b.key], OFFSET[b.key])
      b.root.position.set(w.x, 0, w.z)
      b.root.rotation.y = Math.atan2((c[0] - hx) * w.dir, (c[1] - hz) * w.dir)
      if (w.walking) { const s = Math.sin(t * 9); b.legL.rotation.x = 0.5 * s; b.legR.rotation.x = -0.5 * s; b.armL.rotation.x = -0.4 * s; b.armR.rotation.x = 0.4 * s; b.root.position.y = Math.abs(s) * 0.03 }
      else { b.head.rotation.y = 0.4 * Math.sin(t * 1.1 + hx); b.armR.rotation.x = -0.6 + 0.15 * Math.sin(t * 3) }
    }
  }

  // Câmera fixa; em tela estreita (celular) recua para caber as 4 bancadas.
  const resize = () => {
    const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h
    const k = Math.max(1, 2.1 / camera.aspect)
    // Tela estreita: a câmera recua e mira um pouco mais alto, para os robôs descerem e não sobrar chão vazio embaixo.
    aim.y = 0.85 + 0.9 * (k - 1)
    camera.position.set(0, 3.1 * k ** 0.8, 5.7 * k ** 0.8); camera.lookAt(aim); camera.updateProjectionMatrix()
  }
  resize()
  // Desenha e avisa onde cada cabeça ficou na tela (os nomes e o balão acompanham o robô andando).
  const head = new THREE.Vector3()
  const draw = () => {
    renderer.render(scene, camera)
    if (!opts.onPlace) return
    const w = el.clientWidth, h = el.clientHeight, out = {} as Places
    for (const b of bots) {
      head.set(b.root.position.x, b.root.position.y + 1.65, b.root.position.z).project(camera)
      out[b.key] = { x: (head.x * 0.5 + 0.5) * w, y: (-head.y * 0.5 + 0.5) * h }
    }
    opts.onPlace(out)
  }
  const ro = new ResizeObserver(() => { resize(); draw() }); ro.observe(el)
  let visible = true, raf = 0, last = 0
  const io = new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); if (visible) loop(performance.now()) })
  io.observe(el)
  const t0 = performance.now()
  const loop = (now: number) => {
    cancelAnimationFrame(raf)
    if (!visible || document.hidden || opts.reduceMotion) return
    raf = requestAnimationFrame(loop)
    if (now - last < 1000 / 30) return
    last = now
    pose((now - t0) / 1000); draw()
  }
  const onVis = () => { if (!document.hidden) loop(performance.now()) }
  document.addEventListener('visibilitychange', onVis)
  const still = () => { pose(2.4); draw() }   // "reduzir movimento": pose parada, mesmo destaque

  return {
    setFocus: f => { focus = f; look(); if (opts.reduceMotion) still(); else loop(performance.now()) },
    dispose: () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis)
      tracked.forEach(x => x.dispose()); renderer.dispose(); dom.remove()
    },
  }
}
