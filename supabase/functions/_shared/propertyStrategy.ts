// Estratégia por imóvel (PR 1 da frente "Do imóvel à oportunidade", dono 02/12): cada imóvel vira um plano de divulgação
// curto, versionado e barato — ÂNGULO (escolhido em código, itemMemory.pickAngle), PARA QUEM (marcas do corretor, só tom),
// POR QUÊ e CHAMADA (a IA escreve 1 vez, presa aos fatos), FATOS COM ORIGEM, O QUE FALTA e PEÇAS SUGERIDAS (ficha).
// Mesma entrada = mesma assinatura (inputSig) = nenhuma chamada nova de IA. Dado insuficiente = a estratégia pede o que
// falta em vez de inventar. Tudo de setor vem da ficha (config.property_strategy + catalog_fields + content_rules, regra 6).
//
// PURO (sem Deno/rede): testado em scripts/test-property-strategy.mjs.
import { photosSig } from './photoSpaces.ts'
import { type ClaimCtx, textIssues, cutClaims } from './claimLock.ts'
import type { AngleDef } from './itemMemory.ts'

export type Lang = 'pt' | 'en'
export type PieceKey = 'creative' | 'carousel' | 'tour' | 'staging'
export const PIECE_KEYS: PieceKey[] = ['creative', 'carousel', 'tour', 'staging']
export const STRATEGY_PROMPT_VERSION = 1

export interface Fact { text: string; origin: string; label: string }
export interface Missing { field: string; label: string }
export interface Signal { id: string; title: string; source_url: string | null; source_name: string | null }

export interface StrategyCfg {
  /** Campos que a estratégia pede quando faltam (na ordem de importância). */
  required: string[]
  /** Ângulo → peças sugeridas (na ordem). */
  pieces: Record<string, PieceKey[]>
  default_pieces: PieceKey[]
  /** Mínimo de fotos para o tour aparecer como sugestão. */
  tour_min_photos: number
  /** Campos que nunca viram fato exibido (texto longo, links). Os privados da ficha já ficam de fora sempre. */
  hidden_fields: string[]
}

const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : typeof v === 'number' && Number.isFinite(v) ? String(v) : '')
const keyOk = (k: unknown): k is string => typeof k === 'string' && /^[a-z_0-9]{1,40}$/.test(k)

export function strategyCfgFrom(config: unknown): StrategyCfg | null {
  const s = ((config && typeof config === 'object' ? config : {}) as { property_strategy?: Record<string, unknown> }).property_strategy
  if (!s || typeof s !== 'object') return null
  const pk = (v: unknown): PieceKey[] => (Array.isArray(v) ? v.filter((x): x is PieceKey => PIECE_KEYS.includes(x as PieceKey)) : [])
  const pieces: Record<string, PieceKey[]> = {}
  for (const [k, v] of Object.entries(s.pieces && typeof s.pieces === 'object' ? s.pieces as Record<string, unknown> : {})) if (keyOk(k) && pk(v).length) pieces[k] = pk(v)
  const n = (v: unknown, d: number, max: number) => { const x = Number(v); return Number.isFinite(x) && x >= 0 && x <= max ? Math.floor(x) : d }
  return {
    required: (Array.isArray(s.required) ? s.required : []).filter(keyOk).slice(0, 12),
    pieces,
    default_pieces: pk(s.default_pieces).length ? pk(s.default_pieces) : ['creative'],
    tour_min_photos: n(s.tour_min_photos, 4, 40),
    hidden_fields: (Array.isArray(s.hidden_fields) ? s.hidden_fields : []).filter(keyOk),
  }
}

/** Definição de campo da ficha (catalog_fields.required/optional): rótulo por idioma, tipo e se é privado. */
export interface FieldDef { key: string; label: string; type: string; private: boolean }
export function fieldDefsFrom(config: unknown, lang: Lang): FieldDef[] {
  const cf = ((config && typeof config === 'object' ? config : {}) as { catalog_fields?: { required?: unknown; optional?: unknown } }).catalog_fields
  const all = [...(Array.isArray(cf?.required) ? cf!.required as unknown[] : []), ...(Array.isArray(cf?.optional) ? cf!.optional as unknown[] : [])]
  return all.flatMap((x): FieldDef[] => {
    const o = (x && typeof x === 'object' ? x : {}) as { key?: unknown; label?: unknown; type?: unknown; private?: unknown }
    if (!keyOk(o.key)) return []
    const l = o.label && typeof o.label === 'object' ? o.label as Record<string, unknown> : {}
    return [{ key: o.key, label: str(l[lang], 80) || str(l.pt, 80) || o.key, type: str(o.type, 20) || 'text', private: o.private === true }]
  })
}

const filled = (v: unknown) => (Array.isArray(v) ? v.some(x => str(x)) : str(v) !== '')

/** Campos que podem aparecer/ser usados: tira os privados da ficha (ex.: endereço) — nunca vão para a IA nem para a tela. */
export function publicFields(fields: Record<string, unknown> | null | undefined, defs: FieldDef[]): Record<string, unknown> {
  const priv = new Set(defs.filter(d => d.private).map(d => d.key))
  return Object.fromEntries(Object.entries(fields ?? {}).filter(([k]) => !priv.has(k)))
}

/**
 * Fatos com ORIGEM: cada campo preenchido do cadastro (campo:<chave>), cada marca do corretor (marca:<texto>) e cada sinal
 * de mercado com link (sinal:<url>). Campos privados, longos (descrição) e links não viram fato exibido.
 */
export function collectFacts(fields: Record<string, unknown>, defs: FieldDef[], marks: string[], signals: Signal[], cfg: StrategyCfg | null): Fact[] {
  const out: Fact[] = []
  const byKey = new Map(defs.map(d => [d.key, d]))
  const hidden = new Set(cfg?.hidden_fields ?? [])
  const markFields = new Set<string>()
  for (const d of defs) if (d.type === 'multi_select') markFields.add(d.key)
  for (const [k, v] of Object.entries(fields)) {
    const d = byKey.get(k)
    if (d?.private || hidden.has(k) || markFields.has(k) || d?.type === 'url' || Array.isArray(v)) continue
    const t = str(v, 160)
    if (!t) continue
    out.push({ text: t, origin: `campo:${k}`, label: d?.label ?? k })
  }
  for (const m of marks) out.push({ text: m, origin: `marca:${m}`, label: m })
  for (const s of signals) if (s.source_url && /^https?:\/\//.test(s.source_url) && str(s.title)) out.push({ text: str(s.title, 200), origin: `sinal:${s.source_url}`, label: s.source_name || 'sinal' })
  return out
}

/** O que falta para uma estratégia boa: campos obrigatórios da estratégia vazios + "nenhum ponto forte marcado". */
export function missingInfo(cfg: StrategyCfg | null, fields: Record<string, unknown>, defs: FieldDef[], marks: string[], lang: Lang): Missing[] {
  const byKey = new Map(defs.map(d => [d.key, d]))
  const out: Missing[] = (cfg?.required ?? []).filter(k => !filled(fields[k])).map(k => ({ field: k, label: byKey.get(k)?.label ?? k }))
  if (!marks.length) out.push({ field: '_marcas', label: lang === 'en' ? 'Mark at least one strength of the property' : 'Marque pelo menos um ponto forte do imóvel' })
  return out
}

/** Peças sugeridas pelo ângulo (ficha). Tour só com fotos suficientes; mobiliado só se existe foto (a tela decide o cômodo). */
export function suggestPieces(angleKey: string | null, cfg: StrategyCfg | null, photoCount: number): PieceKey[] {
  const base = (angleKey && cfg?.pieces[angleKey]) || cfg?.default_pieces || ['creative']
  return base.filter(p => (p === 'tour' ? photoCount >= (cfg?.tour_min_photos ?? 4) : p === 'staging' ? photoCount > 0 : true))
}

/** Assinatura da entrada: campos públicos + marcas + fotos + sinais + versão do pedido. Mudou = estratégia desatualizada. */
export function inputSig(a: { fields: Record<string, unknown>; marks: string[]; photoUrls: string[]; signalIds: string[]; angle: string | null; lang: Lang }): string {
  const canon = (v: unknown): string => Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object'
    ? `{${Object.keys(v as object).sort().map(k => `${k}:${canon((v as Record<string, unknown>)[k])}`).join(',')}}` : JSON.stringify(v ?? null)
  return photosSig([
    `v${STRATEGY_PROMPT_VERSION}`, a.lang, a.angle ?? '-', canon(a.fields), canon([...a.marks].sort()), canon([...a.signalIds].sort()), ...a.photoUrls,
  ])
}

/** Pedido à IA: só o "porquê" (2 frases) e a chamada (1 frase), presos aos fatos. Sem número que não esteja nos fatos. */
export function strategyPrompt(a: { lang: Lang; business: string; itemTitle: string; angle: AngleDef | null; audience: string[]; facts: Fact[]; lessons?: string }): string {
  const facts = a.facts.map(f => `- ${f.label}: ${f.text}`).join('\n')
  if (a.lang === 'en') return `You plan the marketing of ONE property for the real estate agency "${a.business}". Property: ${a.itemTitle}.
FACTS (the only things you may state):
${facts}
${a.angle ? `ANGLE (already chosen): ${a.angle.label} — ${a.angle.prompt}` : 'ANGLE: none chosen; use the strongest fact.'}
${a.audience.length ? `TONE FOR (never label the audience): ${a.audience.join(', ')}` : ''}${a.lessons ?? ''}
Write JSON only: {"why": "2 short sentences: why this angle sells THIS property, citing facts", "hook": "1 short sentence to open the posts"}.
Rules: no number, price, size or claim that is not in the facts; no market superlatives; no promise of appreciation, return or visit.`
  return `Você planeja a divulgação de UM imóvel da imobiliária "${a.business}". Imóvel: ${a.itemTitle}.
FATOS (só isto pode ser afirmado):
${facts}
${a.angle ? `ÂNGULO (já escolhido): ${a.angle.label} — ${a.angle.prompt}` : 'ÂNGULO: nenhum escolhido; use o fato mais forte.'}
${a.audience.length ? `TOM PENSADO PARA (nunca rotule o público): ${a.audience.join(', ')}` : ''}${a.lessons ?? ''}
Responda só JSON: {"why": "2 frases curtas: por que este ângulo vende ESTE imóvel, citando os fatos", "hook": "1 frase curta para abrir as peças"}.
Regras: nenhum número, preço, metragem ou característica que não esteja nos fatos; nada de superlativo de mercado; não prometa valorização, retorno nem visita.`
}

export function parseStrategy(raw: string): { why: string; hook: string } | null {
  let o: unknown = null
  try { o = JSON.parse(raw) } catch { const m = raw.match(/\{[\s\S]*\}/); if (m) { try { o = JSON.parse(m[0]) } catch { /* */ } } }
  const r = (o && typeof o === 'object' ? o : {}) as { why?: unknown; hook?: unknown }
  const why = str(r.why, 500), hook = str(r.hook, 200)
  return why && hook ? { why, hook } : null
}

/** Problemas do texto (número/afirmação sem fonte), pela mesma trava das peças. Vazio = válido. */
export function strategyIssues(t: { why: string; hook: string }, ctx: ClaimCtx): string[] {
  return [...new Set([...textIssues(t.why, ctx), ...textIssues(t.hook, ctx)])]
}

/** Último recurso: corta a frase com problema; se sobrar vazio, monta o texto só com fatos (nada inventado). */
export function safeText(t: { why: string; hook: string }, ctx: ClaimCtx, fallback: { why: string; hook: string }): { why: string; hook: string; removed: string[] } {
  const w = cutClaims(t.why, ctx), h = cutClaims(t.hook, ctx)
  return { why: w.text.trim() || fallback.why, hook: h.text.trim() || fallback.hook, removed: [...w.removed, ...h.removed] }
}

/** Texto só com fatos (sem IA): usado quando a IA está pausada, falhou ou não passou na trava 2 vezes. */
export function factsOnlyText(angle: AngleDef | null, marks: string[], itemTitle: string, lang: Lang): { why: string; hook: string } {
  const top = marks.slice(0, 2)
  if (lang === 'en') return {
    why: angle ? `Show this property through "${angle.label}"${top.length ? `, starting with what the agent marked: ${top.join(', ')}` : ''}.` : `Show the facts of this property${top.length ? `: ${top.join(', ')}` : ''}.`,
    hook: top[0] ? `${itemTitle} — ${top[0]}.` : `${itemTitle}.`,
  }
  return {
    why: angle ? `Mostrar este imóvel por "${angle.label}"${top.length ? `, começando pelo que o corretor marcou: ${top.join(', ')}` : ''}.` : `Mostrar os fatos deste imóvel${top.length ? `: ${top.join(', ')}` : ''}.`,
    hook: top[0] ? `${itemTitle} — ${top[0]}.` : `${itemTitle}.`,
  }
}

/** Correção do cliente: só ângulo válido da ficha, textos curtos. Devolve null se não há nada válido. */
export function cleanEdit(e: unknown, angleKeys: string[]): { angle?: string; why?: string; hook?: string } | null {
  const o = (e && typeof e === 'object' ? e : {}) as Record<string, unknown>
  const out: { angle?: string; why?: string; hook?: string } = {}
  if (typeof o.angle === 'string' && angleKeys.includes(o.angle)) out.angle = o.angle
  if (str(o.why)) out.why = str(o.why, 500)
  if (str(o.hook)) out.hook = str(o.hook, 200)
  return Object.keys(out).length ? out : null
}
