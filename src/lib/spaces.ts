// Aba "Espaços" (dono, 07/12 (3), frente Plataforma P2): o cliente cadastra o espaço físico (imóvel, Airbnb, hotel,
// restaurante, loja, clínica…) com as fotos reais de cada ambiente. É o mesmo registro do antigo "Meus imóveis":
// uma linha em `marketing_ai_knowledge` (module 'visual', kind 'product') com `meta.photos = [{url, path}]`, que é o
// formato que o motor do tour (`item-videos`, `_shared/photoSpaces.ts`) já lê. Nada muda no banco.
// Parte pura, testada em scripts/test-spaces.mjs.
import { DEFAULT_MIN_PHOTOS, MAX_PHOTOS_PER_ITEM } from './setupRules.ts'

export const SPACE_KINDS = ['imovel', 'airbnb', 'hotel', 'restaurante', 'loja', 'clinica', 'escritorio', 'outro'] as const
export type SpaceKind = typeof SPACE_KINDS[number]
export const SPACE_KIND_LABEL: Record<SpaceKind, { pt: string; en: string }> = {
  imovel: { pt: 'Imóvel', en: 'Property' },
  airbnb: { pt: 'Airbnb / temporada', en: 'Airbnb / short stay' },
  hotel: { pt: 'Hotel / pousada', en: 'Hotel / inn' },
  restaurante: { pt: 'Restaurante / café', en: 'Restaurant / café' },
  loja: { pt: 'Loja', en: 'Store' },
  clinica: { pt: 'Clínica / consultório', en: 'Clinic / office' },
  escritorio: { pt: 'Escritório / coworking', en: 'Office / coworking' },
  outro: { pt: 'Outro', en: 'Other' },
}

/** Mínimo de fotos para o espaço servir ao tour (o mesmo padrão do cadastro antigo). */
export const MIN_SPACE_PHOTOS = DEFAULT_MIN_PHOTOS
export const MAX_SPACE_PHOTOS = MAX_PHOTOS_PER_ITEM
export const NAME_MAX = 80
export const AMBIENTE_MAX = 40

export interface SpacePhoto { url: string; path: string; ambiente?: string }
export interface SpaceFields { name: string; space_kind: SpaceKind; address?: string }
export interface SpaceMeta { photos: SpacePhoto[]; fields: SpaceFields; [k: string]: unknown }
export interface SpaceInput { name: string; kind: string; address?: string; photos: SpacePhoto[] }

export function isSpaceKind(v: unknown): v is SpaceKind {
  return typeof v === 'string' && (SPACE_KINDS as readonly string[]).includes(v)
}

const clean = (s: unknown, max: number) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

/** Erros por campo (vazio = pode salvar). */
export function validateSpace(s: SpaceInput): Partial<Record<'name' | 'kind' | 'photos', string>> {
  const e: Partial<Record<'name' | 'kind' | 'photos', string>> = {}
  if (clean(s.name, NAME_MAX).length < 2) e.name = 'Dê um nome ao espaço.'
  if (!isSpaceKind(s.kind)) e.kind = 'Escolha o tipo do espaço.'
  const n = s.photos.filter(p => p && typeof p.url === 'string' && p.url.startsWith('https://')).length
  if (n < MIN_SPACE_PHOTOS) e.photos = `Envie pelo menos ${MIN_SPACE_PHOTOS} fotos (faltam ${MIN_SPACE_PHOTOS - n}).`
  if (s.photos.length > MAX_SPACE_PHOTOS) e.photos = `No máximo ${MAX_SPACE_PHOTOS} fotos por espaço.`
  return e
}

/** Quantas fotos ainda cabem. */
export function photoRoom(current: number): number {
  return Math.max(0, MAX_SPACE_PHOTOS - current)
}

/** Monta o `meta` no formato que o tour lê, preservando o que já existia (ex.: `spaces` da IA, `staged_photos`). */
export function spaceMeta(s: SpaceInput, prev: Record<string, unknown> | null = null): SpaceMeta {
  const photos = s.photos
    .filter(p => p && typeof p.url === 'string' && p.url.startsWith('https://') && typeof p.path === 'string')
    .slice(0, MAX_SPACE_PHOTOS)
    .map(p => {
      const amb = clean(p.ambiente, AMBIENTE_MAX)
      return amb ? { url: p.url, path: p.path, ambiente: amb } : { url: p.url, path: p.path }
    })
  const address = clean(s.address, 160)
  const prevFields = (prev?.fields && typeof prev.fields === 'object' ? prev.fields : {}) as Record<string, unknown>
  return {
    ...(prev ?? {}),
    photos,
    fields: { ...prevFields, name: clean(s.name, NAME_MAX), space_kind: isSpaceKind(s.kind) ? s.kind : 'outro', ...(address ? { address } : {}) } as SpaceFields,
  }
}

/** Lê um registro (novo ou do cadastro antigo) para a tela. */
export function readSpace(row: { title: string; meta: unknown }): { name: string; kind: SpaceKind; address: string; photos: SpacePhoto[] } {
  const meta = (row.meta && typeof row.meta === 'object' ? row.meta : {}) as Record<string, unknown>
  const f = (meta.fields && typeof meta.fields === 'object' ? meta.fields : {}) as Record<string, unknown>
  const photos = Array.isArray(meta.photos) ? (meta.photos as SpacePhoto[]).filter(p => p && typeof p.url === 'string') : []
  return {
    name: clean(f.name, NAME_MAX) || row.title,
    kind: isSpaceKind(f.space_kind) ? f.space_kind : 'imovel', // registro antigo (sem tipo) era sempre imóvel
    address: clean(f.address, 160),
    photos,
  }
}

/** Ambientes distintos, na ordem em que aparecem. */
export function ambientesOf(photos: SpacePhoto[]): string[] {
  const out: string[] = []
  for (const p of photos) { const a = clean(p.ambiente, AMBIENTE_MAX); if (a && !out.includes(a)) out.push(a) }
  return out
}
