/**
 * catalog-package — Fase 3+4 Etapa A (A3): botão "Gerar pacote" de um item
 * do catálogo (ex: "Meus imóveis"). Gera as peças de `config.production_recipes`
 * da ficha do setor como RASCUNHOS em marketing_ai_test_content — o MESMO
 * caminho que já publica de verdade (aprovar em agent-actions chama
 * publishToInstagram). Nunca publica sozinho.
 *
 * Só produz hoje as receitas cuja mídia já dá pra montar sem depender de
 * material que ainda não existe: fotos reais do catálogo, lugares reais
 * do OpenStreetMap ou card de texto/gráfico (sem imagem genérica de IA
 * desde 2026-10-14). Receitas que precisam de material E autorização do
 * cliente (prova social/marca pessoal) ficam de fora — não tem como
 * "Gerar pacote" preencher isso sozinho (ver ficha, campo `descricao`).
 *
 * Agendamento: espalha as peças pelas próximas 3 semanas respeitando (1) o
 * teto de 1-2 peças/dia que o planejador semanal já usa e (2) o peso de
 * cada pilar (config.pillars) — nunca deixa um pilar sozinho lotar a
 * semana. A MESMA lógica de ocupação por pilar também é lida (não escrita)
 * por planWeekForCompany em creative-generate, pra o cron semanal não
 * empilhar mais conteúdo em cima do que o pacote já agendou.
 */
import { CONTENT_POSTS_OFF, contentPostsOffBody, isContentPostsOn } from '../_shared/contentPosts.ts'
import { coverRoomsWithMarks, hookLine, itemMarks, markedPhoto, strengthsCfgFrom, type StrengthsCfg } from '../_shared/strengths.ts'
import { captionExtrasLine, captionFieldsFrom, type CaptionField } from '../_shared/captionFields.ts'
import { angleLine, angleOfBrief, audienceOf, itemAnglesCfgFrom, pickAngle, type ItemAnglesCfg } from '../_shared/itemMemory.ts'
import { loadLessons, lessonsBlock } from '../_shared/contentLessons.ts'
import { buildPickReason, cleanItemPick, fetchItemCfg, availabilityOf, ownerBlockMessage, saveItemPick, type PickItem } from '../_shared/itemService.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { requirePaidAccess } from '../_shared/access.ts'
import { beginCostOperation, trackUsage, withCostScope } from '../_shared/costScope.ts'
import { applyQueroLock, cleanLabels, dropUnknownPilar, fetchSSPillars } from '../_shared/slotIntent.ts'
import { decideVideoCta } from '../_shared/videoCta.ts'
import { buildGuidedVisitSlides, buildLivingCostSlides, guidedCfgFrom, type GuidedCfg } from '../_shared/guidedVisit.ts'
import { chooseCta, editorialRulesFrom, stripExperiential, swapCtaText, type EditorialRules } from '../_shared/editorialRules.ts'
import { weekStartOf } from '../_shared/themeDedupe.ts'
import { stripInternalNotes, internalNotesNotice, EMPTY_CAPTION_NOTICE } from '../_shared/internalNotes.ts'
import { ensureNearby, fetchNearbyConfig, fmtDistance, priorityCategories, topPlaces } from '../_shared/nearbyPlaces.ts'
import { buildNearbySlides, buildOfferSlides, pickCoverPhoto, type CoverRooms, type OfferLocale, type OfferSlide } from '../_shared/carouselOffer.ts'
import { allowedValues } from '../_shared/numberGuard.ts'
import { complianceNotice, cutPublicText, publicTextPromptRule, publicTextRules, type PublicTextRules } from '../_shared/compliance.ts'
import { claimPromptRule, captionRewritePrompt, claimCtx, claimNotice, cutClaims, cutHashtags, itemFacts, lockText } from '../_shared/claimLock.ts'
import { claudeBody, textOf, MODEL_WRITE } from '../_shared/aiModels.ts'
import { aiPausedBody, aiPausedDecision, isAiPaused } from '../_shared/aiPaused.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
type SupaClient = ReturnType<typeof createClient>


interface Photo { url: string; path: string }
interface CatalogMeta { photos?: Photo[]; staged_photos?: Photo[]; fields?: Record<string, unknown> }
interface RecipeGroup { recipes: string[]; fonte_midia: string; descricao: string }
interface FichaConfig { itemAngles: ItemAnglesCfg | null; strengths: StrengthsCfg | null; captionFields: CaptionField[]; pillars: Record<string, number>; production_recipes: Record<string, { etapa_a?: RecipeGroup; etapa_b?: RecipeGroup }>; vocabulary: Record<string, string>; stagingDisclosure: string; ctas: { sem_automacao?: unknown } | null; marketClaims: string[] | null; coverRooms: CoverRooms | null; fieldMap: { price?: string; bedrooms?: string; location?: string; money?: string[] } | null; claimCtx: { terms: string[]; context: string[] } | null; publicText: PublicTextRules | null; publicTextRule: string; currency: string; editorial: EditorialRules; guided: { pt: GuidedCfg | null; en: GuidedCfg | null } }

async function callClaude(anthropicKey: string, prompt: string, maxTokens = 700): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(claudeBody(MODEL_WRITE, { max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] })),
  })
  if (!res.ok) throw new Error(`Claude error: ${await res.text()}`)
  const data = await res.json()
  trackUsage(MODEL_WRITE, data.usage)   // etapa A: custo real da peça (cada chamada soma na operação da peça)
  return textOf(data).replace(/```(?:json)?\n?/g, '').trim()
}
function parseObj(raw: string): Record<string, unknown> {
  try { return JSON.parse(raw) } catch { /* */ }
  const m = raw.match(/\{[\s\S]*\}/)
  if (m) { try { return JSON.parse(m[0]) } catch { /* */ } }
  return {}
}

async function fetchFichaConfig(admin: SupaClient, verticalKey: string | null): Promise<FichaConfig | null> {
  if (!verticalKey || verticalKey === 'generico') return null
  try {
    const { data } = await admin.from('vertical_playbooks').select('config').eq('key', verticalKey).eq('enabled', true).maybeSingle()
    const c = (data?.config ?? {}) as Record<string, unknown>
    if (!c.production_recipes) return null
    const disclosure = String((c.virtual_staging as { disclosure?: string } | undefined)?.disclosure ?? '').slice(0, 200)
    return { editorial: editorialRulesFrom(c), guided: { pt: guidedCfgFrom(c, 'pt'), en: guidedCfgFrom(c, 'en') }, itemAngles: itemAnglesCfgFrom(c), strengths: strengthsCfgFrom(c), captionFields: captionFieldsFrom(c, 'pt'), pillars: (c.pillars ?? {}) as Record<string, number>, production_recipes: c.production_recipes as FichaConfig['production_recipes'], vocabulary: (c.vocabulary ?? {}) as Record<string, string>, stagingDisclosure: disclosure, ctas: c.ctas && typeof c.ctas === 'object' ? c.ctas as { sem_automacao?: unknown } : null,
      // Trava de afirmação de mercado (claimLock): termos e campos de preço/quartos vêm da ficha (regra 6).
      marketClaims: ((c.opportunity_texts as { market_claims?: { pt?: unknown } } | undefined)?.market_claims?.pt as string[] | undefined)?.filter(x => typeof x === 'string' && x.trim()) ?? null,
      // Capa pelos cômodos da ficha (tour.room_priority / avoid_rooms), igual ao tour em vídeo — nunca a 1ª foto no escuro.
      coverRooms: (() => { const t = (c.tour ?? {}) as { room_priority?: unknown; avoid_rooms?: unknown }; const a = (v: unknown) => (Array.isArray(v) ? v.filter((y): y is string => typeof y === 'string' && !!y.trim()) : []); return a(t.room_priority).length || a(t.avoid_rooms).length ? { priority: a(t.room_priority), avoid: a(t.avoid_rooms) } : null })(),
      fieldMap: c.opportunity_fields && typeof c.opportunity_fields === 'object' ? c.opportunity_fields as { price?: string; bedrooms?: string; location?: string; money?: string[] } : null,
      // Etapa 1B: frases que rotulam quem pode comprar/alugar ou prometem resultado (ficha: compliance.public_text).
      publicText: publicTextRules(c, String(c.default_language ?? 'pt')), publicTextRule: publicTextPromptRule(c, String(c.default_language ?? 'pt')),
      currency: typeof c.currency === 'string' && c.currency.trim() ? c.currency.trim().slice(0, 6) : 'R$',
      claimCtx: (() => { const x = (c.opportunity_texts as { market_claims_ctx?: { pt?: { terms?: unknown; context?: unknown } } } | undefined)?.market_claims_ctx?.pt; const a = (v: unknown) => (Array.isArray(v) ? v.filter((y): y is string => typeof y === 'string' && !!y.trim()) : []); return x && a(x.terms).length ? { terms: a(x.terms), context: a(x.context) } : null })() }
  } catch { return null }
}

// ── Motor de agendamento (duplicado de propósito — mesma lógica que
// planWeekForCompany em creative-generate lê, convenção do projeto: sem lib
// compartilhada entre functions) ──────────────────────────────────────────
function isoDate(d: Date): string { return d.toISOString().slice(0, 10) }
function candidateDates(daysAhead: number): string[] {
  const out: string[] = []; const now = new Date()
  for (let i = 0; i < daysAhead; i++) { const d = new Date(now); d.setUTCDate(now.getUTCDate() + i); out.push(isoDate(d)) }
  return out
}
function weekKeyOf(dateIso: string): string {
  const d = new Date(dateIso + 'T00:00:00Z')
  const day = d.getUTCDay()
  const monday = new Date(d); monday.setUTCDate(d.getUTCDate() - ((day + 6) % 7))
  return isoDate(monday)
}
// Capacidade média de referência (1-2 posts/dia × 7) — só serve pra calcular
// o teto de cada pilar a partir do peso da ficha, não é um limite real.
const WEEK_CAPACITY_BASELINE = 10
function pillarCap(weightPct: number): number { return Math.max(1, Math.round(WEEK_CAPACITY_BASELINE * (weightPct / 100))) }

interface Occupancy { perDay: Record<string, number>; perPillarWeek: Record<string, Record<string, number>> }
async function getOccupancy(admin: SupaClient, companyId: string, dates: string[]): Promise<Occupancy> {
  const { data } = await admin.from('marketing_ai_test_content').select('planned_for, pillar').eq('company_id', companyId).in('planned_for', dates)
  const occ: Occupancy = { perDay: {}, perPillarWeek: {} }
  for (const row of (data ?? []) as { planned_for: string | null; pillar: string | null }[]) {
    if (!row.planned_for) continue
    occ.perDay[row.planned_for] = (occ.perDay[row.planned_for] ?? 0) + 1
    if (row.pillar) {
      const wk = weekKeyOf(row.planned_for)
      occ.perPillarWeek[wk] = occ.perPillarWeek[wk] ?? {}
      occ.perPillarWeek[wk][row.pillar] = (occ.perPillarWeek[wk][row.pillar] ?? 0) + 1
    }
  }
  return occ
}
// Acha a data mais próxima (até 3 semanas à frente) com espaço no dia
// (<2 peças) e dentro do teto do pilar naquela semana. Reserva na conta
// local pra próxima chamada dentro do mesmo lote já enxergar a ocupação.
// Nunca deixa vazio — estourando as 3 semanas, usa o último dia mesmo assim.
function pickSlot(dates: string[], occ: Occupancy, pillar: string, pillarWeightPct: number): { date: string; overCapacity: boolean } {
  const cap = pillarCap(pillarWeightPct)
  for (const date of dates) {
    const dayCount = occ.perDay[date] ?? 0
    if (dayCount >= 2) continue
    const wk = weekKeyOf(date)
    const pillarCount = occ.perPillarWeek[wk]?.[pillar] ?? 0
    if (pillarCount >= cap) continue
    occ.perDay[date] = dayCount + 1
    occ.perPillarWeek[wk] = occ.perPillarWeek[wk] ?? {}
    occ.perPillarWeek[wk][pillar] = pillarCount + 1
    return { date, overCapacity: false }
  }
  const last = dates[dates.length - 1]
  occ.perDay[last] = (occ.perDay[last] ?? 0) + 1
  return { date: last, overCapacity: true }
}

// ── Geração de texto por peça (1 função parametrizada em vez de 5 quase
// iguais — reuso normal DENTRO do arquivo, não é a lib compartilhada ENTRE
// functions que o projeto evita) ──────────────────────────────────────────
async function writeCopy(anthropicKey: string, briefing: string, extra = '', claimRule = '', lang: 'pt' | 'en' = 'pt'): Promise<{ caption: string; hashtags: string; cta: string }> {
  // Idioma da conta (I2, 16/11): legenda, CTA e hashtags na língua da empresa (companies.language).
  const langRule = lang === 'en' ? 'IMPORTANTE: escreva a legenda, o CTA e as hashtags em INGLÊS — este negócio fala com clientes em inglês. Nomes de bairro ficam como estão.\n' : ''
  const prompt = `${langRule}Você é o Content Agent do Sales Boost, especializado em corretores de imóveis no Rio de Janeiro.
${briefing}
${extra}Ao nomear o imóvel, escreva tipo + bairro sem "em/na/no" (ex.: "Apartamento Barra da Tijuca", "Casa Ipanema"); no resto do texto, português normal ("morar na Barra").
Regras inegociáveis: nunca invente preço, m², condomínio ou qualquer dado de mercado além do que foi passado; nunca invente cliente, depoimento, venda fechada nem distância; a legenda é SEMPRE pro público do Instagram — nunca um recado, aviso, alerta ou ressalva pro corretor, nem pedido de dado (nada de "⚠️", "os dados que recebi", "precisam de confirmação", "antes de publicar"). Se um dado parecer estranho ou faltar, simplesmente não o cite; nunca prometa valorização; tom próximo e carioca, direto nos números reais, sem "oportunidade imperdível".
${claimRule}Responda SÓ em JSON: {"caption":"...","hashtags":"...","cta":"..."}`
  const obj = parseObj(await callClaude(anthropicKey, prompt, 700))
  return { caption: String(obj.caption ?? '').trim(), hashtags: String(obj.hashtags ?? '').trim(), cta: String(obj.cta ?? '').trim() }
}

// Mesmo controle de qualidade que generateForCompany já roda (content-test,
// score/regenerate/vault) — sem isso a peça fica em status:'draft' pra
// sempre e nunca aparece no Vault/Aprovações (que só mostra status:'vault',
// ver ContentVault.tsx). Duplicado de propósito (convenção do projeto).
async function scoreTestContent(supabaseUrl: string, serviceKey: string, companyId: string, testId: string): Promise<void> {
  try {
    await fetch(`${supabaseUrl}/functions/v1/content-test`, {
      method: 'POST', headers: { Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'score', test_id: testId, company_id: companyId }),
    })
  } catch (e) { console.error('catalog-package: scoreTestContent falhou', testId, e) }
}

// auth: JWT do dono (botão) ou, no modo interno do calendário, cron_secret +
// company_id (o render-format aceita os dois).
// Kit da Marca da empresa (cores do logo, nome, logo) — os cards saem na
// identidade dela, não no laranja padrão do Sales Boost.
interface CardBrand { primary: string; name: string; accent?: string; text?: string; bg?: string; logoUrl?: string; primary2?: string; accent2?: string }
async function loadBrand(admin: SupaClient, companyId: string, name: string): Promise<CardBrand> {
  const { data } = await admin.from('brand_dna').select('colors, kit, logo_url').eq('company_id', companyId).maybeSingle()
  const bd = data as { colors: string[] | null; kit: { colors?: { primary?: string[]; accent?: string[]; text?: string; bg?: string } } | null; logo_url: string | null } | null
  const c = bd?.kit?.colors
  return { primary: c?.primary?.[0] || bd?.colors?.[0] || '#FF6D29', accent: c?.accent?.[0], text: c?.text, bg: c?.bg, name: name || 'Marca', logoUrl: bd?.logo_url ?? undefined,
    // Cores de reserva: o slide escolhe a 1ª que contrasta com o fundo (slideSystem.pickAccent).
    primary2: c?.primary?.[1] || bd?.colors?.[1], accent2: c?.accent?.[1] }
}

// Stories "pagaria R$X?": foto REAL do imóvel com a pergunta por cima
// (template "photo"). Antes era o card "tipo tweet" — fluxo antigo (dono,
// 2026-10-15).
async function renderPollCard(supabaseUrl: string, auth: { bearer: string } | { cronSecret: string; companyId: string; serviceKey: string }, photoUrl: string, fields: { eyebrow: string; headline: string; cta: string }, brand: CardBrand): Promise<string | null> {
  try {
    const internal = 'cronSecret' in auth
    const res = await fetch(`${supabaseUrl}/functions/v1/render-format`, {
      method: 'POST', headers: { Authorization: internal ? `Bearer ${auth.serviceKey}` : auth.bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: 'photo', kind: 'stories', background: photoUrl, fields, brand, caption: fields.headline, save: false, ...(internal ? { cron_secret: auth.cronSecret, company_id: auth.companyId } : {}) }),
    })
    const data = await res.json().catch(() => ({})) as { url?: string }
    return res.ok && data.url ? data.url : null
  } catch { return null }
}

// Card com lista (template "trend": chamada + itens numerados) — usado no
// "3 coisas perto" com os lugares reais do OpenStreetMap.
async function renderListCard(supabaseUrl: string, auth: { bearer: string } | { cronSecret: string; companyId: string; serviceKey: string }, fields: { eyebrow: string; title: string; items: string }, brand: CardBrand): Promise<string | null> {
  try {
    const internal = 'cronSecret' in auth
    const res = await fetch(`${supabaseUrl}/functions/v1/render-format`, {
      method: 'POST', headers: { Authorization: internal ? `Bearer ${auth.serviceKey}` : auth.bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: 'trend', kind: 'organico', fields, brand, caption: fields.title, save: false, ...(internal ? { cron_secret: auth.cronSecret, company_id: auth.companyId } : {}) }),
    })
    const data = await res.json().catch(() => ({})) as { url?: string }
    return res.ok && data.url ? data.url : null
  } catch { return null }
}

type RenderAuth = { bearer: string } | { cronSecret: string; companyId: string; serviceKey: string }
// 1 slide do sistema de slides (template 'slide' do render-format): logo, @, contador e foto real de fundo. Texto só pelo render-format (regra 4).
async function renderSlideImage(supabaseUrl: string, auth: RenderAuth, sl: OfferSlide, page: number, total: number, brand: CardBrand, handle: string): Promise<string | null> {
  try {
    const internal = 'cronSecret' in auth
    const res = await fetch(`${supabaseUrl}/functions/v1/render-format`, {
      method: 'POST', headers: { Authorization: internal ? `Bearer ${auth.serviceKey}` : auth.bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ template: 'slide', kind: 'organico', fields: { ...sl.fields, handle, name: brand.name, page: String(page), total: String(total) }, brand, ...(sl.photo ? { background: sl.photo } : {}), save: false, ...(internal ? { cron_secret: auth.cronSecret, company_id: auth.companyId } : {}) }),
    })
    const data = await res.json().catch(() => ({})) as { url?: string }
    return res.ok && data.url ? data.url : null
  } catch (e) { console.error('catalog-package: slide não renderizou', e); return null }
}
// Em lotes de 2: cada slide com foto de fundo baixa e decodifica uma foto grande (limite de memória do render-format).
async function renderSlides(supabaseUrl: string, auth: RenderAuth, specs: OfferSlide[], brand: CardBrand, handle: string): Promise<(string | null)[]> {
  const out: (string | null)[] = []
  for (let i = 0; i < specs.length; i += 2) out.push(...await Promise.all(specs.slice(i, i + 2).map((sl, j) => renderSlideImage(supabaseUrl, auth, sl, i + j + 1, specs.length, brand, handle))))
  return out
}
/** "Metrô · Antero de Quental · 300 m" — a categoria entra quando o nome sozinho não diz o que é; distância só com endereço exato. */
const placeLinesOf = (near: { top: ReturnType<typeof topPlaces>; precise: boolean }): string[] =>
  near.top.slice(0, 3).map(p => `${p.label.toLowerCase().split(/\s+/).some(w => w.length > 3 && p.name.toLowerCase().includes(w)) ? '' : `${p.label.split(' ')[0]} · `}${p.name}${near.precise ? ` · ${fmtDistance(p.distance_m)}` : ''}`)
const slideLabel = (sl: OfferSlide): string => [sl.fields.title, sl.fields.text, (sl.fields.items ?? '').split('\n').join(' · '), sl.fields.cta].filter(Boolean).join(' — ') || 'Foto do imóvel'

Deno.serve((req) => withCostScope(async () => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY')!
    const admin = createClient(supabaseUrl, serviceKey)

    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    // Virada 30/11 (5): posts do imóvel desligados (o vídeo do imóvel segue pelo Tour virtual).
    if (!(await isContentPostsOn(admin))) {
      const cron = Deno.env.get('CRON_SECRET')
      if (cron && body.cron_secret === cron) return json({ ok: true, skipped: CONTENT_POSTS_OFF.code })
      return json(contentPostsOffBody(body.lang), 409)
    }
    const item_id = typeof body.item_id === 'string' ? body.item_id : ''
    const only_recipe = typeof body.only_recipe === 'string' ? body.only_recipe : null
    // Dia fixo (modo calendário): a peça cai no dia que a estratégia
    // reservou, em vez do primeiro espaço livre das próximas 3 semanas.
    const forcedDate = typeof body.planned_for === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.planned_for) ? body.planned_for : null
    // Peça avulsa (botão "Gerar agora"): sem dia no calendário.
    const loose = body.loose === true && !forcedDate
    if (!item_id) return json({ error: 'item_id obrigatório' }, 400)

    // Duas portas: o dono (JWT, botão "Gerar pacote") ou o Calendário da
    // semana (creative-generate, cron_secret + company_id — sem usuário
    // logado no domingo à noite). Nos dois casos o item precisa ser DA
    // empresa (checado abaixo) e a conta precisa ter plano.
    const cronSecretEnv = Deno.env.get('CRON_SECRET')
    const internal = !!cronSecretEnv && body.cron_secret === cronSecretEnv && typeof body.company_id === 'string'
    const bearer = req.headers.get('Authorization') ?? ''
    let company: { id: string; vertical_key: string | null; city: string | null; business_name: string | null; instagram_username: string | null; language?: string | null } | null = null
    if (internal) {
      const { data } = await admin.from('companies').select('id, vertical_key, city, business_name, instagram_username, language').eq('id', body.company_id as string).maybeSingle()
      company = data
    } else {
      if (!bearer) return json({ error: 'Unauthorized' }, 401)
      const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: bearer } } })
      const { data: { user } } = await userClient.auth.getUser()
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const { data } = await admin.from('companies').select('id, vertical_key, city, business_name, instagram_username, language').eq('user_id', user.id).maybeSingle()
      company = data
    }
    if (!company) return json({ error: 'Empresa não encontrada' }, 404)
    const noPlan = await requirePaidAccess(admin, company.id)
    if (noPlan) return noPlan
    const paused = aiPausedDecision(await isAiPaused(admin), internal ? 'internal' : 'manual')
    if (paused === 'skip') return json({ ok: true, skipped: 'ai_paused' })
    if (paused === 'refuse') return json(aiPausedBody(company.language), 503)

    const ficha = await fetchFichaConfig(admin, company.vertical_key as string | null)
    if (!ficha) return json({ error: 'Este setor não tem catálogo/pacote de conteúdo configurado.' }, 400)
    // Slides no idioma da conta e na moeda da ficha (E1, 17/11): EUA = inglês e dólar.
    const slideLocale: OfferLocale = { lang: String(company.language ?? '').toLowerCase().startsWith('en') ? 'en' : 'pt', currency: ficha.currency }

    const { data: item } = await admin.from('marketing_ai_knowledge').select('id, title, meta').eq('id', item_id).eq('company_id', company.id).eq('kind', 'product').maybeSingle()
    if (!item) return json({ error: 'Item do catálogo não encontrado' }, 404)
    const meta = (item.meta ?? {}) as CatalogMeta
    const photos = meta.photos ?? []
    const fields = meta.fields ?? {}
    // Fase 4: mínimo de fotos da ficha + disponibilidade (itemService). Vendido/alugado/removido = 400 em português, nada é gerado.
    const itemCfg = await fetchItemCfg(admin, company.vertical_key as string | null)
    const blockMsg = ownerBlockMessage(item, itemCfg)
    if (blockMsg) return json({ error: blockMsg, code: 'item_unavailable' }, 400)
    // Motivo da escolha: vem do planejamento (modo interno); sem ele, o dono escolheu o imóvel.
    const itemPick = (internal ? cleanItemPick(body.item_pick) : null) ?? buildPickReason({ rule: 'owner_choice', cfg: itemCfg, item: { id: item.id as string, title: String(item.title ?? ''), photos: photos.length, fields: fields as Record<string, unknown>, availability: availabilityOf(item, itemCfg.availability) } satisfies PickItem })

    // Trava do QUERO (vale pra toda receita): "Comente QUERO" só com a resposta deste imóvel aprovada.
    // Intenção da estratégia + rótulos só chegam pelo modo interno (cron_secret) — o botão do dono não manda.
    const { data: auto } = await admin.from('engagement_automations').select('active, message, keywords').eq('company_id', company.id).eq('item_id', item.id).maybeSingle()
    const automation = auto as { active?: boolean; message?: string; keywords?: string[] } | null
    const decision = decideVideoCta(automation, ficha.ctas)
    // C7 (c): o mesmo CTA no máximo N vezes na semana (ficha). O "Me chama no direct" (sem automação) passou → o próximo
    // da lista do objetivo "levar à visita". QUERO aprovado não troca.
    let ctaNote: string | null = null
    if (ficha.editorial.ctaMaxPerWeek != null && !decision.approved) {
      try {
        const day = forcedDate ?? new Date().toISOString().slice(0, 10), ws = weekStartOf(day)
        const we = new Date(Date.parse(`${ws}T00:00:00Z`) + 6 * 86400000).toISOString().slice(0, 10)
        const { data: wk } = await admin.from('marketing_ai_test_content').select('cta').eq('company_id', company.id).gte('planned_for', ws).lte('planned_for', we).not('status', 'in', '(archived,rejected)')
        const ch = chooseCta({ current: decision.cta, objective: 'visita', weekCtas: ((wk ?? []) as { cta: string | null }[]).map(r => r.cta ?? ''), rules: ficha.editorial })
        if (ch.changed && ch.cta) { decision.promptRule = decision.promptRule.replace(decision.cta, ch.cta); decision.cta = ch.cta; ctaNote = ch.reason }
      } catch (e) { console.error('catalog-package: teto de CTA não conferido (segue)', e) }
    }
    // Etapa 4B: peça de oportunidade — só no modo interno, e só se a oportunidade é desta empresa (senão a FK quebraria o insert).
    let opportunityId: string | null = null
    if (internal && typeof body.opportunity_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.opportunity_id)) {
      const { data: opp } = await admin.from('growth_opportunities').select('id').eq('id', body.opportunity_id).eq('company_id', company.id).eq('status', 'approved').maybeSingle()
      if (opp) opportunityId = opp.id as string
    }
    const intentTxt = internal && typeof body.intent === 'string' ? body.intent.trim().slice(0, 1000) : ''
    const labels: { familia?: string; pilar_ss?: string; tema?: string } = internal ? dropUnknownPilar(cleanLabels(body as { familia?: unknown; pilar_ss?: unknown; tema?: unknown }), await fetchSSPillars(admin, company.vertical_key)) : {}
    // Rede de segurança (2026-10-23): mesmo com o prompt proibindo, a IA às vezes escreve um recado pro corretor
    // dentro da legenda/CTA ("⚠️ Sobre a metragem: os dados que recebi precisam de confirmação…"). Aqui o recado
    // SAI do texto (antes de qualquer coisa ser anexada, ex.: o aviso de mobiliado) e vai pro aviso do dono.
    let pieceNotes: string[] = [], pieceEmptied = false, pieceClaims: string[] = [], pieceCompliance: ReturnType<typeof cutPublicText>['removed'] = []
    // Trava de afirmação de mercado (claimLock, 2026-11-02): "acima de R$ X", "vale cada centavo", "endereços mais desejados"…
    // só passam se o cadastro DESTE imóvel traz o termo/valor. Reescreve 1x; persistiu, corta só a frase e avisa o dono.
    const facts = itemFacts(String(item.title ?? ''), fields, ficha.fieldMap)
    const claims = claimCtx('pt', facts.texts, facts.nums, ficha.marketClaims, { ctx: ficha.claimCtx, places: facts.places })
    // Sem market_claims na ficha não há termo de mercado (regra 6) — mas o NÚMERO da legenda vale sempre: algarismo ou por extenso
    // ("trezentos metros quadrados") tem que estar no cadastro do imóvel (2026-11-02). CTA e hashtags só passam pela trava de termos.
    if (!ficha.marketClaims) claims.guard = { ...claims.guard, terms: [] }
    const claimsNoNums = { ...claims }
    claims.factNums = allowedValues(facts.texts)
    // Etapa C (23/11): o ângulo da peça (memória por imóvel) entra no MESMO pedido à IA, sem chamada nova.
    let angleTxt = ''
    const copy = async (briefing: string) => {
      const c = await writeCopy(anthropicKey, briefing + angleTxt, `${intentTxt ? `\nINTENÇÃO DA ESTRATÉGIA PARA ESTA PEÇA:\n${intentTxt}\n` : ''}${decision.promptRule}\n`, claimPromptRule(ficha.marketClaims) + ficha.publicTextRule, String(company.language ?? '').toLowerCase().startsWith('en') ? 'en' : 'pt')
      const cap = stripInternalNotes(c.caption), cta = stripInternalNotes(c.cta)
      pieceNotes.push(...cap.notes, ...cta.notes)
      if (c.caption.trim() && !cap.text.trim()) pieceEmptied = true
      const locked = await lockText(cap.text, claims, async iss => String(parseObj(await callClaude(anthropicKey, captionRewritePrompt(String(company!.business_name ?? ''), cap.text, iss), 900)).caption ?? '').trim() || null)
      const lc = cutClaims(cta.text, claimsNoNums), lh = cutHashtags(c.hashtags, claimsNoNums)
      pieceClaims.push(...locked.removed, ...lc.removed, ...lh.removed)
      // Etapa 1B: corta só a frase que rotula quem pode comprar/alugar ou promete resultado; a peça continua.
      const pc = cutPublicText(locked.text, ficha.publicText), pt = cutPublicText(lc.text, ficha.publicText)
      pieceCompliance.push(...pc.removed, ...pt.removed)
      return { ...c, caption: pc.text, cta: pt.text, hashtags: lh.text }
    }

    // Pontos fortes, item 4 (22/11): marcas do imóvel puxam a foto de abertura e a primeira frase; o motivo vai na peça.
    const marks = itemMarks(fields, ficha.strengths)
    const markCover = coverRoomsWithMarks(ficha.coverRooms, marks, ficha.strengths)
    // Só anota "foto escolhida pela marca" quando existe foto de um cômodo que a marca puxa (sem foto = capa de antes).
    const markPick = markedPhoto(photos, marks, ficha.strengths)
    const fieldsLine = `Tipo: ${fields.tipo ?? '—'} · Bairro: ${fields.bairro ?? '—'} · ${fields.venda_ou_aluguel ?? '—'} · Preço: ${ficha.currency} ${fields.preco ?? '—'} · Quartos: ${fields.quartos ?? '—'} · Metragem: ${fields.m2 ?? '—'}${ficha.currency === '$' ? ' sq ft' : 'm²'}${fields.perto_de ? ` · Perto de: ${fields.perto_de}` : ''}${fields.descricao ? `\nDescrição real escrita pelo corretor (use só o que está aqui, sem acrescentar): ${String(fields.descricao).slice(0, 1500)}` : ''}${captionExtrasLine(fields, ficha.captionFields)}${hookLine(marks)}`

    // Data-fonte de agendamento: hoje + 21 dias (3 semanas), calculada 1x e
    // consumida (reservada) peça por peça via pickSlot.
    const dates = candidateDates(21)
    const occ = await getOccupancy(admin, company.id as string, dates)

    const generated: { recipe: string; pillar: string; planned_for: string; id: string; over_capacity: boolean }[] = []
    const skipped: { recipe: string; reason: string }[] = []

    // Lugares reais em volta (cache do item; busca 1x se ainda não tem).
    // Sem ficha de lugares, sem bairro ou se o mapa falhar → as receitas de
    // bairro seguem como antes (texto genérico, sem nome inventado).
    // Memória do Agente de Conteúdo: lições do que o dono não gostou.
    const lessonsTxt = lessonsBlock(await loadLessons(admin, company.id))
    // Kit da Marca: carregado 1x, só se alguma receita desenhar card.
    let brandCache: CardBrand | null = null
    const getBrand = async () => brandCache ??= await loadBrand(admin, company!.id, String(company!.business_name ?? ''))
    let near: { top: ReturnType<typeof topPlaces>; precise: boolean } | null = null
    const auth: RenderAuth = internal ? { cronSecret: cronSecretEnv!, companyId: company.id as string, serviceKey } : { bearer }
    const handle = String(company.instagram_username ?? '').replace(/^@/, '').trim()
    const loadNear = async () => {
      const cfg = await fetchNearbyConfig(admin, company!.vertical_key)
      const data = cfg ? await ensureNearby(admin, { itemId: item.id as string, companyId: company!.id, verticalKey: company!.vertical_key, city: String(company!.city ?? '') }) : null
      // Pontos fortes, item 3: marca de localização do imóvel ("Vida noturna e restaurantes") puxa restaurante/cultura para a frente.
      return { top: topPlaces(data, cfg, 3, priorityCategories(cfg, fields)), precise: data?.precision === 'endereco' }
    }

    // Etapa C (23/11): memória do imóvel — ângulos das peças anteriores do MESMO imóvel (mais nova primeiro).
    const audience = audienceOf(ficha.itemAngles, fields)
    const angleHistory: (string | null)[] = []
    if (ficha.itemAngles) {
      const { data: prev } = await admin.from('marketing_ai_test_content').select('brief').eq('company_id', company.id).eq('item_id', item.id)
        .not('status', 'in', '(archived,rejected)').order('created_at', { ascending: false }).limit(10)
      for (const r of (prev ?? []) as { brief: unknown }[]) angleHistory.push(angleOfBrief(r.brief))
    }

    for (const [pillarKey, group] of Object.entries(ficha.production_recipes)) {
      const etapaA = group.etapa_a
      if (!etapaA || etapaA.recipes.length === 0) continue
      const weight = ficha.pillars[pillarKey] ?? 10

      for (const recipe of etapaA.recipes) {
        // Etapa A: cada peça = 1 operação com identificador único; todas as chamadas à IA desta volta somam nela.
        const costOp = beginCostOperation()
        let costRef: string | null = null
        try {
          if (only_recipe && recipe !== only_recipe) continue
          if (etapaA.fonte_midia === 'material_e_autorizacao_cliente') {
            skipped.push({ recipe, reason: 'Precisa de material real e autorização do cliente/corretor — o "Gerar pacote" não preenche isso sozinho.' })
            continue
          }

          let media: { url: string; type: string }[] = []
          let slidesOut: { text: string; image_prompt: string; image_url: string; layout: string }[] | null = null   // espelho de `media` com a arte do sistema de slides (a prévia lê slides; a publicação lê media)
          let caption = '', hashtags = '', cta = ''
          let kind = 'organico'
          let provider = ''
          pieceNotes = []; pieceEmptied = false; pieceClaims = []; pieceCompliance = []
          let guidedUsed = false, placesTxt: string[] = []
          const mem = pickAngle(ficha.itemAngles, recipe, fields, marks, angleHistory)
          angleTxt = angleLine(mem.angle, audience)

          if (recipe === 'carrossel_tour') {
            // Até 2 fotos mobiliadas virtualmente (escolhidas pelo dono) entram
            // logo depois da capa real — e aí a legenda SEMPRE leva o aviso da
            // ficha (nunca enganar o comprador sobre o que vem no imóvel).
            const staged = (meta.staged_photos ?? []).slice(0, 2)
            const useStaged = staged.length > 0 && !!ficha.stagingDisclosure
            // Instagram aceita até 10 mídias no carrossel — corta aqui, não na publicação.
            // Carrossel de verdade no sistema de slides (decisão do dono, 2026-11-02): capa com a foto de maior nota + tipo/bairro/quartos/preço
            // (só o que está cadastrado) · até 4 fotos reais · slide de dados · fecho com o CTA seguro. Máx. 7. Falhou o desenho: fotos cruas, como era antes.
            // C8 (auditoria 23/11): com a ficha da "Visita guiada", o carrossel vende o motivo da visita — capa no ponto forte sem preço,
            // 1 linha por ambiente na ordem da visita, lugares perto com distância, números uma vez e convite. Mobiliado continua no antigo.
            const guided = !useStaged ? ficha.guided[slideLocale.lang] : null
            if (guided && (near ??= await loadNear()).top.length) placesTxt = placeLinesOf(near!)
            const specs = guided
              ? buildGuidedVisitSlides({ photos, fields, cta: decision.cta, cfg: guided, strength: markPick ? { label: markPick.mark, photo: markPick.photo } : null, rooms: markCover.rooms, places: placesTxt, locale: slideLocale })
              : buildOfferSlides({ photos, staged: useStaged ? staged : [], fields, cta: decision.cta, rooms: markCover.rooms, locale: slideLocale })
            if (guided && specs.length) guidedUsed = true
            const urls = specs.length ? await renderSlides(supabaseUrl, auth, specs, await getBrand(), handle) : []
            const okAll = specs.length > 0 && urls[0] && urls.filter(Boolean).length >= 3
            if (okAll) {
              const pairs = specs.map((sp, k) => ({ sp, url: urls[k] })).filter((x): x is { sp: OfferSlide; url: string } => !!x.url)
              media = pairs.map(x => ({ url: x.url, type: 'photo' }))
              slidesOut = pairs.map(x => ({ text: slideLabel(x.sp), image_prompt: '', image_url: x.url, layout: x.sp.fields.layout }))
            } else media = [markPick?.photo ?? photos[0], ...(useStaged ? staged : []), ...photos.filter(p => p.url !== (markPick?.photo ?? photos[0]).url)].slice(0, 10).map(p => ({ url: p.url, type: 'photo' }))
            const c = await copy(lessonsTxt + `Escreva a legenda de um CARROSSEL mostrando este imóvel real (as fotos já existem, escreva só o texto).${useStaged ? ' Algumas fotos foram mobiliadas virtualmente pra ajudar a imaginar o espaço — não descreva os móveis como parte do imóvel.' : ''}${guidedUsed ? ` A legenda complementa o carrossel, não repete: a 1ª linha é o motivo para visitar${markPick ? ` (o ponto forte "${markPick.mark}")` : ''}; o preço aparece no máximo uma vez; termine convidando para a visita.` : ''}\n${fieldsLine}`)
            caption = useStaged ? [c.caption, ficha.stagingDisclosure].filter(Boolean).join('\n\n') : c.caption
            hashtags = c.hashtags; cta = c.cta
            provider = 'catalogo_real'
          } else if (recipe === 'carrossel_custo_de_morar') {
            // C8 (arquitetura B): só com condomínio E IPTU do cadastro. Sem os dois, não gera (nada de custo estimado).
            const guided = ficha.guided[slideLocale.lang]
            const specs = guided ? buildLivingCostSlides({ photos, fields, cta: decision.cta, cfg: guided, strength: markPick ? { label: markPick.mark, photo: markPick.photo } : null, rooms: markCover.rooms, locale: slideLocale, everyday: String(fields.lazer ?? '') }) : []
            if (!specs.length) { skipped.push({ recipe, reason: 'Custo de morar precisa de condomínio e IPTU no cadastro do imóvel.' }); continue }
            const urls = await renderSlides(supabaseUrl, auth, specs, await getBrand(), handle)
            if (!urls.every(Boolean)) { skipped.push({ recipe, reason: 'O desenho dos slides falhou; nada foi gerado.' }); continue }
            media = urls.map(u => ({ url: u as string, type: 'photo' }))
            slidesOut = specs.map((sp, k) => ({ text: slideLabel(sp), image_prompt: '', image_url: urls[k] as string, layout: sp.fields.layout }))
            const c = await copy(lessonsTxt + `Escreva a legenda de um CARROSSEL "quanto custa por mês morar aqui": use SÓ o condomínio e o IPTU do cadastro (não some, não estime outros custos, não fale de financiamento). 1ª linha = a pergunta do custo; termine oferecendo a ficha completa.\n${fieldsLine}`)
            caption = c.caption; hashtags = c.hashtags; cta = c.cta
            provider = 'catalogo_real'
          } else if (recipe === 'post_detalhe_que_voce_nao_viu') {
            // Com ponto forte marcado que tem foto (ex.: varanda), o detalhe mostra ESSA foto, para a legenda e a imagem falarem da mesma coisa.
            media = [{ url: (markPick?.photo ?? photos[photos.length - 1]).url, type: 'photo' }]
            const detalhe = fields.detalhe_que_ninguem_percebe ? String(fields.detalhe_que_ninguem_percebe) : null
            const c = await copy(lessonsTxt + `Escreva um post de 1 foto destacando um detalhe do imóvel que ninguém repara de cara${detalhe ? ` (o detalhe real é: "${detalhe}")` : ' (fale de algo real do imóvel que só quem visita percebe, sem inventar um detalhe específico que não foi informado — pode ser mais genérico, tipo iluminação natural, silêncio, vista)'}. \n${fieldsLine}`)
            caption = c.caption; hashtags = c.hashtags; cta = c.cta
            provider = 'catalogo_real'
          } else if ((recipe === 'reels_o_que_compra_no_bairro' || recipe === 'post_3_coisas_perto') && (near ??= await loadNear()).top.length >= (recipe === 'post_3_coisas_perto' ? 3 : 1)) {
            // Lugares de verdade (OpenStreetMap, aba "Lugares perto"): nome e
            // distância calculada — nada inventado. "3 coisas perto" vira
            // carrossel: card com os 3 lugares (texto só pelo render-format,
            // regra 4) + a capa real do imóvel.
            const lista = near!.top.map(p => `${p.emoji} ${p.name} (${p.label.toLowerCase()})${near!.precise ? ` — ${fmtDistance(p.distance_m)}` : ''}`)
            const distRule = near!.precise
              ? 'As distâncias são em linha reta a partir do imóvel: escreva "a uns X" ou "a X em linha reta", nunca minutos a pé/de carro nem outro número.'
              : 'Esses lugares ficam no bairro (o endereço exato do imóvel não foi informado): NÃO escreva distância nem minutos, só que ficam no bairro/pertinho.'
            if (recipe === 'post_3_coisas_perto') {
              // Card de lista (template "trend" do render-format): sem emoji — a
              // fonte do card não tem esse glifo.
              // "Metrô · Antero de Quental" — a categoria entra quando o nome sozinho não diz o que é (ex.: estação de metrô).
              const placeLines = placeLinesOf(near!)
              // Sistema de slides (PR B): capa com a foto real, lista dos 3 lugares e fecho com CTA — logo e @ vêm do template 'slide'.
              const specs = buildNearbySlides({ photo: pickCoverPhoto(photos, markCover.rooms), bairro: String(fields.bairro ?? ''), places: placeLines, cta: decision.cta, locale: slideLocale })
              const urls = specs.length ? await renderSlides(supabaseUrl, auth, specs, await getBrand(), handle) : []
              if (specs.length && urls.every(Boolean)) {
                media = urls.map(u => ({ url: u as string, type: 'photo' }))
                slidesOut = specs.map((sp, k) => ({ text: slideLabel(sp), image_prompt: '', image_url: urls[k] as string, layout: sp.fields.layout }))
              } else {
                // Reserva (desenho falhou): o card antigo "trend" + foto real, como era antes.
                const card = await renderListCard(supabaseUrl, auth, { eyebrow: `Perto do imóvel em ${String(fields.bairro ?? 'Rio')}`.slice(0, 40), title: '3 coisas perto daqui', items: placeLines.join('\n') }, await getBrand())
                if (!card) { skipped.push({ recipe, reason: 'Falha ao gerar o card dos lugares — tente de novo depois.' }); continue }
                media = [{ url: card, type: 'photo' }, { url: (pickCoverPhoto(photos, markCover.rooms) ?? photos[0]).url, type: 'photo' }]
              }
            } else {
              media = [{ url: (pickCoverPhoto(photos, markCover.rooms) ?? photos[0]).url, type: 'photo' }]
            }
            const c = await copy(lessonsTxt + `${recipe === 'post_3_coisas_perto' ? 'Escreva um post "3 coisas perto" deste imóvel' : `Escreva um post sobre como é morar perto deste imóvel em ${fields.bairro ?? 'no bairro'} — estilo de vida, não o imóvel em si`}. Use SÓ estes lugares reais, com o nome exatamente assim (dados do OpenStreetMap):\n${lista.join('\n')}\n${distRule} Nunca diga o endereço/rua do imóvel.\n${fieldsLine}`)
            caption = c.caption; hashtags = c.hashtags; cta = c.cta
            provider = 'lugares_osm'
          } else if (recipe === 'reels_o_que_compra_no_bairro' || recipe === 'post_3_coisas_perto') {
            // Sem lugares reais (mapa sem resultado ou sem bairro): foto REAL do
            // imóvel e texto sem nome de lugar. Antes saía uma imagem genérica de
            // IA (gente na calçada, padaria inventada) — o dono pediu pra
            // tirar (2026-10-14): parecia post "do fluxo antigo".
            media = [{ url: (markPick?.photo ?? photos[1] ?? photos[0]).url, type: 'photo' }]
            // Foto real com cartão de marca (logo + bairro) em vez de foto crua; falhou o desenho: a foto crua, como era antes.
            if (fields.bairro) {
              const sp: OfferSlide = { kind: 'capa', photo: media[0].url, fields: { layout: 'capa', cover_style: 'gancho', title: String(fields.bairro) } }
              const [u] = await renderSlides(supabaseUrl, auth, [sp], await getBrand(), handle)
              if (u) media = [{ url: u, type: 'photo' }]
            }
            const briefing = recipe === 'reels_o_que_compra_no_bairro'
              ? `Escreva um post sobre como é morar no bairro "${fields.bairro ?? 'da região'}" — estilo de vida, sem citar nome de estabelecimento nem número que não esteja nos dados. A foto é do imóvel real.`
              : `Escreva um post "o que tem perto" do imóvel${fields.perto_de ? ` — use SÓ isto que o corretor informou: ${fields.perto_de}` : ' — fale de forma geral do bairro, sem inventar nome de lugar nem distância'}. A foto é do imóvel real.`
            const c = await copy(lessonsTxt + `${briefing}\n${fieldsLine}`)
            caption = c.caption; hashtags = c.hashtags; cta = c.cta
            provider = 'catalogo_real'
          } else if (recipe === 'stories_enquete_pagaria') {
            // Artigo pelo gênero da palavra (Teste Zero 2026-11-03: "por um cobertura"). Terminada em "a" → "uma" (casa, cobertura, sala, loja).
            const tipoTxt = String(fields.tipo ?? 'imóvel').toLowerCase().trim() || 'imóvel'
            const art = /a$/.test(tipoTxt.split(/\s+/)[0]) ? 'uma' : 'um'
            // Sem o bairro na frase (dono, 2026-11-11): "assim em Barra da Tijuca" é o "em/na" errado e cortava no card. O bairro
            // já aparece no selo de cima ("Enquete · Barra da Tijuca").
            const cardText = `Quanto você pagaria por ${art} ${tipoTxt} assim?`
            const url = await renderPollCard(supabaseUrl, internal ? { cronSecret: cronSecretEnv!, companyId: company.id as string, serviceKey } : { bearer }, (pickCoverPhoto(photos, markCover.rooms) ?? photos[0]).url, { eyebrow: fields.bairro ? `Enquete · ${fields.bairro}` : 'Enquete', headline: cardText, cta: 'Vote na enquete' }, await getBrand())
            if (!url) { skipped.push({ recipe, reason: 'Falha ao gerar o card — tente de novo depois.' }); continue }
            media = [{ url, type: 'photo' }]
            caption = cardText; hashtags = ''; cta = 'Comenta aqui embaixo 👇'
            kind = 'stories'
            provider = 'render-format'
          } else {
            continue // pilar 'educacao' não tem receita ligada a um item específico
          }

          // Trava depois da IA: legenda e CTA obedecem a decisão do código (CTA vazio continua vazio, salvo QUERO aprovado).
          const lock = applyQueroLock(caption || null, cta || null, automation, ficha.ctas)
          caption = lock.caption ?? ''
          if (cta || lock.approved) cta = lock.cta ?? ''
          // C7 (c): a trava do QUERO volta para o "sem automação" da ficha; o teto da semana vale para ele também.
          if (ctaNote && cta && cta !== decision.cta && !lock.approved) { caption = swapCtaText(caption, cta, decision.cta); cta = decision.cta }
          // C7 (d): experiência pessoal do corretor que ele não informou sai da legenda.
          const exp = stripExperiential(caption, ficha.editorial)
          if (exp.removed.length) caption = exp.text || caption
          // Avisos pro dono: o do QUERO vem primeiro (o prefixo dele fica intacto — keepQueroNotice) e depois o recado que saiu.
          const reasoning = [ctaNote, exp.removed.length ? `Tirei frase de experiência pessoal não informada pelo corretor: “${exp.removed[0].slice(0, 80)}”.` : null, mem.angle ? `Ângulo: ${mem.angle.label}${mem.source === 'receita' ? ' (o da receita)' : mem.why ? ` — ${mem.why}` : ''}.` : null, markPick ? `Foto de abertura escolhida pelo ponto forte marcado ("${markPick.mark}").` : null, marks.length ? `Primeira frase pelo ponto forte "${marks[0]}".` : null, lock.notice, internalNotesNotice(pieceNotes), pieceEmptied ? EMPTY_CAPTION_NOTICE : null, claimNotice(pieceClaims), complianceNotice(pieceCompliance)].filter(Boolean).join(' ') || null

          const slot = forcedDate || loose ? { date: forcedDate ?? '', overCapacity: false } : pickSlot(dates, occ, pillarKey, weight)
          const { data: row, error } = await admin.from('marketing_ai_test_content').insert({
            company_id: company.id, kind, idea: item.title, caption, hashtags, cta,
            format: media.length > 1 ? 'carrossel' : 'foto', image_url: media[0]?.url ?? null,
            item_id: item.id, media, pillar: pillarKey, recipe, provider, planned_for: loose ? null : slot.date,
            ...(ficha.itemAngles ? { brief: { memory: { angle: mem.angle?.key ?? null, objective: labels.familia ?? labels.pilar_ss ?? pillarKey, audience, source: mem.source } } } : {}),
            ...(reasoning ? { reasoning } : {}),
            ...(slidesOut ? { slides: slidesOut } : {}),
          }).select('id').single()
          if (error) { skipped.push({ recipe, reason: error.message }); continue }
          costRef = row!.id as string
          angleHistory.unshift(mem.angle?.key ?? null)
          // Rótulo num UPDATE à parte e tolerante: sem a migration das colunas, a peça nasce sem rótulo mas nasce.
          // (pillar já foi gravado acima com o pilar de conteúdo da receita = tema.)
          if (labels.familia || labels.pilar_ss) {
            try {
              const { error: lerr } = await admin.from('marketing_ai_test_content').update({ ...(labels.familia ? { familia: labels.familia } : {}), ...(labels.pilar_ss ? { pilar_ss: labels.pilar_ss } : {}) }).eq('id', row!.id)
              if (lerr) console.error('catalog-package: rótulo não gravado (migration aplicada?)', lerr.message)
            } catch (e) { console.error('catalog-package: rótulo falhou', e) }
          }
          // Vínculo com a oportunidade num UPDATE à parte e tolerante (sem a coluna, a peça nasce do mesmo jeito).
          if (opportunityId) {
            try {
              const { error: oerr } = await admin.from('marketing_ai_test_content').update({ opportunity_id: opportunityId }).eq('id', row!.id)
              if (oerr) console.error('catalog-package: opportunity_id não gravado (migration aplicada?)', oerr.message)
              else await admin.from('agent_performance').insert({ company_id: company.id, agent_role: 'cmo', task_key: 'opportunity_piece_created', task_description: `opp:${opportunityId} peça ${row!.id}`, latency_ms: 0, tokens_used: 0, success: true }) // marca que a peça existiu (a exclusão do rascunho não a apaga)
            } catch (e) { console.error('catalog-package: opportunity_id falhou', e) }
          }
          await saveItemPick(admin, row!.id as string, itemPick) // UPDATE à parte e tolerante (PITFALLS)
          await scoreTestContent(supabaseUrl, serviceKey, company.id as string, row!.id as string)
          generated.push({ recipe, pillar: pillarKey, planned_for: slot.date, id: row!.id as string, over_capacity: slot.overCapacity })
        } finally {
          await costOp.finish(admin, { companyId: company.id as string, role: 'conteudo', taskKey: 'ai_text_catalog', description: `Pacote do imóvel: ${recipe} · ${String(item.title ?? '')}`.slice(0, 200), refId: costRef, trigger: internal ? 'cron' : 'manual' })
        }
      }
    }

    return json({ ok: true, generated, skipped })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
}))

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}
