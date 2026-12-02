// Criativo de oferta (dono, 30/11 (8)): imagem bonita do imóvel para baixar — foto REAL de capa + texto só com dado do
// cadastro (tipo, bairro, quartos, m², preço). A IA não escreve nada na imagem (regra 4): o desenho é do render-format
// (template 'photo'). Preço: R$ 9 avulso; assinante tem 1 por semana incluso e paga R$ 6 nos extras; o nível tira mais.
//
// PURO (sem Deno/rede): testado em scripts/test-offer-creative.mjs.
import { formatPrice, offerHeadline, type OfferLocale, PT_LOCALE } from './carouselOffer.ts'

/** Textos do setor (ficha `config.offer_creative`, regra 6). Sem ficha: genérico, sem rótulo de venda/aluguel. */
export interface OfferCreativeCfg {
  cta?: Record<string, string>
  tag_sale?: Record<string, string>
  tag_rent?: Record<string, string>
  rent_suffix?: Record<string, string>
  deal_field?: string
  rent_values?: string[]
  sale_values?: string[]
}

export type CreativeFormat = 'feed' | 'story'
export const CREATIVE_SIZES: Record<CreativeFormat, { width: number; height: number }> = {
  feed: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
}

const str = (v: unknown): string => {
  if (v === null || v === undefined) return ''
  const t = String(v).trim()
  return ['null', 'undefined', 'nan', '—', '-', '?'].includes(t.toLowerCase()) ? '' : t
}
const num = (v: unknown): number | null => { const s = str(v).replace(',', '.'); return s && Number.isFinite(Number(s)) ? Number(s) : null }
const pick = (m: Record<string, string> | undefined, lang: string): string => str(m?.[lang] ?? m?.pt ?? '')

/** 'sale' | 'rent' | null, lido do campo da ficha (ex.: venda_ou_aluguel = "Aluguel"). Valor desconhecido = null. */
export function dealOf(f: Record<string, unknown>, cfg: OfferCreativeCfg | null | undefined): 'sale' | 'rent' | null {
  const key = cfg?.deal_field
  if (!key) return null
  const v = str(f[key]).toLowerCase()
  if (!v) return null
  if ((cfg?.rent_values ?? []).some(x => v === x.toLowerCase())) return 'rent'
  if ((cfg?.sale_values ?? []).some(x => v === x.toLowerCase())) return 'sale'
  return null
}

export interface CreativeFields { tag: string; eyebrow: string; headline: string; offer: string; cta: string }

/**
 * Texto do criativo. Só campo preenchido e coerente aparece (nunca "R$ —", nunca número inventado):
 *  tag = À venda / Para alugar (se a ficha souber ler) · eyebrow = "3 quartos · 170 m²" · headline = "Apartamento Ipanema"
 *  · offer = preço do cadastro (aluguel com "/mês" da ficha) · cta = da ficha.
 * Devolve null se não há título (sem tipo e sem bairro não dá para fazer um criativo honesto).
 */
export function creativeFields(f: Record<string, unknown>, cfg: OfferCreativeCfg | null | undefined, loc: OfferLocale = PT_LOCALE): CreativeFields | null {
  const headline = offerHeadline(f)
  if (!headline) return null
  const lang = loc.lang
  const deal = dealOf(f, cfg)
  const tag = deal === 'rent' ? pick(cfg?.tag_rent, lang) : deal === 'sale' ? pick(cfg?.tag_sale, lang) : ''
  const facts: string[] = []
  const q = num(f.quartos)
  if (q !== null && q > 0 && q < 30) facts.push(lang === 'en' ? `${q} ${q === 1 ? 'bedroom' : 'bedrooms'}` : `${q} ${q === 1 ? 'quarto' : 'quartos'}`)
  const m2 = num(f.m2)
  const usd = loc.currency.trim() === '$'
  if (usd) { if (m2 !== null && m2 >= 100 && m2 <= 30000) facts.push(`${m2.toLocaleString('en-US')} sq ft`) }
  else if (m2 !== null && m2 >= 10 && m2 <= 2000) facts.push(`${m2} m²`)
  const price = formatPrice(f.preco, loc)
  const offer = price ? (deal === 'rent' ? `${price}${pick(cfg?.rent_suffix, lang)}` : price) : ''
  const cta = pick(cfg?.cta, lang) || (lang === 'en' ? 'Learn more' : 'Saiba mais')
  return { tag, eyebrow: facts.join(' · '), headline, offer, cta }
}

/** Início da semana ISO (segunda 00:00 UTC) — o "1 por semana incluso" vale por semana de segunda a domingo. */
export function isoWeekStart(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  const dow = (x.getUTCDay() + 6) % 7 // segunda = 0
  x.setUTCDate(x.getUTCDate() - dow)
  return x
}

/** Início do mês (dia 1, 00:00 UTC) — o avatar incluso do assinante vale 1 por mês (dono, 02/12). */
export function monthStart(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))
}

export type CreativePay = 'exempt' | 'included' | 'addon' | 'need_purchase' | 'blocked'

/**
 * Como esta geração é paga. Ordem: conta bloqueada → nada; liberada à mão/antiga → não paga; assinante com o incluso da
 * semana ainda livre → incluso; tem criativo comprado → usa 1; senão → precisa comprar (nada é gerado nem cobrado).
 */
export function creativePayment(s: { blocked: boolean; exempt: boolean; member: boolean; includedUsedThisWeek: number; credits: number }): CreativePay {
  if (s.blocked) return 'blocked'
  if (s.exempt) return 'exempt'
  if (s.member && s.includedUsedThisWeek < 1) return 'included'
  if (s.credits > 0) return 'addon'
  return 'need_purchase'
}
