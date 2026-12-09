// Aba Produtos (dono, 09/12): o produto é cadastrado uma vez e escolhido na hora de gerar o Product Showcase. PURO; cópia
// idêntica em supabase/functions/_shared/products.ts (conferida em scripts/test-products.mjs). O produto do vídeo vem SEMPRE
// destas fotos reais e destas especificações (nada de cor, veio, acabamento ou medida inventados).
// 09/12 (7): + lado e costas (opcionais) — com fotos de lado e de trás o produto pode girar no vídeo (mapa de fotos por cena).
export const PRODUCT_PHOTO_ROLES = ['frente', 'lado', 'costas', 'detalhe', 'uso', 'extra'] as const
export type ProductPhotoRole = typeof PRODUCT_PHOTO_ROLES[number]
export const PRODUCT_ROLE_LABEL: Record<ProductPhotoRole, { pt: string; en: string }> = {
  frente: { pt: 'De frente', en: 'Front' }, lado: { pt: 'De lado', en: 'Side' }, costas: { pt: 'De trás', en: 'Back' }, detalhe: { pt: 'Detalhe de perto', en: 'Close-up detail' }, uso: { pt: 'Em uso / tamanho', en: 'In use / scale' }, extra: { pt: 'Outra', en: 'Other' },
}
export const MIN_PRODUCT_PHOTOS = 3
export const MAX_PRODUCT_PHOTOS = 10
export interface ProductPhoto { url: string; path: string; role: ProductPhotoRole }
export interface Product { id?: string; name: string; summary: string; specs: string; photos: ProductPhoto[]; cad_url?: string | null }

const clean = (s: unknown, max: number) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

/** Limpa o que veio da tela e diz o que falta. `ownPrefix` = começo do link das fotos da própria empresa. */
export function sanitizeProduct(raw: unknown, ownPrefix: string): { product: Product; errors: Record<string, string> } {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const errors: Record<string, string> = {}
  const photos: ProductPhoto[] = (Array.isArray(o.photos) ? o.photos : []).slice(0, MAX_PRODUCT_PHOTOS).flatMap((p: Record<string, unknown>) => {
    if (!p || typeof p.url !== 'string' || typeof p.path !== 'string') return []
    if (!p.url.startsWith(ownPrefix)) { errors.photos = 'foto que não é desta conta'; return [] }
    const role = (PRODUCT_PHOTO_ROLES as readonly string[]).includes(p.role as string) ? p.role as ProductPhotoRole : 'extra'
    return [{ url: p.url.slice(0, 600), path: p.path.slice(0, 300), role }]
  })
  const product: Product = { name: clean(o.name, 120), summary: clean(o.summary, 300), specs: clean(o.specs, 400), photos }
  // Modelo 3D/CAD do fabricante (opcional, 09/12 (7)): só link https; libera o nível 3 (produção com geometria verificada).
  const cad = clean(o.cad_url, 500)
  if (cad && !/^https:\/\/\S+$/.test(cad)) errors.cad_url = 'Use um link que comece com https://'
  product.cad_url = cad && !errors.cad_url ? cad : null
  if (typeof o.id === 'string' && /^[0-9a-f-]{36}$/i.test(o.id)) product.id = o.id
  if (product.name.length < 2) errors.name = 'Dê um nome ao produto.'
  if (photos.length < MIN_PRODUCT_PHOTOS && !errors.photos) errors.photos = `Envie pelo menos ${MIN_PRODUCT_PHOTOS} fotos reais (faltam ${MIN_PRODUCT_PHOTOS - photos.length}).`
  return { product, errors }
}

/** Respostas do Product Showcase a partir do produto escolhido (a fonte da verdade é o cadastro, não a tela). */
export function showcaseAnswers(p: Product & { id: string }): Record<string, string | string[]> {
  const ordered = [...p.photos].sort((a, b) => PRODUCT_PHOTO_ROLES.indexOf(a.role) - PRODUCT_PHOTO_ROLES.indexOf(b.role))
  return { product_id: p.id, product_name: p.name, product_photos: ordered.map(x => x.url), ...(p.specs || p.summary ? { product_specs: [p.summary, p.specs].filter(Boolean).join(' — ').slice(0, 400) } : {}) }
}

/** Nível de produção que o produto permite (09/12 (7)): 1 preso às fotos (sempre) · 2 reconstrução por várias vistas (4+
 *  ângulos diferentes, com lado e trás) · 3 CAD do fabricante. O Diretor Criativo escolhe até este nível. */
export function maxLevel(p: Pick<Product, 'photos' | 'cad_url'>): 1 | 2 | 3 {
  if (p.cad_url) return 3
  const views = new Set(p.photos.map(x => x.role).filter(r => r !== 'extra'))
  return views.size >= 4 && views.has('lado') && views.has('costas') ? 2 : 1
}
