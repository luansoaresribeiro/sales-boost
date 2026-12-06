// Direção criativa por formato (dono, 02/12): "não vendemos acesso a ferramentas de geração; transformamos conhecimento
// sobre o negócio em produções criativas contextualizadas, consistentes e orientadas a resultados".
//
// A estratégia (propertyStrategy.ts) diz O QUE comunicar, para quem e por quê. A direção diz COMO, em cada formato do
// produto (criativo, carrossel, tour, mobiliado — os formatos são do produto; a estratégia não escolhe formato). Cada
// formato recebe a MESMA estrutura de 7 campos:
//   objective · argument · must_include · visuals · composition · cta · quality
// Regras em código (fotos, ordem, obrigatórios, CTA, critérios) + dados reais + IA só nos textos (argumento, etapas,
// atmosfera). Os critérios de `quality` são verificáveis por máquina: o gerador produz dentro da direção e a etapa de
// qualidade (PR 2) confere fidelidade aos fatos E execução da direção com o mesmo dado.
//
// PURO (sem Deno/rede): testado em scripts/test-property-strategy.mjs.
import { type CatalogPhoto, type CoverRooms, pickCoverPhoto } from './carouselOffer.ts'
import { type ClaimCtx, cutClaims, textIssues } from './claimLock.ts'
import { coverRoomsWithMarks, markedPhoto, type StrengthsCfg } from './strengths.ts'
import type { Fact, Lang } from './propertyStrategy.ts'

export type Format = 'creative' | 'carousel' | 'tour' | 'staging'
export const FORMATS: Format[] = ['creative', 'carousel', 'tour', 'staging']
export type Deal = 'sale' | 'rent' | null

/** Tipos de critério que a etapa de qualidade sabe conferir. Nada vago entra aqui. */
export const CRITERION_TYPES = ['fact_present', 'photo_used', 'first_photo', 'order', 'cta_present', 'cta_last', 'no_unsourced_number', 'slides_between', 'style_in', 'architecture_kept'] as const
export type CriterionType = typeof CRITERION_TYPES[number]
export interface Criterion { type: CriterionType; value: string | string[] | number[] | null; label: string }
export interface Visual { url: string; room: string | null; role: string; why: string }
export interface Step { key: string; text: string; photo_url: string | null; fact: string | null }
export interface FormatDirection {
  format: Format
  available: boolean
  unavailable_reason: string | null
  objective: string
  argument: string
  must_include: Fact[]
  visuals: Visual[]
  composition: Step[]
  cta: string
  quality: Criterion[]
  style?: { key: string; label: string; atmosphere: string } | null
  experience?: string | null
}
export type Direction = Record<Format, FormatDirection>

type L10n = Record<string, string>
const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const pick = (m: L10n | undefined, lang: Lang) => str(m?.[lang] ?? m?.pt ?? '')
const arr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()) : [])

/** Regras do setor (ficha, regra 6). */
export interface DirectionCfg {
  objectives: Partial<Record<Format | 'strategy', { sale?: L10n; rent?: L10n; any?: L10n }>>
  carousel_slides: [number, number]
  staging_rooms: string[]
  walk_order: string[]
  avoid_rooms: string[]
  room_priority: string[]
  room_labels: Record<string, string>
  styles: { key: string; label: L10n }[]
  cta: L10n
}

export function directionCfgFrom(config: unknown): DirectionCfg {
  const c = (config && typeof config === 'object' ? config : {}) as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  const ps = (c.property_strategy ?? {}) as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  const tour = (c.tour ?? {}) as Record<string, unknown>
  const sl = Array.isArray(ps.quality_contract?.carousel?.slides) ? ps.quality_contract.carousel.slides.map(Number) : []
  const slides: [number, number] = sl.length === 2 && sl.every((n: number) => Number.isInteger(n) && n >= 2 && n <= 10) && sl[0] <= sl[1] ? [sl[0], sl[1]] : [4, 6]
  const labels: Record<string, string> = {}
  for (const r of Array.isArray(tour.rooms) ? tour.rooms : []) {
    const o = (r && typeof r === 'object' ? r : {}) as { key?: unknown; label?: unknown }
    if (typeof o.key === 'string') labels[o.key] = str(o.label, 80).split(/[/(]/)[0].trim() || o.key
  }
  return {
    objectives: ps.objectives && typeof ps.objectives === 'object' ? ps.objectives : {},
    carousel_slides: slides,
    staging_rooms: arr(ps.staging_rooms),
    walk_order: arr(tour.walk_order), avoid_rooms: arr(tour.avoid_rooms), room_priority: arr(tour.room_priority), room_labels: labels,
    styles: (Array.isArray(c.virtual_staging?.styles) ? c.virtual_staging.styles : []).flatMap((s: any) => (typeof s?.key === 'string' ? [{ key: s.key, label: s.label && typeof s.label === 'object' ? s.label : {} }] : [])), // eslint-disable-line @typescript-eslint/no-explicit-any
    cta: c.offer_creative?.cta && typeof c.offer_creative.cta === 'object' ? c.offer_creative.cta : {},
  }
}

export function objectiveOf(cfg: DirectionCfg, key: Format | 'strategy', deal: Deal, lang: Lang): string {
  const o = cfg.objectives[key]
  return pick((deal && o?.[deal]) || o?.any, lang)
}

const roomOf = (p: CatalogPhoto): string | null => (typeof p.room === 'string' && p.room ? p.room : null)
const usable = (photos: CatalogPhoto[]) => photos.filter(p => p && typeof p.url === 'string' && /^https?:\/\//.test(p.url))

/** Fatos obrigatórios: preço, tipo/bairro e as marcas mais fortes (sempre com origem do cadastro ou do corretor). */
function mustInclude(facts: Fact[], marks: string[], fieldMap: { price?: string; location?: string; type?: string }, nMarks: number): Fact[] {
  const byOrigin = (o: string) => facts.find(f => f.origin === o)
  const out: Fact[] = []
  for (const k of [fieldMap.type, fieldMap.location, fieldMap.price]) { const f = k ? byOrigin(`campo:${k}`) : undefined; if (f) out.push(f) }
  for (const m of marks.slice(0, nMarks)) { const f = byOrigin(`marca:${m}`); if (f) out.push(f) }
  return out
}

export interface DirectionInput {
  lang: Lang
  deal: Deal
  facts: Fact[]
  marks: string[]
  photos: CatalogPhoto[]
  strengths: StrengthsCfg | null
  fieldMap: { price?: string; location?: string; type?: string }
  hook: string
  why: string
}

/** A direção completa SEM IA: tudo que é regra e dado real. A IA depois só troca textos (mergeAiDirection). */
export function baseDirection(cfg: DirectionCfg, a: DirectionInput): Direction {
  const t = (pt: string, en: string) => (a.lang === 'en' ? en : pt)
  const photos = usable(a.photos)
  const cta = pick(cfg.cta, a.lang) || t('Saiba mais', 'Learn more')
  const label = (r: string | null) => (r ? cfg.room_labels[r] ?? r : t('foto', 'photo'))
  const priceFact = a.fieldMap.price ? a.facts.find(f => f.origin === `campo:${a.fieldMap.price}`) : undefined

  // Capa: a foto que a marca mais forte puxa; senão a preferida da ficha (sem cômodo a evitar).
  const rooms: CoverRooms = { priority: cfg.room_priority, avoid: cfg.avoid_rooms }
  const marked = markedPhoto(photos, a.marks, a.strengths)
  const cover = marked?.photo ?? pickCoverPhoto(photos, coverRoomsWithMarks(rooms, a.marks, a.strengths).rooms ?? rooms)
  const coverWhy = marked ? t(`ponto forte marcado: ${marked.mark}`, `marked strength: ${marked.mark}`) : t('ambiente preferido para abrir (ficha)', 'preferred opening room')
  const coverV: Visual | null = cover ? { url: cover.url, room: roomOf(cover), role: t('capa', 'cover'), why: coverWhy } : null
  const noNum: Criterion = { type: 'no_unsourced_number', value: null, label: t('nenhum número fora do cadastro', 'no number outside the listing') }
  const facts4 = (fs: Fact[]): Criterion[] => fs.map(f => ({ type: 'fact_present', value: f.text, label: `${f.label}: ${f.text}` }))
  const none = (reason: string): Pick<FormatDirection, 'available' | 'unavailable_reason'> => ({ available: false, unavailable_reason: reason })
  const ok = { available: true, unavailable_reason: null }

  // ── Criativo de oferta ────────────────────────────────────────────────────────────────────────────────────
  const cMust = mustInclude(a.facts, a.marks, a.fieldMap, 1)
  const creative: FormatDirection = {
    format: 'creative', ...(coverV ? ok : none(t('o imóvel ainda não tem foto', 'the listing has no photo yet'))),
    objective: objectiveOf(cfg, 'creative', a.deal, a.lang), argument: a.why, must_include: cMust,
    visuals: coverV ? [coverV] : [],
    composition: [
      { key: 'foto', text: coverWhy, photo_url: coverV?.url ?? null, fact: marked?.mark ?? null },
      { key: 'titulo', text: a.hook, photo_url: null, fact: null },
      { key: 'oferta', text: cMust.filter(f => f.origin.startsWith('campo:')).map(f => f.text).join(' · '), photo_url: null, fact: priceFact?.text ?? null },
      { key: 'cta', text: cta, photo_url: null, fact: null },
    ],
    cta,
    quality: [
      ...facts4(cMust.filter(f => f.origin.startsWith('campo:'))),
      ...(coverV ? [{ type: 'photo_used' as const, value: coverV.url, label: t(`usa a foto: ${label(coverV.room)}`, `uses the photo: ${label(coverV.room)}`) }] : []),
      { type: 'cta_present', value: cta, label: `CTA: ${cta}` }, noNum,
    ],
  }

  // ── Carrossel ────────────────────────────────────────────────────────────────────────────────────────────
  const [minS, maxS] = cfg.carousel_slides
  const kMust = mustInclude(a.facts, a.marks, a.fieldMap, Math.max(1, maxS - 3))
  const walk = (r: string | null) => { const i = r ? cfg.walk_order.indexOf(r) : -1; return i >= 0 ? i : 99 }
  const middle = photos.filter(p => p.url !== cover?.url && !cfg.avoid_rooms.includes(roomOf(p) ?? ''))
    .map((p, i) => ({ p, i })).sort((x, y) => walk(roomOf(x.p)) - walk(roomOf(y.p)) || x.i - y.i).map(x => x.p)
  // Uma foto por ambiente (sem slide repetido), na ordem natural da visita.
  const seen = new Set<string>()
  const mids = middle.filter(p => { const r = roomOf(p) ?? p.url; if (seen.has(r)) return false; seen.add(r); return true }).slice(0, maxS - 2)
  const kVisuals: Visual[] = [...(coverV ? [coverV] : []), ...mids.map((p, i) => ({ url: p.url, room: roomOf(p), role: t(`slide ${i + 2}`, `slide ${i + 2}`), why: t(`mostra ${label(roomOf(p))}`, `shows ${label(roomOf(p))}`) }))]
  const factSteps = kMust.filter(f => f.origin.startsWith('marca:') || f.origin === `campo:${a.fieldMap.price}`)
  const kSteps: Step[] = [{ key: 'abertura', text: a.hook, photo_url: coverV?.url ?? null, fact: marked?.mark ?? null }]
  for (let i = 0; i < factSteps.length && kSteps.length < maxS - 1; i++) kSteps.push({ key: `etapa_${i + 1}`, text: `${factSteps[i].label}: ${factSteps[i].text}`, photo_url: mids[i]?.url ?? null, fact: factSteps[i].text })
  // Poucos fatos: completa até o mínimo com as fotos que sobraram (cada etapa mostra um ambiente real).
  for (let i = kSteps.length - 1; kSteps.length < minS - 1 && i < mids.length; i++) kSteps.push({ key: `etapa_${kSteps.length}`, text: t(`mostra ${label(roomOf(mids[i]))}`, `shows ${label(roomOf(mids[i]))}`), photo_url: mids[i].url, fact: null })
  kSteps.push({ key: 'cta', text: cta, photo_url: null, fact: null })
  const carousel: FormatDirection = {
    format: 'carousel', ...(photos.length >= minS - 1 ? ok : none(t(`precisa de pelo menos ${minS - 1} fotos`, `needs at least ${minS - 1} photos`))),
    objective: objectiveOf(cfg, 'carousel', a.deal, a.lang), argument: a.why, must_include: kMust, visuals: kVisuals, composition: kSteps, cta,
    quality: [
      { type: 'slides_between', value: [minS, maxS], label: t(`entre ${minS} e ${maxS} slides`, `${minS} to ${maxS} slides`) },
      ...(coverV ? [{ type: 'first_photo' as const, value: coverV.url, label: t(`abre em: ${label(coverV.room)}`, `opens on: ${label(coverV.room)}`) }] : []),
      ...facts4(kMust), { type: 'cta_last', value: cta, label: t('último slide tem a chamada', 'last slide has the call to action') }, noNum,
    ],
  }

  // ── Tour (vídeo do imóvel) ──────────────────────────────────────────────────────────────────────────────
  const byRoom = new Map<string, CatalogPhoto>()
  for (const p of photos) { const r = roomOf(p); if (r && r !== 'outro' && !cfg.avoid_rooms.includes(r) && !byRoom.has(r)) byRoom.set(r, p) }
  const pulled = new Set((a.strengths ? a.marks.flatMap(m => a.strengths!.rooms[m] ?? []) : []))
  const order = [...byRoom.keys()].sort((x, y) => walk(x) - walk(y))
  const tVisuals: Visual[] = order.map(r => ({ url: byRoom.get(r)!.url, room: r, role: pulled.has(r) ? t('destaque', 'highlight') : t('passagem', 'pass-through'), why: pulled.has(r) ? t('ponto forte marcado', 'marked strength') : t('ordem natural da visita', 'natural walk order') }))
  const tour: FormatDirection = {
    format: 'tour', ...(order.length >= 3 ? ok : none(t('precisa de fotos de pelo menos 3 ambientes', 'needs photos of at least 3 rooms'))),
    objective: objectiveOf(cfg, 'tour', a.deal, a.lang), argument: a.why, must_include: mustInclude(a.facts, a.marks, a.fieldMap, 2),
    visuals: tVisuals, composition: order.map(r => ({ key: r, text: label(r), photo_url: byRoom.get(r)!.url, fact: pulled.has(r) ? a.marks.find(m => a.strengths?.rooms[m]?.includes(r)) ?? null : null })),
    cta, experience: a.hook,
    quality: [
      { type: 'order', value: order, label: t(`ordem: ${order.map(label).join(' → ')}`, `order: ${order.map(label).join(' → ')}`) },
      ...tVisuals.filter(v => pulled.has(v.room ?? '')).map(v => ({ type: 'photo_used' as const, value: v.url, label: t(`passa por: ${label(v.room)}`, `goes through: ${label(v.room)}`) })),
      noNum,
    ],
  }

  // ── Mobiliado com IA ────────────────────────────────────────────────────────────────────────────────────
  const sPhoto = cfg.staging_rooms.map(r => byRoom.get(r)).find(Boolean) ?? null
  const style0 = cfg.styles[0]
  const staging: FormatDirection = {
    format: 'staging', ...(sPhoto && style0 ? ok : none(t('sem foto de ambiente que pode ser mobiliado', 'no photo of a room that can be furnished'))),
    objective: objectiveOf(cfg, 'staging', a.deal, a.lang), argument: a.why, must_include: [],
    visuals: sPhoto ? [{ url: sPhoto.url, room: roomOf(sPhoto), role: t('ambiente a mobiliar', 'room to furnish'), why: t('ambiente permitido pela ficha, com foto real', 'room allowed by the playbook, real photo') }] : [],
    composition: sPhoto ? [{ key: 'ambiente', text: label(roomOf(sPhoto)), photo_url: sPhoto.url, fact: null }, { key: 'estilo', text: style0 ? pick(style0.label, a.lang) || style0.key : '', photo_url: null, fact: null }] : [],
    cta, style: style0 ? { key: style0.key, label: pick(style0.label, a.lang) || style0.key, atmosphere: '' } : null,
    quality: [
      ...(sPhoto ? [{ type: 'photo_used' as const, value: sPhoto.url, label: t(`mobilia: ${label(roomOf(sPhoto))}`, `furnishes: ${label(roomOf(sPhoto))}`) }] : []),
      ...(cfg.styles.length ? [{ type: 'style_in' as const, value: cfg.styles.map(s => s.key), label: t('estilo da ficha', 'playbook style') }] : []),
      { type: 'architecture_kept', value: null, label: t('paredes, janelas e vista iguais à foto', 'walls, windows and view unchanged') },
    ],
  }
  return { creative, carousel, tour, staging }
}

/** O que a IA devolve para a direção (na mesma chamada da estratégia). */
export interface AiDirection {
  creative?: { headline?: string; argument?: string }
  carousel?: { argument?: string; steps?: string[] }
  tour?: { argument?: string; experience?: string }
  staging?: { argument?: string; style?: string; atmosphere?: string }
}

export function parseAiDirection(o: unknown): AiDirection {
  const r = (o && typeof o === 'object' ? o : {}) as Record<string, Record<string, unknown> | undefined>
  const s = (v: unknown, m = 300) => str(v, m) || undefined
  return {
    creative: { headline: s(r.creative?.headline, 120), argument: s(r.creative?.argument) },
    carousel: { argument: s(r.carousel?.argument), steps: arr(r.carousel?.steps).map(x => x.slice(0, 160)).slice(0, 8) },
    tour: { argument: s(r.tour?.argument), experience: s(r.tour?.experience, 200) },
    staging: { argument: s(r.staging?.argument), style: s(r.staging?.style, 40), atmosphere: s(r.staging?.atmosphere, 200) },
  }
}

/** Texto da IA só entra se passar na trava; senão corta a frase; sobrou vazio = fica o texto montado dos fatos. */
function safe(text: string | undefined, ctx: ClaimCtx, fallback: string, removed: string[]): string {
  if (!text) return fallback
  if (!textIssues(text, ctx).length) return text
  const c = cutClaims(text, ctx); removed.push(...c.removed)
  return c.text.trim() || fallback
}

/** Junta os textos da IA à direção em código. Fotos, ordem, obrigatórios, CTA e critérios NUNCA vêm da IA. */
export function mergeAiDirection(base: Direction, ai: AiDirection, ctx: ClaimCtx, cfg: DirectionCfg, lang: Lang): { direction: Direction; removed: string[] } {
  const removed: string[] = []
  const d: Direction = JSON.parse(JSON.stringify(base))
  d.creative.argument = safe(ai.creative?.argument, ctx, d.creative.argument, removed)
  const title = d.creative.composition.find(s => s.key === 'titulo')
  if (title) title.text = safe(ai.creative?.headline, ctx, title.text, removed)
  d.carousel.argument = safe(ai.carousel?.argument, ctx, d.carousel.argument, removed)
  // Etapas do meio: a IA reescreve o texto de cada uma, sem mudar quantas são, a foto nem o fato de cada etapa.
  const mid = d.carousel.composition.slice(1, -1)
  ;(ai.carousel?.steps ?? []).forEach((txt, i) => { if (mid[i]) mid[i].text = safe(txt, ctx, mid[i].text, removed) })
  d.tour.argument = safe(ai.tour?.argument, ctx, d.tour.argument, removed)
  d.tour.experience = safe(ai.tour?.experience, ctx, d.tour.experience ?? '', removed)
  d.staging.argument = safe(ai.staging?.argument, ctx, d.staging.argument, removed)
  const st = cfg.styles.find(s => s.key === ai.staging?.style)
  if (st && d.staging.style) {
    d.staging.style = { key: st.key, label: pick(st.label, lang) || st.key, atmosphere: d.staging.style.atmosphere }
    const step = d.staging.composition.find(s => s.key === 'estilo'); if (step) step.text = d.staging.style.label
  }
  if (d.staging.style) d.staging.style.atmosphere = safe(ai.staging?.atmosphere, ctx, d.staging.style.atmosphere, removed)
  return { direction: d, removed }
}

/** Pedido à IA para a direção (anexado ao pedido da estratégia: uma chamada só). */
export function directionPromptPart(base: Direction, cfg: DirectionCfg, lang: Lang): string {
  const mid = base.carousel.composition.slice(1, -1).map((s, i) => `${i + 1}. ${s.text}`).join('\n')
  const styles = cfg.styles.map(s => s.key).join(', ')
  if (lang === 'en') return `
Also write the CREATIVE DIRECTION per format (texts only; photos, order and facts are already decided):
"creative": {"headline": "short title", "argument": "1 sentence"},
"carousel": {"argument": "1 sentence", "steps": [one short text for each of these ${base.carousel.composition.length - 2} steps, same order:\n${mid}]},
"tour": {"argument": "1 sentence", "experience": "1 sentence: what the viewer should feel walking through"},
"staging": {"argument": "1 sentence", "style": one of [${styles}], "atmosphere": "1 sentence, matching the tone"}`
  return `
Escreva também a DIREÇÃO CRIATIVA por formato (só textos; fotos, ordem e fatos já estão decididos):
"creative": {"headline": "título curto", "argument": "1 frase"},
"carousel": {"argument": "1 frase", "steps": [um texto curto para cada uma destas ${base.carousel.composition.length - 2} etapas, na mesma ordem:\n${mid}]},
"tour": {"argument": "1 frase", "experience": "1 frase: o que quem assiste deve sentir ao percorrer"},
"staging": {"argument": "1 frase", "style": um de [${styles}], "atmosphere": "1 frase, no tom pensado"}`
}

/** Toda direção tem os 4 formatos e os 7 campos; todo critério tem tipo conhecido. Usado nos testes e antes de gravar. */
export function directionProblems(d: Direction): string[] {
  const out: string[] = []
  for (const f of FORMATS) {
    const x = d[f]
    if (!x) { out.push(`${f}: faltando`); continue }
    for (const k of ['objective', 'argument', 'must_include', 'visuals', 'composition', 'cta', 'quality'] as const) if (x[k] === undefined) out.push(`${f}.${k}: faltando`)
    for (const c of x.quality) if (!CRITERION_TYPES.includes(c.type)) out.push(`${f}: critério desconhecido ${c.type}`)
    for (const m of x.must_include) if (!/^(campo|marca):/.test(m.origin)) out.push(`${f}: obrigatório sem origem do cadastro (${m.origin})`)
  }
  return out
}
