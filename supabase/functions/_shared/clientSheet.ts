// Ficha do cliente (piloto do motion, M2 — dono, 07/12): o briefing vira uma ficha organizada, a entrada do Diretor
// Criativo (escolha de estilo + storyboard). Só usa o que o cliente respondeu: nada é inventado; número só entra se o
// cliente confirmou que é real; o que falta aparece em `missing`. A cópia da tela (src/lib/clientSheet.ts) é IDÊNTICA.
// PURO (sem Deno/rede).
import { ALL_FIELDS } from './presentationForm.ts'
import { beatPlan, videoType } from './videoTypes.ts'

type A = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()) : [])

export type Format = '9:16' | '16:9' | '9:16 + 16:9'
/** Formato pelos canais que o cliente marcou: redes e WhatsApp → vertical; site, LinkedIn, propostas e reuniões → horizontal. */
export function formatFor(channels: string[]): { format: Format; why: string } {
  const vertical = channels.some(c => ['instagram', 'whatsapp'].includes(c))
  const horizontal = channels.some(c => ['site', 'linkedin', 'proposta', 'reuniao'].includes(c))
  if (vertical && horizontal) return { format: '9:16 + 16:9', why: 'usa em redes/WhatsApp e em site/propostas' }
  if (horizontal) return { format: '16:9', why: 'usa em site, LinkedIn, propostas ou reuniões' }
  return { format: '9:16', why: vertical ? 'usa em redes sociais ou WhatsApp' : 'canal não informado: vertical por padrão (redes)' }
}

export interface ClientSheet {
  business: { name: string; segment: string; city: string; website: string; instagram: string; goals: string }
  offer: { summary: string; products: string[]; price_range: string }
  audience: string; problem: string; differentials: string
  proof: string | null
  goal: string; channels: string[]; tone: string; language: string
  video: { seconds: number; type: string | null; type_name: string | null; format: Format; format_why: string; styles: string[]; plan: { from: number; to: number; title: string; what: string }[] }
  type_answers: Record<string, string>
  cta: string; contact: string
  brand: { logo: string | null; colors: string; photos: string[] }
  sound: { music: string; sfx: string; logo_corner: boolean; reference: string; avoid: string }
  product_photos: string[]  // Product Showcase (09/12): o produto vem SEMPRE destas fotos reais
  notes: string
  missing: string[]
}

const TYPE_KEYS = ['hero_item', 'offer_details', 'offer_deadline', 'event_info', 'company_story', 'sales_context', 'pitch_offer', 'pitch_reach', 'product_name', 'product_specs', 'scene', 'scene_note', 'lifestyle_setting', 'detail_focus', 'launch_info']

/** Briefing (respostas já validadas) + duração do pacote → ficha do cliente. */
export function buildSheet(a: A, seconds: number): ClientSheet {
  const t = videoType(a.video_type)
  const channels = list(a.channels)
  const f = formatFor(channels)
  const proofOk = !!str(a.proof) && a.proof_confirmed === true
  const sheet: ClientSheet = {
    business: { name: str(a.business_name), segment: str(a.segment), city: str(a.city), website: str(a.website), instagram: str(a.instagram), goals: str(a.company_goals) },
    offer: { summary: str(a.offer), products: list(a.products), price_range: str(a.price_range) },
    audience: str(a.audience), problem: str(a.problem), differentials: str(a.differentials),
    proof: proofOk ? str(a.proof) : null,
    goal: str(a.goal), channels, tone: str(a.tone), language: str(a.video_language) || 'pt',
    video: {
      seconds, type: t?.key ?? null, type_name: t?.name.pt ?? null, format: f.format, format_why: f.why, styles: t?.styles ?? [],
      plan: t ? beatPlan(t.key, seconds).map(x => ({ from: x.from, to: x.to, title: x.title.pt, what: x.what.pt })) : [],
    },
    type_answers: Object.fromEntries(TYPE_KEYS.filter(k => str(a[k])).map(k => [k, str(a[k])])),
    cta: str(a.cta), contact: str(a.contact),
    brand: { logo: str(a.logo) || null, colors: str(a.brand_colors), photos: list(a.photos) },
    // Som e marca (09/12): logo no canto vem LIGADO quando o cliente não escolheu. Sem narração nem legenda (09/12 (7)).
    sound: { music: str(a.music_mood), sfx: str(a.sound_ideas), logo_corner: a.logo_corner !== 'nao', reference: str(a.reference_url), avoid: str(a.avoid) },
    product_photos: list(a.product_photos),
    notes: str(a.notes),
    missing: [],
  }
  const m = sheet.missing
  if (!t) m.push('tipo de vídeo')
  if (!sheet.brand.logo) m.push(sheet.sound.logo_corner ? 'logo (obrigatório: o vídeo leva o logo no canto)' : 'logo (o vídeo sai com o nome da empresa em texto)')
  if (!sheet.sound.music) m.push('clima da música')
  if (!sheet.brand.colors) m.push('cores da marca (o Diretor Criativo propõe a partir do logo/estilo)')
  if (!sheet.offer.products.length) m.push('lista de produtos/serviços')
  if (!channels.length) m.push('onde vai usar (formato escolhido por padrão)')
  if (str(a.proof) && !proofOk) m.push('números sem confirmação: ficam FORA do vídeo')
  if (a.line === 'showcase' && sheet.product_photos.length < 3) m.push('fotos reais do produto (mínimo 3)')
  return sheet
}

const labelOf = (key: string) => ALL_FIELDS.find(f => f.key === key)?.label.pt.replace(/\s*\(opcional\)$/, '') ?? key
const optionOf = (key: string, v: string) => ALL_FIELDS.find(f => f.key === key)?.options?.find(o => o.value === v)?.label.pt ?? v

/** A ficha em texto, para o Diretor Criativo (e para o dono conferir). */
export function sheetText(s: ClientSheet): string {
  const L: string[] = []
  const add = (k: string, v: string | null | undefined) => { if (v) L.push(`- **${k}:** ${v}`) }
  L.push(`# Ficha do cliente — ${s.business.name || '—'}`, '')
  L.push('## Empresa'); add('Objetivos da empresa', s.business.goals); add('Segmento', s.business.segment); add('Cidade', s.business.city); add('Site', s.business.website); add('Instagram', s.business.instagram)
  L.push('', '## O que vende'); add('Resumo', s.offer.summary); if (s.offer.products.length) add('Produtos/serviços', s.offer.products.join(' · ')); add('Faixa de preço', s.offer.price_range)
  L.push('', '## Para quem e por quê'); add('Público', s.audience); add('Problema que resolve', s.problem); add('Diferenciais', s.differentials); add('Provas (confirmadas pelo cliente)', s.proof)
  L.push('', '## O vídeo')
  add('Tipo', s.video.type_name); add('Duração', `${s.video.seconds} s`); add('Formato', `${s.video.format} (${s.video.format_why})`)
  add('Objetivo', optionOf('goal', s.goal)); add('Tom', optionOf('tone', s.tone)); add('Idioma', optionOf('video_language', s.language)); if (s.channels.length) add('Canais', s.channels.map(c => optionOf('channels', c)).join(', '))
  if (s.video.styles.length) add('Estilos sugeridos', s.video.styles.join(', '))
  for (const [k, v] of Object.entries(s.type_answers)) add(labelOf(k), k === 'scene' ? `${optionOf('scene', v)}${v === 'auto' ? ' — o Cérebro 01 escolhe o cenário pelo tipo de produto' : ''}` : v)
  if (s.product_photos.length) { L.push('', '## Produto (Product Showcase)'); add('Fotos reais do produto', `${s.product_photos.length}`); L.push('- **Regra:** o produto é sempre o das fotos (cor, veio, acabamento e medidas nunca inventados); no Lifestyle só o ambiente em volta pode ser criado.') }
  if (s.video.plan.length) { L.push('', '## Roteiro-base (ponto de partida)'); for (const p of s.video.plan) L.push(`${p.from}–${p.to} s · **${p.title}** — ${p.what}`) }
  L.push('', '## Som, estilo e marca'); add('Música', optionOf('music_mood', s.sound.music)); add('Sons pedidos pelo cliente', s.sound.sfx)
  L.push('- **Narração:** nenhuma (dono, 09/12 (7)). O som é música + ambiente + efeitos do material ou mecânicos, casados com a imagem; o áudio reforça a imagem, não compete.')
  add('Logo no canto', s.sound.logo_corner ? 'sim — pequeno, discreto, canto inferior direito, o vídeo todo (some na abertura e no final, onde o logo aparece grande); sempre no Higgsedit' : 'não')
  add('Vídeo de referência', s.sound.reference); add('NÃO pode aparecer', s.sound.avoid)
  L.push('', '## Chamada e marca'); add('Chamada', s.cta); add('Contato no vídeo', s.contact); add('Logo', s.brand.logo ? 'enviado' : null); add('Cores', s.brand.colors); if (s.brand.photos.length) add('Fotos', `${s.brand.photos.length}`); add('Observações', s.notes)
  if (s.missing.length) { L.push('', '## Falta / atenção'); for (const x of s.missing) L.push(`- ${x}`) }
  L.push('', '_Regra: texto, logo e números só do que está nesta ficha (nada inventado). Texto, logo e gráficos sempre no Higgsedit._')
  return L.join('\n')
}
