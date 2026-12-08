// Medidas da foto tiradas NO NAVEGADOR (sem IA, sem custo): tamanho, luz média, nitidez (variância do Laplaciano numa
// cópia de 256 px) e um hash de 64 bits (média 8×8) para achar fotos repetidas. As regras ficam em src/lib/tourIntake.ts.
import type { PhotoQuality } from '../../../lib/tourIntake'

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => ok(img)
    img.onerror = () => fail(new Error('load'))
    img.src = src
  })
}

function gray(img: HTMLImageElement, w: number, h: number): Float32Array {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)
  const d = ctx.getImageData(0, 0, w, h).data
  const g = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]
  return g
}

export async function measurePhoto(src: string): Promise<PhotoQuality | null> {
  try {
    const img = await load(src)
    const W = 256, H = Math.max(8, Math.round(256 * img.naturalHeight / Math.max(1, img.naturalWidth)))
    const g = gray(img, W, H)
    let sum = 0
    for (const v of g) sum += v
    const light = sum / g.length
    let n = 0, m = 0, m2 = 0
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x
      const lap = g[i - 1] + g[i + 1] + g[i - W] + g[i + W] - 4 * g[i]
      n++; const dlt = lap - m; m += dlt / n; m2 += dlt * (lap - m)
    }
    const sharp = n > 1 ? Math.sqrt(m2 / (n - 1)) : 0
    const s = gray(img, 8, 8)
    const avg = s.reduce((a, b) => a + b, 0) / 64
    let hash = ''
    for (let i = 0; i < 64; i += 4) hash += ((s[i] > avg ? 8 : 0) | (s[i + 1] > avg ? 4 : 0) | (s[i + 2] > avg ? 2 : 0) | (s[i + 3] > avg ? 1 : 0)).toString(16)
    return { width: img.naturalWidth, height: img.naturalHeight, light: Math.round(light), sharp: Math.round(sharp * 10) / 10, hash }
  } catch {
    return null // sem medida = sem acusação (a regra não acusa o que não mediu)
  }
}
