/**
 * creative-generate — Fase 2: Diretor Criativo + Personalidades + Biblioteca.
 *
 * Gera um post de teste como uma agência de verdade, em dois passos:
 *   1) Diretor Criativo decide o BRIEF (objetivo, formato, sistema visual,
 *      ângulo de hook, CTA, oferta) e escolhe a PERSONALIDADE certa, olhando a
 *      Inteligência (insights) e os recursos disponíveis na Biblioteca.
 *   2) A personalidade EXECUTA o brief, consultando a Biblioteca (o framework/
 *      hook/sistema visual escolhidos) e escreve o post.
 *
 * Grava isolado em marketing_ai_test_content (com o brief) — cai no mesmo QC
 * (content-test: score/regenerate/vault). Nada publica sozinho.
 *
 * Dois modos de chamada:
 *   - Interativo: JWT do dono, gera 1 post pra empresa dele (botão "Gerar
 *     post de teste" ou "Testar essa ideia").
 *   - Cron em lote (`cron_secret`, sem `company_id`): roda 1x/dia (10h BRT,
 *     job "auto-daily-test-10am-brt") pra toda empresa com
 *     marketing_ai_config.auto_daily_test = true — o botão da Área de
 *     Testes liga isso, e auto_daily_test_image decide se gera imagem junto.
 */
import { CONTENT_POSTS_OFF, contentPostsAllows, contentPostsOffBody, isContentPostsOn } from '../_shared/contentPosts.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { weeklyMixPlan, weekSlots, fetchFormatCatalog, fetchFormatAliases, fetchContentRules, ensureMinVideos, labelMix, familyOf, inWeeklyPlan, type ContentPlan } from '../_shared/formatCatalog.ts'
import { fetchMarketItems, buildMarketContext, cleanMarketContext, type MarketContext } from '../_shared/marketContext.ts'
import { applyQueroLock, buildSlotIntent, cleanIntent, withMarketContext, cleanLabels, dropUnknownPilar, fetchSSPillars, intentBlock, type SlotIntent } from '../_shared/slotIntent.ts'
import { hasPaidAccess, NEW_FLOW_FROM, requirePaidAccess } from '../_shared/access.ts'
import { ADDON_REQUIRED_MESSAGE, addonStatus } from '../_shared/addonCredit.ts'
import { fitsCap, HF_EDIT_COST_USD, logPhotoRetouch } from '../_shared/spendCap.ts'
import { privateFieldKeys } from '../_shared/nearbyPlaces.ts'
import { loadLessons, lessonsBlock, relearn } from '../_shared/contentLessons.ts'
import { deckPromptRules, DECK_SLIDE_JSON, lockSlide, inventedNumbers, normalizeDeck, normalizeSlide, numbersOf, pickCoverStyle, rewritePrompt, slideSummary, type DeckSlide } from '../_shared/deckSlides.ts'
import { decideVideoCta, queroNotice, sanitizeCaptionCta } from '../_shared/videoCta.ts'
import { stripPieceTexts, internalNotesNotice, EMPTY_CAPTION_NOTICE } from '../_shared/internalNotes.ts'
import { callClaude as callModel, CHEAP_MODEL, checkAndSave, fetchFaqConfig, getTavilyKey, isDue, isUsableTip, numbersIn, type FaqRow } from '../_shared/faqCheck.ts'
import { decideTopic, guardDeck, loadGuardCfg, topicBlock, topicNote, type Ask, type TopicDecision } from '../_shared/deckGuard.ts'
import { captionRewritePrompt, claimCtx, claimPromptRule, claimNotice, cutClaims, cutHashtags, cutSlide, itemFacts, loadClaimCfg, lockDeckClaims, lockText, type ClaimCtx } from '../_shared/claimLock.ts'
import { allowedValues } from '../_shared/numberGuard.ts'
import { cachedContent, logAiCost, newCostTracker, type CostTracker } from '../_shared/aiCost.ts'
import { complianceNotice, cutPublicText, loadPublicTextRules, publicTextPromptRule } from '../_shared/compliance.ts'
import { fallbackCardPlan, hasMarketSource, hasUsableImage, needsImage, pieceTrendIssues, resolveTemplate, trendNotice, trendPromptRule } from '../_shared/pieceGuard.ts'
import { pickCoverPhoto, pickMiddlePhotos, type CatalogPhoto } from '../_shared/carouselOffer.ts'
import { allowedTemplates, chooseCta, editorialRulesFrom, educationalOverflow, experientialRule, pickUnregulatedAlternative, stripExperiential, swapCtaText, type EditorialRules, type Objective } from '../_shared/editorialRules.ts'
import { blockingThemes, findRepeat, pickAlternative, recentThemes, themeBlock, themeRetryNote, weekStartOf, weekThemesOf } from '../_shared/themeDedupe.ts'
import { assignFaqTips, fetchThemeCfg, planWeekThemes, recipeBlocked } from '../_shared/weekThemes.ts'
import { classifyByTerms, resolveAlias, topicText } from '../_shared/deckTopic.ts'
import { currentWeekBRT } from '../_shared/publishSlot.ts'
import { buildOpportunityJob } from '../_shared/opportunityPieceJob.ts'
import { buildPickReason, cleanItemPick, fetchItemCfg, getItem, listPickableItems, ownerBlockMessage, rankItems, saveItemPick, usageLastDays, type ItemPick } from '../_shared/itemService.ts'
import { checkCaption, promptRules as captionRules, rewriteRequest, stripForbidden, findForbidden } from '../_shared/captionGuard.ts'
import { formatPrice, PAIR_NOTICE, tourCfgFrom, tourNotice, WAITING_STUDIO_PRE } from '../_shared/tourPick.ts'
import { roomOf, tourOrderCfgFrom, tourRoomLabels, tourSegments, withOutsideFirst } from '../_shared/tourOrder.ts'
import { blocks, checkPassages } from '../_shared/passageCheck.ts'
import { studioReady } from '../_shared/tourEngine.ts'
import { chooseTour, fetchTourCfg, planTours, previousCaptions, type TourPlan } from '../_shared/tourSlot.ts'
import { fetchRetry, mapLimit } from '../_shared/rateLimitRetry.ts'
import { claudeBody, textOf, MODEL_WRITE } from '../_shared/aiModels.ts'
import { aiPausedBody, aiPausedDecision, isAiPaused } from '../_shared/aiPaused.ts'
import { isVideoPaused, VIDEO_PAUSED_MESSAGE } from '../_shared/videoCredit.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
type SupaClient = ReturnType<typeof createClient>

interface Company { id: string; business_name: string; business_type: string | null; city: string | null; goal: string | null; business_description: string | null; ideal_customer: string | null; language: string | null; telegram_chat_id: string | null; vertical_key: string | null; playbook_answers: Record<string, unknown> | null; instagram_username?: string | null }

// Ficha de setor (vertical_playbooks) + respostas do onboarding, mescladas
// num bloco de texto pra injetar no prompt. Ficha vazia (caso 'generico', ou
// qualquer setor sem ficha configurada) + sem respostas = devolve '' = o
// prompt fica idêntico ao de antes desta função existir. Nunca derruba a
// geração por causa de erro no banco de fichas (try/catch).
async function fetchPlaybookBlock(admin: SupaClient, verticalKey: string, playbookAnswers: Record<string, unknown> | null): Promise<string> {
  try {
    const { data } = await admin.from('vertical_playbooks').select('name, config').eq('key', verticalKey).eq('enabled', true).maybeSingle()
    const c = (data?.config ?? {}) as Record<string, unknown>
    const parts: string[] = []
    if (typeof c.tone === 'string' && c.tone) parts.push(`Tom de voz do setor: ${c.tone}`)
    if (Array.isArray(c.rules) && c.rules.length) parts.push(`Regras obrigatórias do setor:\n${(c.rules as string[]).map(r => `- ${r}`).join('\n')}`)
    if (c.pillars && typeof c.pillars === 'object' && Object.keys(c.pillars).length) {
      parts.push(`Pilares de conteúdo e peso sugerido: ${Object.entries(c.pillars as Record<string, number>).map(([k, v]) => `${k} ${v}%`).join(', ')}`)
    }
    if (c.hooks_by_pillar && typeof c.hooks_by_pillar === 'object' && Object.keys(c.hooks_by_pillar).length) {
      parts.push(`Ganchos de referência por pilar:\n${Object.entries(c.hooks_by_pillar as Record<string, string[]>).map(([k, arr]) => `${k}: ${arr.join('; ')}`).join('\n')}`)
    }
    if (c.ctas && typeof c.ctas === 'object' && Object.keys(c.ctas).length) {
      parts.push(`CTAs recomendados: ${Object.entries(c.ctas as Record<string, string>).map(([k, v]) => `${k} → "${v}"`).join(', ')}`)
    }
    if (c.vocabulary && typeof c.vocabulary === 'object' && Object.keys(c.vocabulary).length) {
      parts.push(`Vocabulário do setor: ${Object.entries(c.vocabulary as Record<string, string>).map(([k, v]) => `${k}=${v}`).join(', ')}`)
    }
    const answers = playbookAnswers && typeof playbookAnswers === 'object'
      ? Object.entries(playbookAnswers).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && v.length === 0))
      : []
    if (answers.length) {
      parts.push(`Respostas do cadastro desta empresa (preferência real, sobrepõe qualquer padrão genérico do setor):\n${answers.map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n')}`)
    }
    if (!parts.length) return ''
    return `\n\nFICHA DE SETOR — "${String(data?.name ?? verticalKey)}":\n${parts.join('\n\n')}`
  } catch { return '' }
}

// Só os pesos dos pilares da ficha (config.pillars) — usado pra saber em
// quais chaves de pilar vale a pena checar ocupação na semana (ver
// fetchWeekPillarOccupancy). 'generico' ou ficha sem pilares → {} (nunca
// muda o comportamento de quem não tem ficha).
async function fetchPillarWeights(admin: SupaClient, verticalKey: string): Promise<Record<string, number>> {
  if (verticalKey === 'generico') return {}
  try {
    const { data } = await admin.from('vertical_playbooks').select('config').eq('key', verticalKey).eq('enabled', true).maybeSingle()
    const c = (data?.config ?? {}) as Record<string, unknown>
    return (c.pillars && typeof c.pillars === 'object') ? c.pillars as Record<string, number> : {}
  } catch { return {} }
}

// Mesmo padrão de generate-posts/index.ts — avisa em tempo real quando o
// cron cria post(s) novo(s) esperando aprovação. Antes, quem cobria isso
// pro Calendário da Semana e pro teste diário era só o resumo geral do
// daily-briefing (removido — o dono pediu só aviso de post pra aprovar ou
// acontecimento importante, sem relatório diário).
async function notifyMarketing(chatId: string | null | undefined, companyId: string, event: string, data?: Record<string, unknown>) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const secret = Deno.env.get('BOT_WEBHOOK_SECRET')
  if (!supabaseUrl) return
  fetch(`${supabaseUrl}/functions/v1/log-bot-event`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secret: secret ?? '', bot_name: 'marketing', event_type: event, company_id: companyId, telegram_chat_id: chatId ? Number(chatId) : null, data }),
  }).catch(() => {})
}
interface Config { agent_name: string; brand_voice: string | null; tone: string | null; target_audience: string | null; content_pillars: string[]; marketing_goals: string | null; business_objectives: string | null }
interface Know { kind: string; title: string; content: string; module?: string }

// O que o negócio REALMENTE faz vem do onboarding (business_description),
// sempre real e específico — nunca depende do Marketing AI ter sido
// configurado (marketing_ai_config fica vazio até o dono/equipe preencher).
// Sem isso, o agente cai no nome+tipo genérico e inventa um posicionamento
// que não bate com o negócio de verdade.
// Regra 5 (nunca inventar) vale pra história também: o teste de 2026-10-14
// gerou um "depoimento" de cliente que nunca existiu ("Ele me mandou uma
// mensagem…", "o negócio foi fechado"). Vale pra qualquer setor.
// C7: regras editoriais da ficha (teto do educativo, CTA por objetivo, modelos desligados, frases experienciais). Sem ficha = desligado.
async function fetchEditorialRules(admin: SupaClient, verticalKey: string | null): Promise<EditorialRules> {
  if (!verticalKey) return editorialRulesFrom(null)
  try { const { data } = await admin.from('vertical_playbooks').select('config').eq('key', verticalKey).eq('enabled', true).maybeSingle(); return editorialRulesFrom(data?.config ?? null) } catch { return editorialRulesFrom(null) }
}
/** Objetivo da peça enquanto o C10 não grava o objetivo da vaga: educativo/dica = destravar a decisão; o resto = provar que conhece o bairro. */
const objectiveOfPost = (format: string | null | undefined, rules: EditorialRules): Objective => (rules.educationalFormats.includes(String(format ?? '')) ? 'decisao' : 'bairro')
/** CTAs da semana da peça (peças ativas), para o teto de repetição. */
async function weekCtasOf(admin: SupaClient, companyId: string, day: string): Promise<string[]> {
  const ws = weekStartOf(day), we = new Date(Date.parse(`${ws}T00:00:00Z`) + 6 * 86400000).toISOString().slice(0, 10)
  const { data } = await admin.from('marketing_ai_test_content').select('cta').eq('company_id', companyId).gte('planned_for', ws).lte('planned_for', we).not('status', 'in', '(archived,rejected)')
  return ((data ?? []) as { cta: string | null }[]).map(r => r.cta ?? '').filter(Boolean)
}

/** C7 (a): tema regulado sem dica liberada e sem tema alternativo — a vaga não vira peça (nunca o texto fixo vazio). */
export class NoReleasedTipError extends Error { constructor(label: string) { super(`Sem dica liberada${label ? ` de ${label}` : ''} e sem tema alternativo na ficha: a vaga não virou peça (o texto fixo vazio não é publicado).`); this.name = 'NoReleasedTipError' } }

const HONESTY_RULE = 'REGRA INEGOCIÁVEL: nunca invente cliente, depoimento, conversa, caso, venda/negócio fechado, número, distância ("a 10 minutos de…") ou fato do bairro que não esteja nos dados acima. Pode falar de forma geral ("quem vem de fora costuma…"), nunca como se tivesse acontecido. Nunca atribua ao corretor experiência pessoal que ele não informou ("na minha experiência", "já vi muitos clientes").'

function preamble(config: Config, company: Company, playbookBlock = ''): string {
  const name = config.agent_name?.trim() || 'Agente de Marketing'
  return `Você é ${name}, o agente de marketing de "${company.business_name}" (${company.business_type ?? 'negócio'} em ${company.city ?? 'Brasil'}).
${company.business_description ? `O que o negócio faz de verdade: ${company.business_description}.` : ''}
Voz da marca: ${config.brand_voice ?? 'não definida'}. Tom: ${config.tone ?? 'não definido'}.
Público-alvo: ${config.target_audience ?? company.ideal_customer ?? 'não definido'}.
Pilares: ${config.content_pillars.join(', ') || 'não definidos'}.
Objetivos: ${config.marketing_goals ?? config.business_objectives ?? 'crescer e engajar'}.
${company.language === 'en' ? 'IMPORTANTE: escreva TODO o conteúdo (legenda, hook, CTA, hashtags) em inglês — este negócio atende clientes que falam inglês.' : ''}
${HONESTY_RULE}
Ao citar um item do catálogo, use o nome exatamente como está no cadastro (ex.: "Apartamento Barra da Tijuca" — sem acrescentar "em/na/no").${playbookBlock}`
}

function defaultConfig(company: Company): Config {
  return { agent_name: 'Agente de Conteúdo', brand_voice: null, tone: null, target_audience: null, content_pillars: ['bastidores', 'novidades', 'depoimentos'], marketing_goals: company.goal ?? null, business_objectives: company.goal ?? null }
}

// cachePrefix: começo do prompt que se repete entre chamadas (passo 3 da economia de custos) — o texto enviado não muda.
async function callClaude(anthropicKey: string, prompt: string, maxTokens = 1400, track?: CostTracker, cachePrefix?: string): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(claudeBody(MODEL_WRITE, { max_tokens: maxTokens, messages: [{ role: 'user', content: cachedContent(prompt, cachePrefix) }] })),
  })
  if (!res.ok) throw new Error(`Claude error: ${await res.text()}`)
  const data = await res.json()
  track?.add(MODEL_WRITE, data.usage)   // custo real (A.6): tokens da resposta → aiCost.ts
  return textOf(data).replace(/```(?:json)?\n?/g, '').trim()
}

function parseObj(raw: string): Record<string, unknown> {
  try { return JSON.parse(raw) } catch { /* */ }
  const m = raw.match(/\{[\s\S]*\}/)
  if (m) { try { return JSON.parse(m[0]) } catch { /* */ } }
  return {}
}

// Extrai um post do texto da IA de forma tolerante: aceita array, objeto único,
// ou JSON cercado de texto. Devolve null só se realmente não houver post.
function extractOne(raw: string): Record<string, unknown> | null {
  const tryParse = (s: string): unknown => { try { return JSON.parse(s) } catch { return null } }
  let v: unknown = tryParse(raw)
  if (!v) { const a = raw.match(/\[[\s\S]*\]/); if (a) v = tryParse(a[0]) }
  if (!v) { const o = raw.match(/\{[\s\S]*\}/); if (o) v = tryParse(o[0]) }
  if (Array.isArray(v)) v = v[0]
  if (v && typeof v === 'object' && ((v as Record<string, unknown>).caption || (v as Record<string, unknown>).idea)) return v as Record<string, unknown>
  return null
}

// businessDescription conecta a foto ao negócio de verdade (não só ao tipo
// genérico). `conceptHint` é uma tradução FOTOGRÁFICA curada do sistema
// visual escolhido (ver PHOTO_HINT) — nunca o texto cru da Biblioteca: os
// sistemas visuais que são card gráfico/texto (Tweet Print, Antes/Depois,
// Infográfico) não são composição de foto, e mandar essa descrição pro
// gerador de foto fazia a IA tentar desenhar um card cheio de texto
// (garantido "no text" logo depois no mesmo prompt) — saía borrado/
// ilegível e às vezes virava colagem de vários "quadros" numa imagem só.
// Tweet Print/Antes-Depois agora viram o card gráfico de verdade via
// render-format (ver renderGraphicCard); Infográfico fica só na legenda
// (não dá pra "traduzir" um dado real sem inventar número).
// Chama o mesmo controle de qualidade do botão "Avaliar" (content-test),
// server-a-server via service role — funciona tanto no clique interativo
// quanto no lote automático diário (nenhum usuário logado nesse caso).
async function scoreTestContent(companyId: string, testId: string): Promise<boolean> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) return false
  const res = await fetchRetry(`${supabaseUrl}/functions/v1/content-test`, {
    method: 'POST', headers: { Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'score', test_id: testId, company_id: companyId }),
  })
  if (!res.ok) throw new Error(`content-test score falhou: ${await res.text()}`)
  const data = await res.json().catch(() => ({})) as { auto_vault?: boolean }
  return !!data.auto_vault
}

// Só refaz se a invocação ainda tem folga: passou de ~100 s desde o início → deixa a peça pra decisão do dono.
const AUTO_REDO_MAX_ELAPSED_MS = 100_000
async function autoRedoOnce(companyId: string, testId: string): Promise<boolean> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL'), serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) return false
  const res = await fetchRetry(`${supabaseUrl}/functions/v1/content-test`, {
    method: 'POST', headers: { Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'regenerate', auto: true, test_id: testId, company_id: companyId }),
  })
  if (!res.ok) { await res.body?.cancel(); return false }
  const data = await res.json().catch(() => ({})) as { auto_vault?: boolean }
  return !!data.auto_vault
}

// REGRA CRÍTICA (arquitetural, não é sugestão): o gerador de imagem só
// desenha a CENA VISUAL — nunca escreve, soletra ou desenha texto nenhum.
// Copy de verdade (hook/CTA/legenda) NUNCA entra neste prompt — só o
// conceito visual curto (`evoke`, feito só a partir de `idea`, nunca de
// caption/hook_angle/offer). Isso existe porque já vimos o bug de verdade:
// uma faixa de festa saiu com "LIGA OF SCRADS" (a IA "alucinando" texto
// sem sentido) — pedir a foto SEM nenhuma pista de texto reduz isso na
// raiz, em vez de só torcer pro analista visual (content-test) pegar depois.
const NO_TEXT_RULE = 'CRITICAL: this image must contain ONLY the visual scene — environment, people, products, objects, lighting, composition. Absolutely NO text of any kind anywhere in the image: no headlines, captions, CTAs, logos with text, signs, banners, posters, screens, labels, packaging text, watermarks, or simulated/gibberish lettering. If the scene naturally includes an object that would normally carry text (a sign, menu, screen, clipboard, label), render it completely blank — a clean empty surface. Never attempt to write, spell, or render any character.'

async function generateImage(companyId: string, businessType: string | null, evoke: string, conceptHint?: string, brandStyle?: string, businessDescription?: string): Promise<string | null> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY')
  if (!supabaseUrl || !serviceKey) return null
  try {
    const prompt = `Professional social media photo for a Brazilian small business${businessDescription ? ` (${businessDescription})` : businessType ? ` (${businessType})` : ''}.${conceptHint ? ` Composition: ${conceptHint}.` : ''}${brandStyle ? ` ${brandStyle}` : ''} Commercial photography, warm natural lighting, polished and inviting. ${NO_TEXT_RULE} The photo must clearly and specifically depict this exact visual concept, not a generic stock photo: ${evoke}`
    const res = await fetch(`${supabaseUrl}/functions/v1/generate-image`, {
      method: 'POST', headers: { Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
      // force_new: cada post de teste tem que ser uma imagem NOVA de verdade —
      // sem isso, o generate-image cacheia por prompt+empresa e, quando o
      // Diretor/Copywriter convergem numa ideia parecida com a de um post
      // recente (ou já agendado pro Vault), devolvia a MESMA imagem já usada
      // — o dono viu isso acontecer com um post agendado pro dia seguinte.
      body: JSON.stringify({ prompt, size: '1024x1024', company_id: companyId, force_new: true }),
    })
    const data = await res.json().catch(() => ({})) as { url?: string }
    return res.ok && data.url ? data.url : null
  } catch (e) { console.error('generateImage error:', e); return null }
}

// ── Vault com foto REAL + Higgsfield (pedido do dono, 2026-10-14) ──────────
// Setor cuja ficha pede `real_photo_first` (ex.: imóveis): o post genérico
// usa uma foto REAL do catálogo, tratada pela Higgsfield (Qwen Image 3 Edit:
// só luz, cor e nitidez — mesmo tratamento do criativo do kit grátis), em
// vez de imagem inventada pela OpenAI. Texto continua só via render-format
// ou legenda (regra 4). Sem foto real cadastrada → cai no fluxo antigo.
const RETOUCH_ENDPOINT = '/alibaba/qwen-image-3/edit'
const RETOUCH_PROMPT = 'Professional real-estate photo retouch of this exact place. Improve exposure and white balance, brighten the shadows, ' +
  'make the natural light warm and inviting, increase clarity and sharpness, straighten vertical lines. Keep everything else identical: ' +
  'do not add, remove, move or change any furniture, object, wall, floor, window, door, view or architecture. No text, no letters, no logos, no watermark.'
const RETOUCH_NEGATIVE = 'added furniture, removed objects, changed layout, extra windows, text, letters, logo, watermark, people, distortion'

async function fetchRealPhotoPool(admin: SupaClient, company: Company): Promise<string[]> {
  try {
    const { data: pb } = await admin.from('vertical_playbooks').select('config').eq('key', company.vertical_key ?? 'generico').eq('enabled', true).maybeSingle()
    if ((pb?.config as { real_photo_first?: boolean } | null)?.real_photo_first !== true) return []
    const { data } = await admin.from('marketing_ai_knowledge').select('meta').eq('company_id', company.id).eq('kind', 'product')
    const urls: string[] = []
    for (const r of (data ?? []) as { meta: { photos?: { url?: string }[] } | null }[]) for (const ph of r.meta?.photos ?? []) if (ph?.url) urls.push(ph.url)
    for (let k = urls.length - 1; k > 0; k--) { const m = Math.floor(Math.random() * (k + 1)); [urls[k], urls[m]] = [urls[m], urls[k]] }
    return urls
  } catch { return [] }
}

// Trata a foto real na Higgsfield e guarda no nosso Storage (o link deles
// expira). Espera até ~75s; se não der, devolve null e quem chamou usa a foto
// real sem tratamento (nunca trava o post).
async function retouchRealPhoto(admin: SupaClient, companyId: string, photo: string): Promise<string | null> {
  const cred = (Deno.env.get('HF_CREDENTIALS') ?? '').trim()
  if (!cred) return null
  const headers = { Authorization: `Key ${cred}`, 'Content-Type': 'application/json' }
  try {
    const res = await fetch(`https://api.higgsfield.ai${RETOUCH_ENDPOINT}`, {
      method: 'POST', headers, signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({ prompt: RETOUCH_PROMPT, negative_prompt: RETOUCH_NEGATIVE, image_urls: [photo], resolution: '1k', aspect_ratio: '3:4', enable_thinking: false, prompt_extend: false }),
    })
    const out = await res.json().catch(() => ({})) as { request_id?: string }
    if (!res.ok || !out.request_id) { console.log('[vault-real] higgsfield recusou', res.status); return null }
    await logPhotoRetouch(admin, companyId) // aceito = cobrado (teto único, _shared/spendCap.ts)
    const deadline = Date.now() + 75_000
    while (Date.now() < deadline) {
      await new Promise(r => setTimeout(r, 5000))
      const st = await fetch(`https://api.higgsfield.ai/requests/${encodeURIComponent(out.request_id)}/status`, { headers, signal: AbortSignal.timeout(20_000) })
      if (!st.ok) continue
      const d = await st.json() as { status?: string; images?: { url?: string }[] }
      const url = d.images?.[0]?.url
      if (d.status === 'completed' && url) {
        const img = await fetch(url, { signal: AbortSignal.timeout(60_000) })
        if (!img.ok) return null
        const path = `renders/${companyId}/vault-real-${crypto.randomUUID()}.png`
        const { error } = await admin.storage.from('post-images').upload(path, new Uint8Array(await img.arrayBuffer()), { contentType: img.headers.get('content-type') ?? 'image/png', upsert: false })
        if (error) { console.log('[vault-real] upload falhou', error.message); return null }
        return admin.storage.from('post-images').getPublicUrl(path).data.publicUrl as string
      }
      if (['failed', 'nsfw', 'canceled'].includes(String(d.status))) return null
    }
  } catch (e) { console.log('[vault-real] falhou', String(e)) }
  return null
}

// Modelos de imagem disponíveis pro Diretor escolher — os MESMOS templates
// reais de "Gerar imagem de formato" (formatTemplates/render-format), não
// uma lista solta desconectada ("livre" é o equivalente conceitual de
// "photo" lá — ver FORMAT_CLASS em shared.ts). TODOS, incluindo "livre",
// são escolhas deliberadas com um USO específico — nenhum é "o padrão pra
// quando não souber o que escolher". O Diretor decide isso ANTES de
// qualquer geração de imagem/texto acontecer, nunca depois. 'product' só
// entra na lista se a empresa já tem foto real de produto cadastrada —
// nunca oferece uma opção que não tem como cumprir de verdade.
// REGRA: essa lista e a de formatTemplates.tsx/TEMPLATES precisam ficar
// sempre em sincronia — tirando/adicionando um formato aqui, espelhar lá
// (e vice-versa). Foi assim que "Anúncio" e "Antes/Depois" saíram dos
// dois lugares juntos, e "Estatística" nunca chegou a entrar aqui.
// "product" (foto real), "review" (avaliação real) e "market_watch" (número
// real) só entram quando a empresa TEM esse dado de verdade — sem isso a IA
// inventaria avaliação/número falso pra preencher o card (pedido do dono,
// 2026-09: formato que depende de info que não existe ainda fica de fora da
// rotação automática E da escolha manual até a info existir).
const TEMPLATE_DESC = (hasProduct: boolean, hasReview: boolean, hasStat: boolean): Record<string, string> => ({
  livre: 'Foto realista e ESPECÍFICA do negócio, sem texto embutido na imagem — a legenda faz o trabalho de texto. Use quando o valor do post está na FOTO em si: um momento real, um clima, um resultado visual que fala por si só (não é o "padrão" — é a escolha certa quando nenhum card de texto serviria melhor que uma foto de verdade).',
  tweet: 'Card estilo "tweet"/nota com uma frase de efeito em texto nítido, sem foto. Bom pra opinião, gancho ou dado curioso forte.',
  ...(hasProduct ? { product: 'Produto centralizado tipo pôster (usa uma foto de produto real já cadastrada), com nome/chamada. Só quando o post é sobre esse produto específico.' } : {}),
  problem: 'Card gráfico "dor → virada": expõe uma dor comum do público (citação entre aspas), muda a perspectiva e fecha com um insight. Bom pra atrair quem se identifica com o problema.',
  faq: 'Card gráfico "pergunta do cliente → resposta da marca": quebra uma dúvida/objeção real e comum do segmento. Bom pra educar e reduzir hesitação.',
  trend: 'Card gráfico de tendências do setor: 3 mudanças/movimentos curtos. Bom pra se posicionar como quem entende do assunto.',
  ...(hasStat ? { market_watch: 'Card gráfico com UM número REAL em destaque (vem pronto, ver "Dado real disponível" abaixo) — NUNCA invente o número.' } : {}),
  ...(hasReview ? { review: 'Card gráfico de prova social com uma avaliação REAL de cliente (vem pronta, ver "Avaliação real disponível" abaixo) — NUNCA invente citação/nome/nota.' } : {}),
})

// Os cards gráficos (tweet/product) têm espaço FIXO e pequeno —
// diferente da legenda do Instagram, que é livre e longa. Cortar a legenda
// pra caber no card (substring bruto) sempre saia cortado no meio da frase,
// ilegível — o bug real que gerou a imagem quebrada mostrada pelo dono.
// A correção certa é pedir pro Copywriter escrever um texto CURTO e
// COMPLETO específico pro card, nunca derivar truncando o texto longo.
// SEM EMOJI em nenhum card_*: a fonte carregada no servidor pra renderizar
// o card (Poppins) não tem glifo de emoji — sai um quadrado/tofu visível no
// lugar (bug real visto pelo dono num Tweet Print). render-format também
// tira qualquer emoji que passar como rede de segurança, mas o certo é
// nunca escrever um pra começo de conversa.
const NO_EMOJI_CARD = 'NUNCA use emoji em nenhum campo "card_*" — a fonte do card não tem esse glifo, vira um quadrado visível.'
const CARD_FIELD_INSTRUCTIONS: Record<string, string> = {
  tweet: `- Preencha TAMBÉM "card_text": a frase de efeito que vai DENTRO do card gráfico (máx. 180 caracteres) — uma frase CURTA e COMPLETA, nunca cortada no meio. ${NO_EMOJI_CARD}`,
  product: `- Preencha TAMBÉM "card_cta" (máx. 4 palavras, tipo "Compre agora" — NUNCA uma frase longa) — vai IMPRESSO no botão da imagem do produto. ${NO_EMOJI_CARD}`,
  problem: `- Preencha TAMBÉM "card_problem" (a dor do público, citação curta entre aspas, máx. 140 caracteres), "card_reframe" (a virada de perspectiva, máx. 100 caracteres) e "card_insight" (o insight final, opcional, máx. 100 caracteres). Frases CURTAS e COMPLETAS, nunca cortadas no meio. ${NO_EMOJI_CARD}`,
  faq: `- Preencha TAMBÉM "card_question" (a pergunta/objeção do cliente entre aspas, máx. 90 caracteres) e "card_answer" (a resposta direta, máx. 140 caracteres). ${NO_EMOJI_CARD}`,
  trend: `- Preencha TAMBÉM "card_title" (o tema da tendência, máx. 60 caracteres) e "card_items" (3 mudanças/itens curtos, cada um máx. 40 caracteres, separados por " | "). ${NO_EMOJI_CARD}`,
  market_watch: `- Preencha TAMBÉM "card_headline" (pergunta/contexto sobre o mercado, máx. 60 caracteres) e "card_insight" (o que o número REAL abaixo significa pro dono, máx. 100 caracteres — NÃO invente o número). ${NO_EMOJI_CARD}`,
}
const CARD_FIELD_JSON: Record<string, string> = {
  tweet: ',"card_text":""',
  product: ',"card_cta":""',
  problem: ',"card_problem":"","card_reframe":"","card_insight":""',
  faq: ',"card_question":"","card_answer":""',
  trend: ',"card_title":"","card_items":""',
  market_watch: ',"card_headline":"","card_insight":""',
}
function round1(n: number): string { return (Math.round(n * 10) / 10).toLocaleString('pt-BR') }
function fmtNum(n: number): string { return Math.round(n).toLocaleString('pt-BR') }
function sourceLabel(s: string): string { const l = s.toLowerCase(); if (l.includes('google')) return 'Google'; if (l.includes('insta')) return 'Instagram'; if (l.includes('face')) return 'Facebook'; return s }

// Prova social e Market Watch precisam de DADO REAL pra existir — nunca
// deixamos a IA inventar avaliação/número (mesma regra de content-engine:
// "nunca inventa número"). Sem dado real, o template nem entra em
// TEMPLATE_DESC — some da rotação automática E da escolha manual (pedido
// do dono, 2026-09: formato que precisa de info que não temos ainda fica
// de fora até a info existir de verdade).
async function fetchRealReview(admin: SupaClient, companyId: string): Promise<{ text: string; author: string; stars: string; source: string } | null> {
  const { data } = await admin.from('reviews').select('author, rating, text, source').eq('company_id', companyId).gte('rating', 4).not('text', 'is', null).order('review_date', { ascending: false }).limit(1).maybeSingle()
  const d = data as { author: string | null; rating: number | null; text: string | null; source: string | null } | null
  if (!d?.text) return null
  return { text: d.text.slice(0, 240), author: d.author || 'Cliente', stars: String(d.rating ?? 5), source: d.source ? sourceLabel(d.source) : '' }
}
async function fetchRealStat(admin: SupaClient, companyId: string): Promise<{ value: string; label: string } | null> {
  const { data: eng } = await admin.from('marketing_ai_tracking_snapshots').select('engagement_rate, avg_reach').eq('company_id', companyId).order('collected_at', { ascending: false }).limit(1).maybeSingle()
  const e = eng as { engagement_rate: number | null; avg_reach: number | null } | null
  if (e?.engagement_rate != null && e.engagement_rate > 0) return { value: `${round1(e.engagement_rate)}%`, label: 'sua taxa de engajamento' }
  if (e?.avg_reach != null && e.avg_reach > 0) return { value: fmtNum(e.avg_reach), label: 'seu alcance médio' }
  const { data: comp } = await admin.from('marketing_ai_competitors').select('avg_engagement').eq('company_id', companyId).order('last_analyzed_at', { ascending: false }).limit(10)
  const rows = (comp ?? []) as { avg_engagement: number | null }[]
  const engs = rows.map(r => r.avg_engagement).filter((v): v is number => v != null && v > 0)
  if (!engs.length) return null
  let avg = engs.reduce((a, b) => a + b, 0) / engs.length
  if (avg <= 1) avg *= 100
  return { value: `${round1(avg)}%`, label: 'o engajamento médio dos concorrentes do seu setor' }
}

// Corta no limite de PALAVRA (nunca no meio de uma) e nunca finge que o
// texto continua — evita repetir o bug de truncar substring bruto.
function capWords(s: string, maxChars: number): string {
  const t = (s ?? '').trim()
  if (t.length <= maxChars) return t
  const cut = t.slice(0, maxChars)
  const lastSpace = cut.lastIndexOf(' ')
  return (lastSpace > maxChars * 0.6 ? cut.slice(0, lastSpace) : cut).trim() + '…'
}

// Pro template "livre", traduz o sistema visual escolhido (quando SÃO
// fotografáveis) numa composição fotográfica de verdade — 'Infográfico'
// fica de fora (dado real ou nada, não dá pra fabricar estatística visual).
const PHOTO_HINT: Record<string, string> = {
  'Comparação': 'side-by-side composition clearly comparing two distinct options or states',
  'Checklist': 'flat-lay composition with the physical items/elements neatly arranged, as if laid out to check off one by one',
  'Timeline': 'a single clear moment representing one step of an ongoing process or journey, implying progression',
}

interface CardBrand { primary: string; name: string; accent?: string; text?: string; bg?: string; logoUrl?: string; primary2?: string; accent2?: string }

// Renderiza o card gráfico de verdade via render-format (SVG → PNG, texto
// nítido, sem custo de IA além das fotos que o card em si precisar). `save:
// false` porque quem grava a linha em marketing_ai_test_content é sempre
// esta função (creative-generate), não o render-format. Encaminha a
// autenticação de quem chamou: bearer do dono (modo interativo) ou
// cron_secret+company_id (modo lote, sem usuário logado).
async function renderGraphicCard(
  auth: { bearer: string; isCron: boolean; cronSecret?: string },
  companyId: string, template: 'tweet' | 'slide' | 'product' | 'problem' | 'faq' | 'trend' | 'market_watch' | 'review' | 'photo', fields: Record<string, string>, brand: CardBrand,
): Promise<string | null> {
  return (await renderGraphicCardFull(auth, companyId, template, fields, brand))?.url ?? null
}

// Igual ao renderGraphicCard, mas devolve também o `overflow` do render-format (texto que não coube no quadro).
async function renderGraphicCardFull(
  auth: { bearer: string; isCron: boolean; cronSecret?: string },
  companyId: string, template: 'tweet' | 'slide' | 'product' | 'problem' | 'faq' | 'trend' | 'market_watch' | 'review' | 'photo' | 'tour_endcard', fields: Record<string, string>, brand: CardBrand,
  size?: { width: number; height: number },
  background?: string | null,
): Promise<{ url: string; overflow: boolean } | null> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  if (!supabaseUrl) return null
  try {
    const body: Record<string, unknown> = { template, fields, brand, save: false, ...(size ?? {}), ...(background ? { background } : {}) }
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (auth.isCron && auth.cronSecret) { body.cron_secret = auth.cronSecret; body.company_id = companyId }
    else headers.Authorization = auth.bearer
    const res = await fetchRetry(`${supabaseUrl}/functions/v1/render-format`, { method: 'POST', headers, body: JSON.stringify(body) })
    const data = await res.json().catch(() => ({})) as { url?: string; overflow?: boolean }
    return res.ok && data.url ? { url: data.url, overflow: data.overflow === true } : null
  } catch (e) { console.error('renderGraphicCard error:', e); return null }
}

const slugHandle = (name: string): string => {
  const s = name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '')
  return s.slice(0, 15) || 'negocio'
}

function listByKind(lib: Know[], kind: string): string {
  return lib.filter(k => k.kind === kind).map(k => `- ${k.title}: ${k.content}`).join('\n') || '(nenhum)'
}
function findContent(lib: Know[], kind: string, title: string | undefined): string {
  if (!title) return ''
  const e = lib.find(k => k.kind === kind && k.title.toLowerCase() === String(title).toLowerCase())
  return e ? `${e.title}: ${e.content}` : ''
}

// Formatos permitidos por módulo: Orgânico faz foto ou carrossel; Stories só
// faz foto (reel/story hoje só geram 1 imagem estática, não vídeo de
// verdade — melhor não prometer um formato que a plataforma não entrega).
// Campanhas (mídia paga) segue livre.
const ALLOWED_FORMATS: Record<string, string[]> = { organico: ['foto', 'carrossel'], stories: ['foto'], campanhas: ['reel', 'carrossel', 'story', 'foto'] }
const MOD_LABEL: Record<string, string> = { organico: 'Post Orgânico', stories: 'Stories', campanhas: 'Campanha (mídia paga)' }

class SkipClaimLock extends Error {}

interface GenOpts {
  bearer: string; isCron: boolean; cronSecret?: string
  // `intent` = texto da intenção da estratégia (intentBlock); só vem das vagas do calendário.
  seed?: { title?: string; hook?: string; angle?: string; format?: string; intent?: string; titleIsFormat?: boolean } | null // titleIsFormat: o título é o nome do formato da vaga (não é assunto)
  // Rótulo único da peça (familia · pilar_ss · tema) + intenção, gravados depois do insert.
  labels?: { familia?: string; pilar_ss?: string; tema?: string }
  intent?: SlotIntent | null
  // Imóvel ligado à peça (só a trava do QUERO usa hoje; post solto não tem).
  itemId?: string | null
  // Etapa 4B: oportunidade que originou a peça (vem de buildOpportunityJob, já conferida no banco). Gravada em saveLabels.
  opportunityId?: string | null
  itemPick?: ItemPick | null   // Fase 4: motivo da escolha do imóvel (gravado em UPDATE à parte)
  ideaId?: string | null
  skipImage?: boolean
  // Escolha manual do dono no botão "Gerar post de teste": undefined/null =
  // automático (rotação estrita), 'random' = sorteia um dos templates
  // existentes, ou a chave exata de um template (força esse e força "foto").
  templateChoice?: string | null
  // Calendário da Semana: pra qual dia (YYYY-MM-DD) este post foi planejado —
  // ver planWeekForCompany(). Sem isso (geração avulsa normal) fica null.
  plannedFor?: string | null
  // Tema já reservado pro plano da semana inteira (planWeekThemes) — a vaga escreve sobre ele; `themeNote` vai pro reasoning.
  reservedTheme?: string | null
  /** Temas que as OUTRAS vagas da semana reservaram (C1b, 23/11): contam como "já na semana" na conferência. */
  weekReserved?: string[]
  themeNote?: string | null
  // Carrossel de slides (tipo apresentação) a partir de uma ideia/trend —
  // pedido do dono 2026-10-14: "post do zero, tipo PowerPoint, só pela ideia
  // que a trend traz". Cada slide é um card do render-format (texto nítido da
  // marca, custo zero); a IA de imagem nunca escreve texto (regra 4).
  deck?: boolean
  // Vaga de dica_faq sem dica liberada: o carrossel sai como dica geral (sem número, prazo, taxa nem lei), conferida em código.
  forceGeneral?: boolean
  slotFormat?: string // C7: formato da vaga do plano (objetivo da peça para o CTA)
}

// Rótulo único da peça (familia · pilar_ss · tema→pillar) + intenção que a guiou.
// UPDATE separado e tolerante, NUNCA no insert: se a migration das colunas ainda não
// foi aplicada, a peça nasce sem rótulo mas nasce (docs/PITFALLS.md).
async function saveLabels(admin: SupaClient, id: string, l?: { familia?: string; pilar_ss?: string; tema?: string } | null, intent?: SlotIntent | null, opportunityId?: string | null): Promise<void> {
  // Etapa 4B: vínculo com a oportunidade num UPDATE à parte (se a coluna ainda não existe, os rótulos abaixo não se perdem).
  if (opportunityId) {
    try {
      const { data: up, error } = await admin.from('marketing_ai_test_content').update({ opportunity_id: opportunityId }).eq('id', id).select('company_id').maybeSingle()
      if (error) console.error('saveLabels: opportunity_id não gravado (migration aplicada?)', id, error.message)
      else if (up?.company_id) await admin.from('agent_performance').insert({ company_id: up.company_id, agent_role: 'cmo', task_key: 'opportunity_piece_created', task_description: `opp:${opportunityId} peça ${id}`, latency_ms: 0, tokens_used: 0, success: true }) // marca que a peça existiu (excluir o rascunho não a apaga)
    } catch (e) { console.error('saveLabels: opportunity_id falhou', id, e) }
  }
  const upd: Record<string, unknown> = {}
  if (l?.familia) upd.familia = l.familia
  if (l?.pilar_ss) upd.pilar_ss = l.pilar_ss
  if (l?.tema && l.tema !== 'qualquer') upd.pillar = l.tema
  if (intent) upd.intent = intent
  if (!Object.keys(upd).length) return
  try {
    const { error } = await admin.from('marketing_ai_test_content').update(upd).eq('id', id)
    if (error) console.error('saveLabels: rótulo não gravado (migration aplicada?)', id, error.message)
  } catch (e) { console.error('saveLabels falhou', id, e) }
}

// O núcleo da geração — usado tanto pelo modo interativo (1 empresa, o
// dono clicou) quanto pelo lote diário (várias empresas, cron).
// Custo real (A.6): cada peça grava 1 linha em agent_performance (tokens e dólares medidos nas respostas da Anthropic — Director,
// legenda, refações, trava de afirmação, guarda do carrossel). Falha na gravação nunca derruba a geração. As imagens de IA têm o
// registro próprio do generate-image (task_key image_generation); score/refação automática, o do content-test (fora desta conta).
async function generateForCompany(admin: SupaClient, anthropicKey: string, company: Company, kind: string, opts: GenOpts) {
  const track = newCostTracker(), t0 = Date.now()
  let pieceId: string | null = null, err: string | null = null
  try {
    const r = await generateForCompanyInner(admin, anthropicKey, company, kind, opts, track)
    pieceId = r.id ?? null
    return r
  } catch (e) { err = e instanceof Error ? e.message : String(e); throw e }
  finally {
    await logAiCost(admin, { companyId: company.id, role: 'conteudo', taskKey: 'ai_text_content', description: `Peça do calendário/teste (texto da IA)${pieceId ? ` ${pieceId}` : ''}`, tokens: track.tokens(), costUsd: track.costUsd(), latencyMs: Date.now() - t0, success: !err, error: err, breakdown: track.breakdown(), trigger: opts.isCron ? 'cron' : 'manual', operationId: crypto.randomUUID(), refId: pieceId, calls: track.calls() })
  }
}

async function generateForCompanyInner(admin: SupaClient, anthropicKey: string, company: Company, kind: string, opts: GenOpts, track: CostTracker) {
  const startedAt = Date.now()   // tempo de parede da invocação (teto de 150 s): a refação automática só roda se sobrar folga
  // Fluxo antigo fechado (dono, 2026-10-15): se a ficha do setor desligou o
  // card genérico (post_card — imagem de IA/tweet), QUALQUER pedido de post
  // solto (botão de ideia, cron diário antigo, estratégia antiga) sai como
  // carrossel de slides da marca.
  if (!opts.deck && !(await fetchFormatCatalog(admin, company.vertical_key ?? 'generico', company.id)).some(f => f.key === 'post_card')) opts = { ...opts, deck: true }
  const [{ data: cfgRow }, { data: insRows }, { data: libRows }, { data: visRows }, { data: fmtRows }, { data: bdRow }, { data: recentRows }, { data: productRows }, realReview, realStat, playbookBlock] = await Promise.all([
    admin.from('marketing_ai_config').select('agent_name, brand_voice, tone, target_audience, content_pillars, marketing_goals, business_objectives, allow_carrossel').eq('company_id', company.id).maybeSingle(),
    admin.from('marketing_ai_insights').select('pillar, title, description').eq('company_id', company.id).eq('status', 'open').order('created_at', { ascending: false }).limit(6),
    admin.from('marketing_ai_knowledge').select('kind, title, content, module').or(`company_id.is.null,company_id.eq.${company.id}`).in('module', ['core', kind]),
    admin.from('marketing_ai_knowledge').select('title, meta').or(`company_id.is.null,company_id.eq.${company.id}`).eq('module', 'visual').eq('kind', 'layout').order('created_at', { ascending: false }).limit(8),
    admin.from('marketing_ai_knowledge').select('title, content, meta').eq('company_id', company.id).eq('module', 'formato').order('created_at', { ascending: false }).limit(10),
    admin.from('brand_dna').select('colors, design_notes, kit, logo_url').eq('company_id', company.id).maybeSingle(),
    admin.from('marketing_ai_test_content').select('format, brief').eq('company_id', company.id).order('created_at', { ascending: false }).limit(5),
    // Fotos reais de produto (aba Produtos, Estilos e Visuais) — só existe o
    // template "Foco no Produto" pro Diretor se houver pelo menos uma.
    admin.from('marketing_ai_knowledge').select('title, image_url').eq('company_id', company.id).eq('module', 'visual').eq('kind', 'product').order('created_at', { ascending: false }).limit(1),
    // Mesma regra: "review"/"market_watch" só existem pro Diretor se houver
    // avaliação/número real — ver fetchRealReview/fetchRealStat.
    fetchRealReview(admin, company.id),
    fetchRealStat(admin, company.id),
    fetchPlaybookBlock(admin, company.vertical_key ?? 'generico', company.playbook_answers),
  ])
  const config = (cfgRow as Config | null) ?? defaultConfig(company)
  // Botão "considerar carrossel" (Área de Testes) — desligado por padrão:
  // sem carrossel, todo post vira "foto" e sempre passa pelos templates
  // reais (nenhum deles hoje é pensado pra vários slides).
  const allowCarrossel = !!(cfgRow as { allow_carrossel?: boolean } | null)?.allow_carrossel
  const insights = (insRows ?? []) as { pillar: string; title: string; description: string }[]
  const lib = (libRows ?? []) as Know[]
  // Referências visuais da marca (Layouts & Estilos) — só metadados, limitado (custo).
  const visualRefs = ((visRows ?? []) as { title: string; meta: Record<string, string> | null }[])
    .map(v => { const m = v.meta ?? {}; return `- ${v.title}${m.category ? ` [${m.category}]` : ''}${m.visual_style ? `, estilo ${m.visual_style}` : ''}${m.colors ? `, cores ${m.colors}` : ''}${m.composition ? `, composição ${m.composition}` : ''}` }).join('\n')
  // Conhecimento especializado do módulo que está sendo gerado (Orgânico/Stories/Campanhas).
  const moduleKnow = lib.filter(k => k.module === kind).map(k => `- ${k.title}: ${k.content}`).join('\n') || '(sem específicos ainda)'
  const modLabel = MOD_LABEL[kind] ?? kind

  // Formatos disponíveis (aba Formatos): anatomia de cada tipo de post — quais
  // campos/componentes a IA precisa preencher pra montar aquela imagem.
  const formatsRef = ((fmtRows ?? []) as { title: string; content: string | null; meta: { fields?: string[]; example?: string } | null }[])
    .map(f => { const fields = f.meta?.fields?.length ? ` — campos: ${f.meta.fields.join(', ')}` : ''; return `- ${f.title}${f.content ? `: ${f.content}` : ''}${fields}` }).join('\n')

  // Estilo da marca (Kit): cores + direção de arte entram na foto gerada pela
  // IA — é o "sem asset, a IA gera do zero seguindo o kit".
  type Kit = { colors?: { primary?: string[]; accent?: string[]; text?: string; bg?: string } } | null
  const bd = (bdRow as { colors: string[] | null; design_notes: string | null; kit: Kit; logo_url: string | null } | null) ?? null
  const brandColors = (bd?.colors ?? []).slice(0, 4).join(', ')
  const brandStyle = [brandColors ? `Brand color palette: ${brandColors}.` : '', bd?.design_notes ? `Art direction: ${bd.design_notes}.` : ''].filter(Boolean).join(' ') || undefined
  // Mesmo Kit que a Biblioteca (Estilos e Visuais) e "Gerar imagem de
  // formato" usam — os cards gráficos (Tweet Print/Antes-Depois) saem com
  // a cor/logo reais da empresa, não um laranja genérico.
  const kitColors = bd?.kit?.colors
  const cardBrand: CardBrand = {
    primary: kitColors?.primary?.[0] || bd?.colors?.[0] || '#FF6D29', name: company.business_name,
    accent: kitColors?.accent?.[0], text: kitColors?.text, bg: kitColors?.bg, logoUrl: bd?.logo_url ?? undefined,
    // Cores de reserva: o slide escolhe a 1ª que contrasta com o fundo (slideSystem.pickAccent).
    primary2: kitColors?.primary?.[1] || bd?.colors?.[1], accent2: kitColors?.accent?.[1],
  }
  const product = ((productRows ?? [])[0] as { title: string; image_url: string | null } | undefined) ?? null
  const edRules = await fetchEditorialRules(admin, company.vertical_key ?? null)
  // C7 (e): modelos de card desligados pela ficha (imóveis: "trend" pede tendência sem fonte, "problem" pede citação de dor inventada).
  const templateDesc = allowedTemplates(TEMPLATE_DESC(!!product?.image_url, !!realReview, !!realStat), edRules)
  const templateKeys = Object.keys(templateDesc)
  const templateList = templateKeys.map(k => `"${k}"`).join('|')

  // Últimos formatos/sistemas visuais/frameworks já usados — sem isso o
  // Diretor converge sempre na MESMA escolha "mais lógica" pro negócio
  // (ex: sempre "Antes/Depois" + "BAB" pra um negócio sobre transformação),
  // porque o contexto da empresa não muda entre gerações. Pedir variedade
  // explícita evita repetir o mesmo formato/visual toda vez.
  // Temas das últimas 3 semanas + o que já está agendado (peças de imóvel ficam de fora: a ideia delas é o título do imóvel).
  // Janela e limiar vêm da ficha (content_rules.theme_cooldown_weeks / theme_similarity; padrão 4 semanas) e valem a partir da SEMANA da peça.
  const themeCfg = await fetchThemeCfg(admin, company.vertical_key ?? null)
  const themeWeek = opts.plannedFor || new Date().toISOString().slice(0, 10)
  const { data: themeRows } = await admin.from('marketing_ai_test_content').select('idea, planned_for, created_at').eq('company_id', company.id).is('item_id', null).not('idea', 'is', null).not('status', 'in', '(archived,rejected)')
    .or(`created_at.gte.${new Date(Date.parse(`${weekStartOf(themeWeek)}T00:00:00Z`) - themeCfg.cooldownWeeks * 7 * 86400000).toISOString()},planned_for.gte.${weekStartOf(themeWeek)}`).order('created_at', { ascending: false }).limit(120)
  const pastThemes = recentThemes(blockingThemes(((themeRows ?? []) as { idea: string | null; planned_for: string | null; created_at: string | null }[]).map(r => ({ idea: r.idea, date: r.planned_for || r.created_at })), themeWeek, themeCfg).map(t => ({ idea: t })), 60)
  // Mesma semana (C1b, 21/11): regra mais rígida — mesmo assunto-chave da ficha (sinônimos) ou sobreposição menor. Só peças ativas.
  const weekThemes = [...weekThemesOf(((themeRows ?? []) as { idea: string | null; planned_for: string | null }[]).map(r => ({ idea: r.idea, date: r.planned_for })), themeWeek), ...(opts.weekReserved ?? [])]
  const recent = (recentRows ?? []) as { format: string | null; brief: { visual_system?: string; framework?: string; template?: string } | null }[]
  const recentUsed = recent.filter(r => r.format || r.brief?.visual_system || r.brief?.framework)
    .map(r => `- formato "${r.format ?? '—'}", template "${r.brief?.template ?? '—'}", sistema visual "${r.brief?.visual_system ?? '—'}", framework "${r.brief?.framework ?? '—'}"`).join('\n')

  // Ideia-semente vinda do Creative Agent (opcional): o dono escolheu uma
  // ideia; o Diretor constrói o brief em cima dela em vez de inventar do zero.
  const seed = opts.seed ?? null
  const seedBlock = seed ? `\nIDEIA ESCOLHIDA PELO DONO (construa o brief em cima dela, não invente outra):
- Título: ${seed.title ?? '—'}
- Gancho: ${seed.hook ?? '—'}
- Ângulo: ${seed.angle ?? '—'}
- Formato sugerido: ${seed.format ?? '—'}${seed.format ? ` — RESPEITE esse formato no seu "format" a menos que haja um motivo forte pra mudar (aí explique o motivo em "reasoning"). Nem toda ideia precisa virar carrossel: se o formato sugerido for "foto", gere UMA foto só.` : ''}\n` : ''

  // Intenção da estratégia (pilar de Social Selling, público, mensagem, CTA sugerido). Fica FORA do
  // seedBlock de propósito: o seedBlock entra na lista de "dados" que libera número no carrossel
  // (numbersOf) e a intenção vem de texto da IA da estratégia — não é dado cadastrado (regra 5).
  const intentTxt = seed?.intent ? `\nINTENÇÃO DA ESTRATÉGIA PARA ESTA PEÇA:\n${seed.intent}\n` : ''

  // ── Passo 1: Diretor Criativo → BRIEF ────────────────────────────
  const baseFormats = ALLOWED_FORMATS[kind] ?? ['foto', 'carrossel']
  const allowedFormats = allowCarrossel ? baseFormats : baseFormats.filter(f => f !== 'carrossel')
  const fmtList = allowedFormats.map(f => `"${f}"`).join('|')

  // Template: nunca fica só na mão da IA. Ela convergia sempre no "mais
  // lógico" pro negócio (repetindo o mesmo template, às vezes até gerando
  // conceito quase idêntico a um post recente) — pedido explícito do dono
  // depois de ver uma imagem duplicada de um post já agendado. Resolvido
  // ANTES do Diretor, em ordem de força:
  //  1) o dono escolheu um template específico no botão (ou pediu "random",
  //     já sorteado aqui) → esse manda, sempre, e força "foto".
  //  2) sem escolha manual → rotação estrita pelo PRÓXIMO template da lista
  //     (nunca repete o do post anterior enquanto houver outro disponível),
  //     aplicada depois que o Diretor decidir "format" (só vale se for foto).
  const templateChoiceInput = opts.templateChoice ?? null
  const forcedTemplate = templateChoiceInput === 'random'
    ? templateKeys[Math.floor(Math.random() * templateKeys.length)]
    : (templateChoiceInput && templateKeys.includes(templateChoiceInput) ? templateChoiceInput : null)

  // Mesmo começo em todas as chamadas desta peça (Diretor, execução, refação, plano B): reaproveitado (passo 3).
  const pre = preamble(config, company, playbookBlock)
  const directorPrompt = `${pre}

Você é o DIRETOR CRIATIVO de uma agência. Vai criar um conteúdo do tipo "${modLabel}". Decida o brief usando os insights reais e as boas práticas ESPECÍFICAS desse formato (não use regra genérica).
${seedBlock}${intentTxt}${insights.length ? `\nInsights abertos:\n${insights.map(i => `- [${i.pillar}] ${i.title}: ${i.description}`).join('\n')}` : ''}
${themeBlock(pastThemes, themeCfg.cooldownWeeks)}${opts.reservedTheme ? `\nTEMA RESERVADO PARA ESTA VAGA (já conferido: não repete nada recente nem as outras vagas da semana): "${opts.reservedTheme}". Construa o brief em cima dele; o "idea" do post tem que ser esse tema.\n` : ''}${recentUsed ? `\nÚltimos posts desse negócio (formato/sistema visual/framework já usados — VARIE, não repita o mesmo combo à toa só porque "faz sentido pro negócio"; só repita se você tiver um motivo estratégico real e disser isso em "reasoning"):\n${recentUsed}` : ''}

Boas práticas do formato ${modLabel}:\n${moduleKnow}
${formatsRef ? `\nFormatos disponíveis (escolha a anatomia certa e cite em "format" quando usar um):\n${formatsRef}` : ''}
Personalidades disponíveis:\n${listByKind(lib, 'personality')}
Frameworks de copy:\n${listByKind(lib, 'framework')}
Sistemas visuais (guiam como a LEGENDA é estruturada):\n${listByKind(lib, 'visual_system')}
Hooks de referência:\n${listByKind(lib, 'hook')}

Modelos de imagem disponíveis pra "template" (o motor real que monta a imagem — decida ANTES de qualquer legenda/foto existir, a imagem final tem que encaixar NELE, não o contrário):
${templateKeys.map(k => `- ${k}: ${templateDesc[k]}`).join('\n')}
${product ? `Produto real cadastrado disponível: "${product.title}" (só use "template":"product" se o post for de fato sobre ele).` : ''}
${realReview ? `Avaliação real disponível pra usar no template "review" (NÃO invente outra citação/nome/nota — a que vem aqui é a que vai no card): "${realReview.text}" — ${realReview.author}, ${realReview.stars}★${realReview.source ? ` (${realReview.source})` : ''}.` : ''}
${realStat ? `Dado real disponível pra usar no template "market_watch" (NÃO invente outro número — o que vem aqui é o que vai no card): ${realStat.value}, sobre ${realStat.label}.` : ''}

${opts.deck && !forcedTemplate ? `\nESTE PEDIDO É UM CARROSSEL DE SLIDES DA MARCA ("format":"carrossel"): o modelo de imagem não se aplica (os slides são desenhados pelo sistema de slides). Use "template":"livre" e NÃO justifique a escolha de modelo em "reasoning".\n` : ''}${forcedTemplate ? `\nTEMPLATE JÁ DECIDIDO (não escolha outro — use exatamente "${forcedTemplate}" no seu "template" e monte hook/CTA/oferta pra ele funcionar bem, isso força "format":"foto"): "${forcedTemplate}".\n` : ''}
IMPORTANTE: "format" só pode ser um destes (${modLabel} não suporta os outros): ${fmtList}. "template" só pode ser um destes: ${templateList} — só é usado de verdade quando "format" for "foto" (ignore pra carrossel/reel/story). Passe pelas opções de verdade, uma por uma, e escolha a que MELHOR serve essa ideia específica — nenhuma delas (nem "livre") é o padrão pra quando você não souber o que escolher; TODAS exigem motivo real, que você explica em "reasoning" (cite ali por que escolheu esse template e não outro). VARIE de verdade (veja "Últimos posts" acima — não deixe o mesmo template se repetir sem um motivo estratégico real).
Decida o brief. Retorne APENAS um JSON:
{"objective":"awareness|engagement|conversion","format":${fmtList},"template":${templateList},"visual_system":"<título exato da biblioteca>","personality":"<título exato da biblioteca>","framework":"<título exato da biblioteca>","hook_angle":"ângulo do gancho em 1 frase","cta":"chamada pra ação","offer":"oferta/valor em 1 frase (ou vazio)","reasoning":"por que essas escolhas (incluindo o template), citando o insight"}`

  const brief = parseObj(await callClaude(anthropicKey, directorPrompt, 900, track, pre))
  // Rede de segurança: se a IA ignorar a restrição, força pro formato/
  // template permitido mais próximo em vez de deixar vazar algo não suportado.
  if (!allowedFormats.includes(String(brief.format))) brief.format = allowedFormats[0]
  // Modelo final (pieceGuard.resolveTemplate): a escolha do Diretor fica gravada em brief.director_template e qualquer troca
  // (educativo = slides; rotação automática; botão do dono) é explicada no reasoning — antes o reasoning justificava "faq" e o brief saía "livre".
  const rt = resolveTemplate({ directorTemplate: brief.template, forced: forcedTemplate, deck: opts.deck === true, format: String(brief.format), templateKeys, lastTemplate: recent[0]?.brief?.template ?? null })
  brief.template = rt.template; brief.format = rt.format
  if (rt.directorTemplate) brief.director_template = rt.directorTemplate
  if (rt.note) brief.reasoning = `${brief.reasoning ?? ''} ${rt.note}`.trim()
  const personality = String(brief.personality ?? 'Copywriter')

  // ── Passo 2: a personalidade EXECUTA, consultando a biblioteca ─────────
  const personaContent = findContent(lib, 'personality', personality) || 'Copywriter: texto claro e persuasivo.'
  const frameworkContent = findContent(lib, 'framework', brief.framework as string | undefined)
  const visualContent = findContent(lib, 'visual_system', brief.visual_system as string | undefined)
  const visualSystemTitle = String(brief.visual_system ?? '')

  // Capa do carrossel em rodízio (gancho → pergunta → lista), pela quantidade de carrosséis já feitos.
  // C8 (auditoria 23/11): capa pela arquitetura, não pelo rodízio — o educativo ligado a decisão (arquitetura F) abre com a
  // pergunta real do comprador. Os outros carrosséis seguem o rodízio de antes.
  const coverStyle = !opts.deck ? 'gancho' : opts.slotFormat && edRules.educationalFormats.includes(opts.slotFormat) ? 'pergunta' : pickCoverStyle((await admin.from('marketing_ai_test_content').select('id', { count: 'exact', head: true }).eq('company_id', company.id).eq('format', 'carrossel')).count ?? 0)
  // Decisão do QUERO em código ANTES do prompt: o CTA que o carrossel recebe de exemplo já é o seguro.
  const automation = opts.itemId ? (await admin.from('engagement_automations').select('active, message, keywords').eq('company_id', company.id).eq('item_id', opts.itemId).maybeSingle()).data : null
  const fichaCtas = await fetchFichaCtas(admin, company.vertical_key)
  const quero = decideVideoCta(automation as { active?: boolean; message?: string; keywords?: string[] } | null, fichaCtas)
  // Carrossel educativo com fonte (decisão C, PLANO-CRIATIVOS): o tema decide o modo — regulado (só dicas conferidas),
  // geral (sem fato) ou leve (livre + trava de números). Setor sem faq/termos na ficha: null = fluxo de sempre.
  // Ficha: termos de mercado, campos de preço/quartos e capa com foto. Sem market_claims na ficha a trava fica DESLIGADA e o prompt não muda (regra 6).
  const claimLang: 'pt' | 'en' = String(company.language ?? '').toLowerCase().startsWith('en') ? 'en' : 'pt'
  const claimCfg = await loadClaimCfg(admin, company.vertical_key ?? null, claimLang)
  // Etapa 1B: legenda não rotula quem pode comprar/alugar nem promete resultado (ficha: compliance.public_text). Sem bloco, nada muda.
  const pub = await loadPublicTextRules(admin, company.id)
  const pubRule = publicTextPromptRule(pub?.config, claimLang)
  const ask: Ask = (p, max, cheap) => callModel(anthropicKey, p, max, cheap ? CHEAP_MODEL : undefined, (m, u) => track.add(m, u))
  let guardCfg: Awaited<ReturnType<typeof loadGuardCfg>> = null
  let themeSwap: string | null = null
  let topic: TopicDecision | null = null
  if (opts.deck) {
    try {
      guardCfg = await loadGuardCfg(admin, company.vertical_key ?? null)
      if (guardCfg) topic = await decideTopic({ admin, ...guardCfg, text: topicText({ title: seed?.title, titleIsFormat: seed?.titleIsFormat, hook: seed?.hook, angle: seed?.angle, hookAngle: brief.hook_angle, offer: brief.offer }), forceGeneral: opts.forceGeneral, ask, anthropicKey, company })
      // C7 (a): tema regulado SEM dica liberada não vira peça com texto fixo vazio ("Cada caso tem as suas particularidades").
      // A vaga troca de assunto: primeiro tema alternativo da ficha que não é regulado e não repete. Sem alternativa: a vaga não sai.
      if (guardCfg && topic?.mode === 'geral') {
        const gc = guardCfg
        const isReg = (t: string) => { const k = classifyByTerms(t, gc.tcfg).category; return !!k && gc.tcfg.regulated_categories.includes(k) }
        const alt = pickUnregulatedAlternative(themeCfg.alternatives, isReg, t => !!findRepeat(t, pastThemes, weekThemes, themeCfg))
        if (!alt) throw new NoReleasedTipError(topic.label)
        const was = seed?.title ?? topic.label
        themeSwap = alt
        topic = await decideTopic({ admin, ...gc, text: alt, ask, anthropicKey, company })
        if (topic.mode === 'geral') throw new NoReleasedTipError(topic.label)
        brief.reasoning = `${brief.reasoning ?? ''} Assunto trocado: “${was}” é tema regulado sem dica liberada em Dicas e FAQ; escrevi sobre “${alt}”.`.trim()
      }
    } catch (e) { console.error('creative-generate: classificação do tema falhou (segue como tema leve)', company.id, e); topic = null }
  }
  // Afirmação de tendência de mercado (A.6): só com sinal real COM fonte ligado à vaga; senão o texto sai como orientação do corretor. Ficha sem market_trends = nada muda.
  const trendEvidence = opts.intent?.market_context?.evidence ?? []
  const trendSourced = hasMarketSource(opts.intent) || topic?.mode === 'regulado'   // regulado = só dicas conferidas em fonte oficial (já têm fonte)
  const trendRule = (bullet = '- ') => trendPromptRule(claimCfg.trends, trendEvidence, bullet)
  const strict = !!topic && topic.mode !== 'leve' // regulado/geral: só dicas ou nenhum fato — intenção e oferta da IA ficam fora do prompt
  const execPrompt = `${pre}

Você agora EXECUTA como esta personalidade: ${personaContent}

Siga fielmente o brief do Diretor Criativo:
- Objetivo: ${brief.objective ?? '—'}
- Formato: ${brief.format ?? 'foto'}
- Modelo de imagem: ${brief.template ?? 'livre'} — ${templateDesc[String(brief.template ?? 'livre')] ?? ''}
- Ângulo do hook: ${brief.hook_angle ?? '—'}
- CTA desejado: ${brief.cta ?? '—'}
- Oferta: ${strict ? '—' : brief.offer ?? '—'}
${strict ? '' : intentTxt}${themeSwap ? `\nATENÇÃO: o assunto da vaga mudou. Escreva SOBRE ESTE TEMA (e só ele), ignorando o gancho e a oferta acima: "${themeSwap}". O "idea" tem que ser esse tema.\n` : ''}${topic ? topicBlock(topic) : ''}${brief.template === 'product' && product ? `- Produto real desse post: "${product.title}" — a legenda precisa ser sobre ESTE produto especificamente.` : ''}
${frameworkContent ? `\nUse este framework de copy:\n${frameworkContent}` : ''}
${visualContent ? `\nConceito visual a evocar:\n${visualContent}` : ''}

Boas práticas do formato ${modLabel} (siga-as):\n${moduleKnow}
${visualRefs ? `\nReferências visuais da marca (Layouts & Estilos — inspire-se no estilo quando fizer sentido):\n${visualRefs}\n` : ''}${lessonsBlock(await loadLessons(admin, company.id))}
Escreva o post pronto pra publicar. Regras importantes:
- "caption" é APENAS a legenda que vai no Instagram (texto pro público). NUNCA coloque nela instruções de imagem, descrição de foto nem "Slide 1/2/3".
${claimPromptRule(claimCfg.terms)}${trendRule()}${pubRule}- Se o formato for CARROSSEL, preencha "slides": um array de 3 a 6 slides QUE CONTAM UMA HISTÓRIA JUNTOS, nunca fotos soltas e desconectadas — o mesmo cenário/produto/personagem evoluindo de slide a slide, com progressão clara (ex: preparação → durante → resultado; problema → solução → chamada). Cada slide: {"text": texto curto que aparece no slide, "image": descrição visual EM INGLÊS da imagem daquele slide, continuando visualmente do slide anterior (sem pessoas, sem texto na imagem)}.
${opts.deck ? deckPromptRules(coverStyle, quero.cta, topic ? { mode: topic.mode, tipCount: topic.tips.length } : undefined, claimPromptRule(claimCfg.terms, '• ') + trendRule('• ')) : ''}- Se for vídeo/reel/story, preencha "video_script" (roteiro de como gravar). Caso contrário, deixe vazio.
- Depois de escrever, avalie o PRÓPRIO post: ele é forte/direto o suficiente pra também valer a pena repostar nos Stories tal como está (sem regerar nada)? Se sim, "story_worthy":true e "story_note": 1 frase curta dizendo por quê. Seja seletivo — nem todo post é bom pra Stories (ex: um card com muito texto lido rápido não funciona lá); só marque true quando fizer sentido de verdade.
${CARD_FIELD_INSTRUCTIONS[String(brief.template ?? '')] ?? ''}
Retorne APENAS um JSON array:
[{"idea":"resumo curto do post","caption":"só a legenda do Instagram, texto pro público","hashtags":"#tag1 #tag2 #tag3","cta":"chamada pra ação final","format":"${brief.format ?? 'foto'}","video_script":"","slides":${opts.deck ? DECK_SLIDE_JSON : '[{"text":"","image":""}]'},"story_worthy":true|false,"story_note":""${CARD_FIELD_JSON[String(brief.template ?? '')] ?? ''}}]`

  const execRaw = await callClaude(anthropicKey, execPrompt, opts.deck ? 3000 : 2000, track, pre)
  let post = extractOne(execRaw)
  // Tema repetido (trava em código, 2026-11-02): janela de N semanas da ficha + nunca 2x na semana. Repetiu → 1 refação com a lista
  // proibida → ainda repetiu → tema alternativo da ficha que não repita → senão avisa o dono. Tudo vai pro reasoning. (Folga de tempo da invocação.)
  const hasTime = () => Date.now() - startedAt < 60_000
  const redo = async (note: string): Promise<Record<string, unknown> | null> => {
    try { return extractOne(await callClaude(anthropicKey, execPrompt + note, opts.deck ? 3000 : 2000, track, pre)) } catch (e) { console.error('creative-generate: refação por tema repetido falhou', company.id, e); return null }
  }
  const repeatOf = (p: Record<string, unknown> | null) => (p ? findRepeat(String(p.idea ?? ''), pastThemes, weekThemes, themeCfg) : null)
  const repeats = (p: Record<string, unknown> | null) => repeatOf(p)?.theme ?? null
  const repeatHit = repeatOf(post)
  const repeated = repeatHit?.theme ?? null
  if (post && repeated) {
    const was = String(post.idea ?? '')
    let fixed = false
    if (hasTime()) { const again = await redo(themeRetryNote(repeated)); if (again && !repeats(again)) { post = again; fixed = true } }
    if (!fixed) {
      const alt = pickAlternative(themeCfg.alternatives, [...pastThemes, was], themeCfg, weekThemes)
      if (alt && hasTime()) { const forced = await redo(`\n\nATENÇÃO: o tema anterior repetia uma peça recente. Escreva SOBRE ESTE TEMA (e só ele): "${alt}". O "idea" tem que ser esse tema.\n`); if (forced) { post = forced; fixed = true } }
    }
    brief.reasoning = `${brief.reasoning ?? ''} ${fixed ? `Tema trocado: “${was}” repetia “${repeated}” (${repeatHit?.reason ?? `últimas ${themeCfg.cooldownWeeks} semanas ou esta semana`}); escrevi sobre “${String(post!.idea ?? '')}”.` : `Atenção: o tema parece repetir uma peça recente (“${repeated}”) e não consegui trocar — confira antes de aprovar.`}`.trim()
  }
  if (opts.themeNote) brief.reasoning = `${brief.reasoning ?? ''} ${opts.themeNote}`.trim()
  if (!post) {
    // Fallback: uma tentativa direta e simples, garante que o dono sempre recebe um post.
    const fbRaw = await callClaude(anthropicKey, `${pre}

Escreva 1 post de Instagram pronto pra publicar sobre o negócio (formato ${brief.format ?? 'foto'}). Responda SOMENTE com um JSON array, sem nenhum texto antes ou depois:
[{"idea":"resumo curto","caption":"legenda completa","hashtags":"#a #b #c","cta":"chamada pra ação","format":"${brief.format ?? 'foto'}"}]`, 1500, track, pre)
    post = extractOne(fbRaw)
    if (!post) {
      console.error('creative-generate: parse falhou. exec:', execRaw.slice(0, 300), '| fb:', fbRaw.slice(0, 300))
      throw new Error('A IA não retornou um post válido. Tente de novo.')
    }
  }

  const fmt = String(post.format ?? brief.format ?? 'foto')
  const idea = post.idea ? String(post.idea) : null
  // Trava do QUERO (vale pra toda peça): sem resposta aprovada do imóvel (post solto não tem imóvel),
  // "Comente QUERO" vira o CTA alternativo da ficha. Decisão em código, depois da IA.
  // Antes da trava: recado da IA pro corretor ("⚠️ Sobre a metragem: …") sai da legenda e do CTA (2026-10-25).
  const sp = stripPieceTexts(post.caption ? String(post.caption) : null, post.cta ? String(post.cta) : null)
  const rawCta = sp.cta || (brief.cta ? stripPieceTexts(null, String(brief.cta)).cta : '') || null
  const lock = applyQueroLock(sp.caption || null, rawCta, automation as { active?: boolean; message?: string; keywords?: string[] } | null, fichaCtas)
  let caption = lock.caption
  if (brief.cta) brief.cta = stripPieceTexts(null, String(brief.cta)).cta // os outros leitores de brief.cta (card/deck) também sem recado
  post.cta = rawCta ? lock.cta : null // CTA vazio fica vazio (não inventa CTA onde a IA não pôs); o deck lê post.cta
  // C7 (c): o mesmo CTA no máximo N vezes na semana (ficha); passou → o próximo da lista do objetivo da peça. QUERO aprovado não troca.
  let ctaNote: string | null = null
  if (post.cta && edRules.ctaMaxPerWeek != null) {
    try {
      const ch = chooseCta({ current: String(post.cta), objective: objectiveOfPost(opts.slotFormat ?? null, edRules), weekCtas: await weekCtasOf(admin, company.id, opts.plannedFor || new Date().toISOString().slice(0, 10)), rules: edRules, locked: lock.approved })
      if (ch.changed && ch.cta) { caption = caption ? swapCtaText(caption, String(post.cta), ch.cta) : caption; post.cta = ch.cta; ctaNote = ch.reason }
    } catch (e) { console.error('creative-generate: teto de CTA não conferido (segue)', company.id, e) }
  }
  // C7 (d): experiência pessoal do corretor que ele não informou sai da legenda (ficha: content_rules.experiential_phrases).
  const exp = stripExperiential(caption ?? '', edRules)
  if (exp.removed.length) { caption = exp.text || caption; ctaNote = [ctaNote, `Tirei frase de experiência pessoal não informada pelo corretor: “${exp.removed[0].slice(0, 80)}”.`].filter(Boolean).join(' ') }
  if (ctaNote) brief.reasoning = `${brief.reasoning ?? ''} ${ctaNote}`.trim()
  // Avisos pro dono, nesta ordem: Diretor (brief.reasoning) · QUERO · recado que saiu · legenda vazia.
  brief.reasoning = [brief.reasoning, lock.notice, internalNotesNotice(sp.notes), sp.emptied ? EMPTY_CAPTION_NOTICE : null].filter(Boolean).join(' ') || brief.reasoning

  // Imóvel citado pela vaga (só quando a vaga traz item_id): fonte dos fatos da trava de mercado e das fotos reais da capa/fecho do educativo.
  // Fase 4: imóvel que ficou indisponível entre o planejamento e agora → a peça sai sem imóvel (nunca troca por outro em silêncio).
  if (opts.itemId) {
    const msg = ownerBlockMessage(await getItem(admin, company.id, opts.itemId), { ...(await fetchItemCfg(admin, company.vertical_key ?? null)), minPhotos: 0 })
    if (msg) { console.error('generateForCompany: imóvel indisponível — peça sem imóvel', company.id, opts.itemId); opts = { ...opts, itemId: null, itemPick: null } }
  }
  const linkedItem = opts.itemId ? (await admin.from('marketing_ai_knowledge').select('id, title, meta').eq('id', opts.itemId).eq('company_id', company.id).eq('kind', 'product').maybeSingle()).data as { id: string; title: string | null; meta: { fields?: Record<string, unknown>; photos?: CatalogPhoto[] } | null } | null : null

  // Carrossel de slides: validado e, se o tema pede, conferido ANTES de gravar — legenda e arte saem do mesmo texto conferido.
  let deckSlides: DeckSlide[] = opts.deck && fmt === 'carrossel' ? normalizeDeck(Array.isArray(post.slides) ? post.slides : [], String(post.cta ?? quero.cta)).map(x => lockSlide(x, quero)) : []
  let unitOk: ((i: number, s: DeckSlide) => boolean) | null = null
  if (topic && guardCfg) {
    try {
      const g = await guardDeck({
        topic, tcfg: guardCfg.tcfg, slides: deckSlides, caption: caption ?? '', expectDeck: opts.deck === true && fmt === 'carrossel', ctaText: String(post.cta ?? quero.cta),
        lang: company.language, brand: company.business_name, ask, lockSlide: x => lockSlide(x, quero),
        lockCaption: c => applyQueroLock(c, null, automation as { active?: boolean; message?: string; keywords?: string[] } | null, fichaCtas).caption ?? c,
      })
      deckSlides = g.slides; caption = g.caption || caption; unitOk = g.unitOk
      brief.deck_source = { mode: topic.mode, category: topic.category, tip_ids: topic.mode === 'regulado' ? topic.tips.map(t => t.id) : [] }
      brief.reasoning = [brief.reasoning, topicNote(topic), g.notes.length ? `Atenção: ${g.notes.join('; ')}.` : null].filter(Boolean).join(' ')
    } catch (e) {
      console.error('creative-generate: guarda do carrossel falhou', company.id, e)
      if (strict) brief.reasoning = `${brief.reasoning ?? ''} Atenção: não consegui conferir o texto contra as dicas — confira tudo antes de aprovar.`.trim()
    }
  }

  // C7 (d): o mesmo corte da experiência pessoal vale para o texto dos slides.
  if (deckSlides.length && edRules.experientialPhrases.length) {
    deckSlides = deckSlides.map(sl => { const t = stripExperiential(sl.text ?? '', edRules), h = stripExperiential(sl.title ?? '', edRules); return t.removed.length || h.removed.length ? { ...sl, text: t.text, title: h.text } : sl })
  }

  // Trava de afirmação de mercado (PR B, 2026-11-02): legenda, CTA, hashtags e TODO campo de slide. Fatos permitidos = cadastro do imóvel
  // citado (se a vaga trouxe item_id) + dicas conferidas (modo regulado). Reescreve 1x → corta a frase → "Tirei afirmação sem fonte: …".
  let claims: ClaimCtx | null = null
  const claimRemoved: string[] = []
  try {
    const lang = claimLang, cc = claimCfg
    if (!cc.terms) throw new SkipClaimLock()   // setor sem lista na ficha (regra 6): a trava de mercado não se aplica — "premium" de uma cafeteria não é afirmação de mercado
    const facts = linkedItem ? itemFacts(String(linkedItem.title ?? ''), linkedItem.meta?.fields, cc.fieldMap) : { texts: [] as string[], nums: [] as (string | { text: string })[], places: [] as string[] }
    const tipTexts = topic?.mode === 'regulado' ? topic.tips.map(t => `${t.title} ${t.content}`) : []
    claims = claimCtx(lang, [...facts.texts, ...tipTexts], [...facts.nums, ...tipTexts], cc.terms, { ctx: cc.ctx, places: facts.places })
    const r = await lockDeckClaims({ slides: deckSlides, caption: caption ?? '', hashtags: post.hashtags ? String(post.hashtags) : '', cta: post.cta ? String(post.cta) : '', ctx: claims,
      ask: (p, m) => ask(p, m), brand: company.business_name, neutral: company.business_name, ctaFallback: quero.cta, post: x => lockSlide(x, quero) })
    if (r.removed.length || r.slides.length !== deckSlides.length) {
      deckSlides = r.slides; claimRemoved.push(...r.removed)
      brief.reasoning = [brief.reasoning, claimNotice(r.removed), !r.caption.trim() && (caption ?? '').trim() ? EMPTY_CAPTION_NOTICE : null].filter(Boolean).join(' ')
    }
    caption = r.caption; post.hashtags = r.hashtags || null; if (post.cta) post.cta = r.cta || null
  } catch (e) { if (!(e instanceof SkipClaimLock)) console.error('creative-generate: trava de afirmação de mercado falhou (segue sem ela)', company.id, e) }
  // Etapa 1B: corta só a frase problemática da legenda/CTA e anota "Ajuste de conformidade: …" (a peça continua).
  if (pub?.rules) {
    const pc = cutPublicText(caption ?? '', pub.rules), pt = cutPublicText(String(post.cta ?? ''), pub.rules)
    if (pc.removed.length) caption = pc.text
    if (pt.removed.length) post.cta = pt.text || null
    const note = complianceNotice([...pc.removed, ...pt.removed])
    if (note) brief.reasoning = [brief.reasoning, note].filter(Boolean).join(' ')
  }

  // Afirmação de tendência de mercado sem sinal com fonte (A.6): não corta (cortar esvazia o carrossel) — marca "Precisa de fonte:" no reasoning,
  // o que baixa a nota (claimLock.qualityFlags) e impede o Vault automático. Fica pro dono reescrever como opinião ou descartar.
  try {
    const rawSlides = Array.isArray(post.slides) ? (post.slides as { text?: unknown }[]).map(x => String(x?.text ?? '')) : []
    const texts = [caption ?? '', String(post.cta ?? ''), ...deckSlides.flatMap(d => [d.title, d.text, d.items, d.highlight, d.cta]), ...rawSlides, ...['card_text', 'card_answer', 'card_problem', 'card_reframe', 'card_insight', 'card_items', 'card_headline'].map(k => String(post[k] ?? ''))]
    const trendNote = trendNotice(pieceTrendIssues(texts, claimCfg.trends, trendSourced))
    if (trendNote) brief.reasoning = [brief.reasoning, trendNote].filter(Boolean).join(' ')
  } catch (e) { console.error('creative-generate: checagem de tendência de mercado falhou (segue sem ela)', company.id, e) }

  const { data: inserted, error: insErr } = await admin.from('marketing_ai_test_content').insert({
    company_id: company.id, kind, idea, caption,
    hashtags: post.hashtags ? String(post.hashtags) : null,
    cta: post.cta ? String(post.cta) : null,
    format: fmt, reasoning: brief.reasoning as string ?? null,
    video_script: post.video_script ? String(post.video_script) : null, brief, personality,
    planned_for: opts.plannedFor ?? null,
    story_worthy: !!post.story_worthy, story_note: post.story_note ? String(post.story_note) : null,
  }).select('id').single()
  if (insErr) throw new Error(insErr.message)
  await saveLabels(admin, inserted.id, opts.labels, opts.intent, opts.opportunityId)
  await saveItemPick(admin, inserted.id, opts.itemId ? opts.itemPick : null)
  // Dica usada num carrossel regulado conta como usada (rodízio das menos usadas).
  if (topic?.mode === 'regulado') {
    await Promise.all(topic.tips.map(t => admin.from('marketing_ai_knowledge').update({ meta: { ...t.meta, used_count: (t.meta?.used_count ?? 0) + 1 } }).eq('id', t.id).eq('company_id', company.id)))
      .catch((e: unknown) => console.error('creative-generate: used_count da dica não gravado', e))
  }

  let mainImage: string | null = null
  let slides: { text: string; image_prompt: string; image_url: string | null; layout?: string }[] | null = null
  // Só `idea` (o CONCEITO visual curto) — nunca hook_angle/offer/caption:
  // são copy de verdade, e mandar isso pro prompt de imagem é exatamente o
  // que ensina a IA a tentar "escrever" a frase na foto (ver NO_TEXT_RULE).
  const evoke = () => (idea ?? '').slice(0, 400) || 'foto do negócio'
  const conceptHint = PHOTO_HINT[visualSystemTitle]
  // Foto real primeiro (setor com real_photo_first + catálogo com fotos).
  const realPool = opts.skipImage ? [] : await fetchRealPhotoPool(admin, company)
  let realIdx = 0
  const nextReal = () => (realPool.length ? realPool[realIdx++ % realPool.length] : null)
  // Teto único do mês estourado: foto real SEM tratamento (grátis), nunca trava o post.
  const retouchOk = realPool.length ? (await fitsCap(admin, company.id, HF_EDIT_COST_USD)).ok : false
  const pic = async (ev: string, hint?: string): Promise<string | null> => {
    const real = nextReal()
    if (real) return (retouchOk ? await retouchRealPhoto(admin, company.id, real) : null) ?? real
    return generateImage(company.id, company.business_type, ev, hint, brandStyle, company.business_description ?? undefined)
  }
  // Slide de carrossel: foto real sem tratamento (1 chamada paga por slide
  // seria caro demais); sem foto real, o fluxo antigo.
  const slidePic = async (ev: string, hint?: string): Promise<string | null> =>
    nextReal() ?? generateImage(company.id, company.business_type, ev, hint, brandStyle, company.business_description ?? undefined)

  if (!opts.skipImage) {
    if (fmt === 'carrossel' && opts.deck) {
      // Sistema de slides: a IA pede {layout,title,text,items,highlight,cta}; o código valida (1º capa, último
      // fecho), o render-format mede o texto de verdade e acusa `overflow`. Estourou (ou tem número que não veio
      // dos dados — regra 5)? 1 pedido de versão mais curta POR SLIDE, depois re-renderiza; se ainda
      // ainda estoura: o desenho descarta as linhas que passariam do rodapé e o reasoning avisa o dono ("slide apertado"). O dono aprova tudo antes de ir ao ar.
      const dataText = [preamble(config, company, playbookBlock), seedBlock, insights.map(i => `${i.title} ${i.description}`).join(' ')].join(' ')  // sem `idea`: é texto da própria IA, não dado
      // regulado: só os números das dicas; geral: nenhum; leve: os dados cadastrados (como sempre foi).
      // Regulado: numbersOf (mesma chave do inventedNumbers, ex.: "3") sobre o texto das dicas. tipNumbers usa outra chave
      // ("3|%") e fazia todo número da dica parecer inventado (Tespon ITBI, 2026-11-03: "slide 3 tem número… (3)" com o 3% da dica).
      // O conteúdo regulado continua conferido pelo validateRegulated do deckGuard (chave dele).
      const allowed = topic?.mode === 'regulado' ? numbersOf(topic.tips.map(t => `${t.title} ${t.content}`).join(' ')) : topic?.mode === 'geral' ? new Set<string>() : numbersOf(dataText)
      const strictWhy = topic?.mode === 'regulado' ? ['use só o que as dicas conferidas já dizem neste slide, sem acrescentar fato'] : topic?.mode === 'geral' ? ['sem número, prazo, taxa nem nome de lei'] : undefined
      const handle = String(company.instagram_username ?? '').replace(/^@/, '').trim()
      // Foto real do catálogo SÓ quando a vaga cita um imóvel (item_id) e a ficha liga isso (carousel_cover.educativo.photo_when_item).
      // Sem imóvel: design da marca (decisão do dono, 2026-11-02). Nunca staged_photos (mobiliada por IA), nunca foto de outro imóvel.
      const itemPhotos = claimCfg.photoWhenItem && linkedItem ? (linkedItem.meta?.photos ?? []) : []
      const coverRooms = itemPhotos.length ? await fetchTourCfg(admin, company.vertical_key ?? null).then(t => ({ priority: t.room_priority, avoid: t.avoid_rooms })).catch(() => null) : null
      const coverPhoto = pickCoverPhoto(itemPhotos, coverRooms)
      const closerPhoto = coverPhoto ? pickMiddlePhotos(itemPhotos, coverPhoto, 1)[0] ?? coverPhoto : null
      const renderSlide = (sl: DeckSlide, i: number) => renderGraphicCardFull(opts, company.id, 'slide', {
        layout: sl.layout, title: sl.title, text: sl.text, items: sl.items, highlight: sl.highlight, cta: sl.cta, cover_style: coverStyle,
        handle, name: company.business_name, page: String(i + 1), total: String(deckSlides.length),
      }, cardBrand, undefined, sl.layout === 'capa' ? coverPhoto?.url : sl.layout === 'fecho' ? closerPhoto?.url : null)
      const warnings: string[] = []
      const done = await mapLimit(deckSlides, 2, async (sl, i) => {   // no máximo 2 slides ao mesmo tempo (limite de chamadas, C1 16/11)
        let cur = sl, r = await renderSlide(cur, i)
        const bad = inventedNumbers(cur, allowed)
        if (r?.overflow || bad.length) {
          try {
            const raw = parseObj(await callClaude(anthropicKey, rewritePrompt(company.business_name, cur, { tooLong: !!r?.overflow, numbers: bad, extra: strictWhy }), 600, track))
            const next = normalizeSlide(raw, cur.layout === 'capa' || cur.layout === 'fecho' ? cur.layout : null, cur.cta)
            next.layout = cur.layout
            Object.assign(next, lockSlide(next, quero))
            if (claims) { const cs = cutSlide(next, claims, String(post.cta || quero.cta)); Object.assign(next, cs.slide); if (cs.removed.length) warnings.push(`slide ${i + 1}: ${claimNotice(cs.removed)?.replace(/\.$/, '')}`) }
            if (Object.keys(raw).length && (next.title || next.text || next.items) && (!unitOk || unitOk(i, next))) { cur = next; r = (await renderSlide(cur, i)) ?? r }
          } catch (e) { console.error('creative-generate: slide mais curto falhou', company.id, i + 1, e) }
        }
        if (r?.overflow) {
          console.error('creative-generate: slide ainda estoura depois do retry', company.id, i + 1, cur.layout)
          warnings.push(`O slide ${i + 1} ficou apertado — confira antes de aprovar`)
        }
        const still = inventedNumbers(cur, allowed)
        if (still.length) warnings.push(`slide ${i + 1} tem número que não veio dos dados cadastrados (${still.join(', ')}) — confira antes de aprovar`)
        return { cur, url: r?.url ?? null }
      })
      // `slides` e `media` ficam iguais: slide que não virou imagem sai dos dois (e o dono é avisado).
      const drawn = done.filter(d => d.url)
      if (drawn.length < done.length) warnings.push(drawn.length < 2 ? `só ${drawn.length} de ${done.length} slides foi desenhado, então a peça não vira carrossel` : `${done.length - drawn.length} de ${done.length} slides não foram desenhados e saíram do carrossel`)
      slides = drawn.map(d => ({ text: slideSummary(d.cur), image_prompt: '', image_url: d.url, layout: d.cur.layout }))
      mainImage = slides.find(x => x.image_url)?.image_url ?? null
      if (!deckSlides.length) {
        await admin.from('marketing_ai_test_content').update({ reasoning: `${brief.reasoning ?? ''} Atenção: a IA não devolveu nenhum slide aproveitável, então este carrossel ficou sem arte. Gere de novo ou descarte.`.trim() }).eq('id', inserted.id)
      } else if (warnings.length) {
        warnings.sort()
        await admin.from('marketing_ai_test_content').update({ reasoning: `${brief.reasoning ?? ''} Atenção: ${warnings.join('; ')}.`.trim() }).eq('id', inserted.id)
      }
    } else if (fmt === 'carrossel') {
      const rawSlides = Array.isArray(post.slides) ? (post.slides as { text?: string; image?: string }[]).slice(0, 6) : []
      if (rawSlides.length > 0) {
        // Imagens: carrossel gera 1 imagem por slide (paralelo, até 6), cada
        // uma do conteúdo ESPECÍFICO daquele slide — a coerência entre elas
        // vem da história pedida no execPrompt, não de repetir a mesma cena.
        // Só `s.image` (a descrição visual do slide, escrita pro Copywriter
        // EM INGLÊS especificamente pra isso) ou `idea` — NUNCA `s.text` (é
        // o texto que aparece NO slide, copy de verdade, ver NO_TEXT_RULE).
        const urls = await Promise.all(rawSlides.map(s => slidePic(String(s.image ?? idea ?? ''), conceptHint)))
        slides = rawSlides.map((s, i) => ({ text: String(s.text ?? ''), image_prompt: String(s.image ?? ''), image_url: urls[i] }))
        mainImage = slides.find(s => s.image_url)?.image_url ?? null
      }
    } else if (fmt === 'foto') {
      // O template já foi decidido pelo Diretor ANTES da legenda existir — a
      // imagem/card agora só precisa encaixar nele, nunca o contrário.
      const template = String(brief.template ?? 'livre')
      if (template === 'tweet') {
        // Tweet Print de verdade — card gráfico via render-format, texto nítido, ZERO geração de imagem.
        // "card_text" é escrito CURTO de propósito pelo Copywriter (ver
        // CARD_FIELD_INSTRUCTIONS) — nunca mais corta a legenda/ideia no
        // meio da frase pra caber (era o bug real da imagem quebrada).
        const text = capWords(String(post.card_text ?? caption ?? idea ?? ''), 180)
        mainImage = await renderGraphicCard(opts, company.id, 'tweet', { text, name: company.business_name, handle: slugHandle(company.business_name) }, cardBrand)
        if (!mainImage) mainImage = await pic(evoke(), undefined)
      } else if (template === 'product' && product?.image_url) {
        // Produto real já cadastrado — zero geração de imagem, reusa a foto de verdade.
        const ctaText = capWords(String(post.card_cta ?? ''), 28)
        mainImage = await renderGraphicCard(opts, company.id, 'product', {
          productImage: product.image_url, name: product.title, price: '', cta: ctaText,
        }, cardBrand)
        if (!mainImage) mainImage = await pic(evoke(), undefined)
      } else if (template === 'problem') {
        mainImage = await renderGraphicCard(opts, company.id, 'problem', {
          problem: capWords(String(post.card_problem ?? ''), 140),
          reframe: capWords(String(post.card_reframe ?? ''), 100),
          insight: capWords(String(post.card_insight ?? ''), 100),
        }, cardBrand)
        if (!mainImage) mainImage = await pic(evoke(), conceptHint)
      } else if (template === 'faq') {
        mainImage = await renderGraphicCard(opts, company.id, 'faq', {
          question: capWords(String(post.card_question ?? ''), 90),
          answer: capWords(String(post.card_answer ?? ''), 140),
        }, cardBrand)
        if (!mainImage) mainImage = await pic(evoke(), conceptHint)
      } else if (template === 'trend') {
        const items = String(post.card_items ?? '').split('|').map(s => s.trim()).filter(Boolean).slice(0, 5).join('\n')
        mainImage = await renderGraphicCard(opts, company.id, 'trend', {
          title: capWords(String(post.card_title ?? ''), 60), items,
        }, cardBrand)
        if (!mainImage) mainImage = await pic(evoke(), conceptHint)
      } else if (template === 'market_watch' && realStat) {
        // Número SEMPRE o real (fetchRealStat) — a IA só escreve headline/insight ao redor dele.
        mainImage = await renderGraphicCard(opts, company.id, 'market_watch', {
          headline: capWords(String(post.card_headline ?? ''), 60),
          insight: capWords(String(post.card_insight ?? ''), 100),
          value: realStat.value, source: realStat.label,
        }, cardBrand)
        if (!mainImage) mainImage = await pic(evoke(), conceptHint)
      } else if (template === 'review' && realReview) {
        // Nenhum campo aqui vem da IA — avaliação real (fetchRealReview) direto pro card.
        mainImage = await renderGraphicCard(opts, company.id, 'review', {
          text: realReview.text, author: realReview.author, stars: realReview.stars, source: realReview.source,
        }, cardBrand)
        if (!mainImage) mainImage = await pic(evoke(), conceptHint)
      } else {
        // "livre" — foto realista e específica, escolhida com intenção (não é fallback). Legenda conta a história.
        mainImage = await pic(evoke(), conceptHint)
      }
    } else {
      // reel/story (só existe em Campanhas) — ainda 1 imagem estática (não
      // geramos vídeo de verdade), mesmo caminho do "livre".
      mainImage = await pic(evoke(), conceptHint)
    }
  }
  // Rede de segurança final: nunca deixa o post sem imagem NENHUMA. O
  // template "livre" só tenta a foto de IA (generateImage) — sem fallback
  // próprio — e se essa chamada falhar (rede, moderação, timeout), o post
  // ficava salvo com image_url null pra sempre (bug real visto pelo dono).
  // Cai pro card de texto (mesmo motor do "photo", fundo sólido da marca
  // em vez de foto) sempre que TODAS as tentativas de imagem falharam.
  // A.6: vale também pro CARROSSEL sem nenhum slide desenhado (Teste Zero 3840d8d7: ficou sem imagem e foi pro Vault com nota 82):
  // vira 1 card (faq se o Diretor escolheu faq e a peça trouxe pergunta/resposta; senão "photo") — texto só via render-format (regra 4).
  let finalFmt = fmt
  if (!mainImage && (fmt !== 'carrossel' || !opts.skipImage)) {
    const plan = fallbackCardPlan({ directorTemplate: typeof brief.director_template === 'string' ? brief.director_template : null, post, idea, caption, brand: company.business_name, cap: capWords })
    mainImage = await renderGraphicCard(opts, company.id, plan.template, plan.fields, cardBrand)
    if (!mainImage && plan.template !== 'photo') mainImage = await renderGraphicCard(opts, company.id, 'photo', fallbackCardPlan({ post, idea, caption, brand: company.business_name, cap: capWords }).fields, cardBrand)
    if (mainImage && fmt === 'carrossel') {
      finalFmt = 'foto'; slides = null
      // reasoning atual do banco (o desenho dos slides pode ter acrescentado avisos que `brief.reasoning` local não tem)
      const cur = ((await admin.from('marketing_ai_test_content').select('reasoning').eq('id', inserted.id).maybeSingle()).data as { reasoning?: string | null } | null)?.reasoning ?? brief.reasoning ?? ''
      await admin.from('marketing_ai_test_content').update({ format: 'foto', reasoning: `${cur} Atenção: os slides não saíram. Troquei o carrossel por um card único com o tema (modelo "${plan.template}") — confira antes de aprovar.`.trim(), brief }).eq('id', inserted.id)
    }
  }
  // Trava final (A.6): foto/carrossel SEM imagem utilizável NUNCA entra na fila. Apaga a peça quebrada (o dono não vê rascunho sem imagem),
  // registra a falha com o motivo em agent_performance e faz a chamada falhar com mensagem clara (o calendário/lote registra o erro).
  // Exceção: skipImage (o dono/ficha desligou imagem de propósito) — peça só de texto, como sempre foi.
  if (!opts.skipImage && needsImage(finalFmt) && !hasUsableImage({ image_url: mainImage, slides })) {
    const reason = 'não consegui montar nenhuma imagem para a peça (foto de IA e card de texto falharam)'
    await admin.from('marketing_ai_test_content').delete().eq('id', inserted.id).eq('company_id', company.id)
    try { await admin.from('agent_performance').insert({ company_id: company.id, agent_role: 'conteudo', task_key: 'content_no_image', task_description: `Peça descartada sem imagem: ${String(idea ?? '').slice(0, 120)}`, latency_ms: Math.round(Date.now() - startedAt), success: false, error_message: reason }) } catch { /* só registro */ }
    console.error('creative-generate: peça sem imagem descartada (não entra na fila)', company.id, inserted.id)
    throw new Error('Não consegui montar a imagem desta peça, então ela não foi para a fila de aprovação. Tente gerar de novo.')
  }
  // Educativo (slides do sistema): `media` com as MESMAS URLs de `slides`, na mesma ordem — a aprovação (agent-actions) publica media[] como carrossel (2–10); sem ele saía só a capa.
  const deckMedia = opts.deck && fmt === 'carrossel' && slides ? slides.filter(x => x.image_url).slice(0, 10).map(x => ({ url: x.image_url as string, type: 'photo' })) : []
  await admin.from('marketing_ai_test_content').update({ image_url: mainImage, slides, ...(deckMedia.length > 1 ? { media: deckMedia } : {}) }).eq('id', inserted.id)

  // Se veio de uma ideia do Creative Agent, marca ela como usada.
  if (opts.ideaId) await admin.from('marketing_ai_ideas').update({ status: 'used' }).eq('id', opts.ideaId).eq('company_id', company.id)

  // Avalia AUTOMATICAMENTE (mesmo passo do botão "Avaliar") — sem isso o
  // post fica sem quality_score e a Área de Testes não sabe mostrar "Enviar
  // pro Vault" nem "Corrigir", trava em "Avaliar" pra sempre. Cobre tanto o
  // clique interativo quanto o lote automático diário (nenhum dos dois
  // chamava isso antes). Nunca derruba a geração se a avaliação falhar.
  let autoVault = false
  try { autoVault = await scoreTestContent(company.id, inserted.id) } catch (e) { console.error('creative-generate: score falhou', e) }
  // "Tudo automático": nota baixa → refaz o TEXTO 1 vez sozinho (content-test regenerate, modo auto; ele mesmo
  // recusa vídeo/imóvel/tema regulado/peça já refeita e só manda pro Vault se passar). Sem custo de imagem.
  if (!autoVault && Date.now() - startedAt < AUTO_REDO_MAX_ELAPSED_MS) { try { autoVault = await autoRedoOnce(company.id, inserted.id) } catch (e) { console.error('creative-generate: refação automática falhou', e) } }

  return { id: inserted.id, image_generated: !!mainImage, slides: slides?.length ?? 0, personality, brief, auto_vault: autoVault }
}

function parseArr(raw: string): unknown[] {
  try { const v = JSON.parse(raw); if (Array.isArray(v)) return v } catch { /* */ }
  const m = raw.match(/\[[\s\S]*\]/)
  if (m) { try { const v = JSON.parse(m[0]); if (Array.isArray(v)) return v } catch { /* */ } }
  return []
}

// As 7 datas da PRÓXIMA semana (segunda a domingo) — o cron só roda domingo
// à noite, então "amanhã" já é sempre a segunda-feira seguinte.
function nextWeekDates(): { iso: string; weekday: string }[] {
  const WD = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  const now = new Date()
  const startOffset = now.getDay() === 0 ? 1 : (8 - now.getDay())
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + startOffset + i)
    return { iso: d.toISOString().slice(0, 10), weekday: WD[d.getDay()] }
  })
}

// Mix da semana escolhido pela estratégia (Hermes) já completado (vídeo mínimo, rótulos): usado pelo cron de
// domingo (planWeekForCompany) e pelo "resto da semana" (planRestOfWeek) — um lugar só.
async function resolveContentPlan(admin: SupaClient, company: Company, stratRow: { content_plan?: unknown; funnel_plan?: unknown } | null): Promise<{ contentPlan: ContentPlan | null; funnelPlan: unknown; ssPillars: Awaited<ReturnType<typeof fetchSSPillars>> }> {
  // O calendário segue as
  // quantidades e os formatos; o que não dá pra gerar sozinho (vídeo, pacote
  // do item, DM) volta como lista "pra fazer" pro dono.
  const storedPlan = (stratRow?.content_plan ?? null) as ContentPlan | null
  // Mínimo de vídeos da ficha vale também pra estratégia antiga (criada antes
  // da regra) — sem precisar refazer a estratégia.
  // Estratégia antiga (sem familia/pilar_ss/tema): o labelMix completa pelo catálogo e pelo
  // fallback determinístico (funil do mesmo formato → rodízio entre os pilares da ficha).
  const funnelPlan = stratRow?.funnel_plan ?? null
  const ssPillars = await fetchSSPillars(admin, company.vertical_key)
  const contentPlan = storedPlan && Array.isArray(storedPlan.weekly_mix) && storedPlan.weekly_mix.length
    ? await (async () => {
      const cat = await fetchFormatCatalog(admin, company.vertical_key ?? 'generico', company.id)
      const mixed = ensureMinVideos(storedPlan.weekly_mix, cat, (await fetchContentRules(admin, company.vertical_key ?? 'generico')).minVideosPerWeek)
      return { ...storedPlan, weekly_mix: labelMix(mixed, new Map(cat.map(f => [f.key, f])), ssPillars.map(p => p.key), { funnel: funnelPlan }) }
    })()
    : storedPlan
  return { contentPlan, funnelPlan, ssPillars }
}

// Calendário assim que a estratégia nova fica pronta (2026-10-26, "Tudo automático"): o strategy-generate chama
// isto (cron_secret) quando grava a estratégia ativa. Planeja SÓ os dias que faltam da semana atual (amanhã até
// domingo) pelo mesmo planWeekFromStrategy (alreadyFilled evita duplicar peça que já existe). Faltando menos de 2
// dias, não faz nada (o cron de domingo cobre a semana seguinte). Mesmas travas do cron de domingo: acesso pago,
// interruptor auto_weekly_calendar=false desliga, e só planeja quem ligou ou pagou. Teto de vídeo: o plan_slot do
// item_video já confere (item-videos, teto de US$ 40).
// Stories não contam como post do dia (dono, 2026-11-13): os formatos de stories vêm da ficha (surface 'stories').
async function storiesFormats(admin: SupaClient, company: Company): Promise<string[]> {
  try { return (await fetchFormatCatalog(admin, company.vertical_key ?? 'generico', company.id)).filter(f => f.surface === 'stories').map(f => f.key) } catch { return [] }
}

async function planRestOfWeek(admin: SupaClient, companyId: string): Promise<{ planned: number; skipped?: string }> {
  const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('id', companyId).maybeSingle()
  const company = companyRow as Company | null
  if (!company) return { planned: 0, skipped: 'empresa não encontrada' }
  if (!(await hasPaidAccess(admin, company.id))) return { planned: 0, skipped: 'sem plano' }
  const { data: cfg } = await admin.from('marketing_ai_config').select('auto_weekly_calendar').eq('company_id', company.id).maybeSingle()
  const flag = (cfg as { auto_weekly_calendar?: boolean | null } | null)?.auto_weekly_calendar
  if (flag === false) return { planned: 0, skipped: 'calendário automático desligado' }
  if (flag !== true) {
    const { data: paid } = await admin.from('companies').select('id').eq('id', company.id).or('stripe_subscription_id.not.is.null,manual_access.eq.true').maybeSingle()
    if (!paid) return { planned: 0, skipped: 'sem assinatura/liberação (o dono liga o calendário automático)' }
  }
  const { week, remaining } = currentWeekBRT()
  if (remaining.length < 2) return { planned: 0, skipped: 'faltam menos de 2 dias (o cron de domingo cobre)' }
  const { data: stratRow } = await admin.from('marketing_ai_strategies').select('content_plan, funnel_plan').eq('company_id', company.id).eq('kind', 'main').eq('status', 'active').order('updated_at', { ascending: false }).limit(1).maybeSingle()
  const { contentPlan, funnelPlan, ssPillars } = await resolveContentPlan(admin, company, stratRow as { content_plan?: unknown; funnel_plan?: unknown } | null)
  // Espalha o mix pelos 7 dias da semana de segunda a domingo (mesma conta da tela) e fica só com os que faltam.
  const slots = weekSlots(contentPlan, week, { excludeFormats: await storiesFormats(admin, company) }).filter(sl => remaining.includes(sl.date))
  if (!slots.length) return { planned: 0, skipped: 'estratégia sem mix semanal' }
  const r = await planWeekFromStrategy(admin, company, slots, contentPlan!, funnelPlan, ssPillars)
  return { planned: r.planned }
}

// Calendário da Semana: PLANEJA a semana inteira (1 ou 2 posts orgânicos por
// dia, sempre — nunca dia vazio, nunca mais que 2) e, pra CADA peça
// planejada, dispara o MESMO fluxo de sempre (generateForCompany → Diretor +
// Copywriter + imagem + controle de qualidade → Vault automático se a nota
// for boa). Não é um motor de conteúdo separado — é só o Calendário
// decidindo QUANDO usar o motor que já existe, um fluxo só conectado.
// REGRA (pedido do dono, 2026-09): só POST orgânico aparece no calendário —
// nada de gerar uma peça separada pra Stories. Em vez disso, o próprio
// Copywriter marca em cada post (story_worthy/story_note, ver
// generateForCompany) se aquele post específico também vale a pena repostar
// nos Stories tal como está — uma anotação, não uma peça duplicada.
// Mix da estratégia (2026-10-09): quando a estratégia ativa escolheu o mix
// semanal de formatos (content_plan.weekly_mix), cada peça recebe um seed com
// o formato/objetivo da vez; sem estratégia, vale o comportamento abaixo.
// A aba Ideias também fica de fora dessa decisão por enquanto — sem
// seed/ideaId, cada peça chama generateForCompany "solta", e o Diretor
// decide o formato sozinho pela rotação automática de sempre (round-robin
// entre os templates reais disponíveis — já filtrados por dado real, ver
// TEMPLATE_DESC: um formato "vermelho" nunca entra em templateKeys, então
// nunca é escolhido aqui) — é assim que a semana varia entre os formatos
// possíveis, não entre ideias de um backlog. Se um dia voltarmos a usar a
// aba Ideias aqui, reviver o idea_id/seed que já existiam antes (ver
// histórico do arquivo).
// Ocupação por pilar/dia que o catalog-package já reservou pra essa semana
// (ex: pacote de conteúdo de um imóvel novo) — lido aqui só como AVISO pro
// planejador orgânico (ele não tem como escrever um pilar específico nas
// próprias peças, então não dá pra travar automaticamente; o prompt recebe
// o aviso e evita empilhar tema em cima do que já está cheio). Mesma lógica
// de agendamento que catalog-package usa pra ESCREVER (duplicada de
// propósito — convenção do projeto, sem lib compartilhada entre functions).
async function fetchWeekPillarOccupancy(admin: SupaClient, companyId: string, dates: string[], pillars: Record<string, number>): Promise<string> {
  if (!Object.keys(pillars).length) return ''
  const { data } = await admin.from('marketing_ai_test_content').select('planned_for, pillar').eq('company_id', companyId).in('planned_for', dates).not('pillar', 'is', null)
  const perPillar: Record<string, number> = {}
  for (const row of (data ?? []) as { pillar: string | null }[]) { if (row.pillar) perPillar[row.pillar] = (perPillar[row.pillar] ?? 0) + 1 }
  const busy = Object.entries(perPillar).filter(([, n]) => n > 0)
  if (!busy.length) return ''
  return `\nJá existe conteúdo de pacote (ex: imóvel específico) agendado essa semana nestes pilares: ${busy.map(([p, n]) => `${p} (${n})`).join(', ')} — evite empilhar mais conteúdo no mesmo tema, dê espaço pros outros pilares.`
}

async function planWeekForCompany(admin: SupaClient, anthropicKey: string, company: Company, auth: { bearer: string; isCron: boolean; cronSecret?: string }): Promise<{ planned: number; days: { date: string; posts: number; note: string }[]; todo: { format: string; name: string; per_week: number; purpose: string }[] }> {
  const dates = nextWeekDates()
  // Memória do conteúdo: antes de criar a semana, atualiza as lições se
  // chegou sinal novo (peça excluída/editada, nota baixa). Sem sinal, sem IA.
  try { await relearn(admin, anthropicKey, company.id, { onlyIfStale: true }) } catch (e) { console.error('relearn (semana) falhou', e) }
  const [{ data: insRows }, { data: pendingRows }, playbookBlock, pillarOccupancyNote, { data: stratRow }] = await Promise.all([
    admin.from('marketing_ai_insights').select('pillar, title, description').eq('company_id', company.id).eq('status', 'open').order('created_at', { ascending: false }).limit(8),
    admin.from('marketing_ai_test_content').select('id').eq('company_id', company.id).eq('status', 'draft').is('quality_score', null),
    fetchPlaybookBlock(admin, company.vertical_key ?? 'generico', company.playbook_answers),
    fetchWeekPillarOccupancy(admin, company.id, dates.map(d => d.iso), await fetchPillarWeights(admin, company.vertical_key ?? 'generico')),
    admin.from('marketing_ai_strategies').select('content_plan, funnel_plan').eq('company_id', company.id).eq('kind', 'main').eq('status', 'active').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  const { contentPlan, funnelPlan, ssPillars } = await resolveContentPlan(admin, company, stratRow)
  const mix = weeklyMixPlan(contentPlan)
  // Estratégia com mix semanal → o calendário é o plano dela, dia a dia
  // (weekSlots), sem a IA decidir cadência. Sem estratégia, vale o
  // planejamento antigo abaixo.
  const slots = weekSlots(contentPlan, dates.map(d => d.iso), { excludeFormats: await storiesFormats(admin, company) })
  if (slots.length) return await planWeekFromStrategy(admin, company, slots, contentPlan!, funnelPlan, ssPillars)
  const insights = (insRows ?? []) as { pillar: string; title: string; description: string }[]
  const pendingCount = (pendingRows ?? []).length

  const prompt = `Você é o planejador de conteúdo semanal de "${company.business_name}" (${company.business_type ?? 'negócio'} em ${company.city ?? 'Brasil'}).
${company.business_description ? `O que o negócio faz: ${company.business_description}.` : ''}${playbookBlock}${pillarOccupancyNote}

Monte a CADÊNCIA da PRÓXIMA semana inteira: EXATAMENTE 1 post orgânico por dia, nos 7 dias (regra do dono, 2026-11-13).${mix.auto.length ? ` A estratégia ativa pede ${mix.autoTotal} peça(s) geradas nesta semana — faça a soma dos 7 dias chegar o mais perto possível disso.` : ''} Não escolha o tema/ideia aqui — só a cadência (isso é decidido depois, peça por peça, pelo Diretor Criativo). Considere que ${pendingCount} peça(s) recente(s) ainda nem foram avaliadas — se já tem bastante coisa parada, prefira 1 post nos dias mais fracos em vez de 2.
${insights.length ? `\nInsights abertos (ajudam a priorizar QUAIS dias merecem 2 posts):\n${insights.map(i => `- [${i.pillar}] ${i.title}: ${i.description}`).join('\n')}` : ''}

Dias (use EXATAMENTE estas datas, uma linha por dia, na mesma ordem):
${dates.map(d => `- ${d.iso} (${d.weekday})`).join('\n')}

Retorne APENAS um JSON array, um item por dia, nesta ordem (sempre os 7 dias):
[{"date":"YYYY-MM-DD","posts":1|2,"note":"por que essa cadência pra esse dia, 1 frase"}]`

  const raw = await callClaude(anthropicKey, prompt, 900)
  const parsedPlan = (parseArr(raw) as { date?: string; posts?: number; note?: string }[]).slice(0, 7)

  let planned = 0, slot = 0
  const days: { date: string; posts: number; note: string }[] = []
  for (const p of parsedPlan) {
    const postsCount = 1   // exatamente 1 por dia (dono, 2026-11-13), mesmo que a IA responda 2
    const date = p.date && /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : dates[0].iso
    let ok = 0
    for (let i = 0; i < postsCount; i++) {
      // Com mix da estratégia: cada peça leva o formato/objetivo da vez (fila
      // intercalada). Sem estratégia: sem seed de propósito — ver comentário acima.
      const pick = mix.auto.length ? mix.auto[slot++ % mix.auto.length] : null
      const seed = pick ? { title: pick.name, titleIsFormat: true, angle: `Pilar ${pick.pillar}: ${pick.purpose || 'serve a estratégia ativa'}`, format: 'foto' } : null  // (caminho antigo, sem mix da estratégia: sem intenção)
      try {
        await generateForCompany(admin, anthropicKey, company, 'organico', { ...auth, plannedFor: date, seed })
        planned++; ok++
      } catch (e) { console.error('planWeekForCompany: falhou pra', company.id, date, e) }
    }
    days.push({ date, posts: ok, note: String(p.note ?? '') })
  }
  return { planned, days, todo: mix.todo }
}

// Calendário vindo da estratégia (2026-10-14). Cada vaga do plano vira peça
// pelo MESMO motor de sempre:
// - post → generateForCompany (Diretor + Copywriter + imagem + nota);
// - item_package com receita na ficha → catalog-package do item do catálogo
//   menos usado nas últimas 3 semanas (só item com ≥5 fotos reais), no dia
//   da vaga;
// - vídeo (item_video, decisão do dono 2026-10-14: mínimo de 3/semana) →
//   1 foto real do item menos usado vira vídeo de 5 s na Higgsfield
//   (item-videos, caminho do cron; confere o teto de US$ 40). A peça nasce na
//   hora com legenda e a foto de capa; o vídeo entra nela quando fica pronto
//   (action video_tick, a cada 5 min).
// - o que não tem item/receita → volta como "pra fazer".
// Nada é publicado: tudo cai como rascunho → nota → Vault, e o dono aprova.
//
// Teto de 150s (docs/PITFALLS.md): aqui só DESPACHA — cada vaga é uma
// chamada nova (`plan_slot`) com relógio próprio, que responde na hora e
// trabalha em EdgeRuntime.waitUntil. Esperamos só o aceite (2xx).
// Sem duplicar (QA 2026-10-14): vaga que já tem peça no mesmo dia (mesma
// receita, ou post solto pra vaga de post) é pulada — clicar 2x ou o cron
// depois do botão não gera de novo nem gasta IA de novo.
const VIDEO_RECIPE = 'video_imovel'
const DECK_FORMAT = 'carrossel_slides' // genérico (formatCatalog.ts)
// familia/pilar_ss/tema = rótulo único da peça (tema = pilar de conteúdo da ficha, gravado em `pillar`);
// intent = a intenção da estratégia pra esta vaga (buildSlotIntent). Todos opcionais (vaga antiga/avulsa).
interface SlotJob { date: string; producer: 'post' | 'item_package' | 'item_video'; name: string; pillar: string; purpose: string; recipe?: string; item_id?: string; format?: string; familia?: string; pilar_ss?: string; tema?: string; intent?: SlotIntent | null; opportunity_id?: string; item_pick?: ItemPick | null; tour?: TourPlan; theme_idea?: string; theme_note?: string; market_context?: MarketContext; faq_id?: string; week_reserved?: string[] }

async function planWeekFromStrategy(admin: SupaClient, company: Company, slots: ReturnType<typeof weekSlots>, plan: ContentPlan, funnelPlan: unknown = null, ssPillars: { key: string; name: string; why?: string }[] = []): Promise<{ planned: number; days: { date: string; posts: number; note: string }[]; todo: { format: string; name: string; per_week: number; purpose: string }[] }> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const cronSecret = Deno.env.get('CRON_SECRET') ?? ''
  const since = new Date(Date.now() - 21 * 86400000).toISOString()
  const dates = [...new Set(slots.map(s => s.date))]
  const themeCfg = await fetchThemeCfg(admin, company.vertical_key ?? null)
  const weekOf = dates[0] ?? new Date().toISOString().slice(0, 10)
  const cooldownSince = new Date(Date.parse(`${weekStartOf(weekOf)}T00:00:00Z`) - themeCfg.cooldownWeeks * 7 * 86400000).toISOString()
  // Fase 4: mínimo de fotos e status de disponibilidade vêm da ficha (itemService); vendido/alugado/removido não entram na rotação.
  const itemCfg = await fetchItemCfg(admin, company.vertical_key ?? null)
  const [formats, aliases, pickable, { data: usedRows }, { data: existingRows }, { data: pkgRows }, { data: themeRows }] = await Promise.all([
    fetchFormatCatalog(admin, company.vertical_key ?? 'generico', company.id),
    fetchFormatAliases(admin, company.vertical_key ?? 'generico'),
    listPickableItems(admin, company.id, itemCfg),
    admin.from('marketing_ai_test_content').select('item_id').eq('company_id', company.id).not('item_id', 'is', null).gte('created_at', since),
    admin.from('marketing_ai_test_content').select('planned_for, item_id, recipe').eq('company_id', company.id).in('planned_for', dates).not('status', 'in', '(archived,rejected)'),
    // Trava de repetição (2026-11-02): oferta = mesmo imóvel + mesma receita; educativo = tema parecido. Janela de N semanas da ficha.
    admin.from('marketing_ai_test_content').select('item_id, recipe, planned_for, created_at').eq('company_id', company.id).not('item_id', 'is', null).not('recipe', 'is', null).gte('created_at', cooldownSince),
    admin.from('marketing_ai_test_content').select('idea, planned_for, created_at').eq('company_id', company.id).is('item_id', null).not('idea', 'is', null).not('status', 'in', '(archived,rejected)')
      .or(`created_at.gte.${cooldownSince},planned_for.gte.${weekStartOf(weekOf)}`).order('created_at', { ascending: false }).limit(120),
  ])
  const pkgHistory = ((pkgRows ?? []) as { item_id: string; recipe: string; planned_for: string | null; created_at: string }[]).map(r => ({ item_id: r.item_id, recipe: r.recipe, date: r.planned_for || r.created_at }))
  const recipeOf = new Map(formats.map(f => [f.key, f.recipe]))
  const usage = new Map<string, number>()
  for (const r of (usedRows ?? []) as { item_id: string }[]) usage.set(r.item_id, (usage.get(r.item_id) ?? 0) + 1)
  const items = pickable.items
  const itemIds = items.map(i => i.id)
  // Tour: no máximo 1 por imóvel na semana (decisão do dono 2026-11-02) — só repete se houver um único imóvel elegível.
  const videoItems = new Set(((existingRows ?? []) as { item_id: string | null; recipe: string | null }[]).filter(r => r.recipe === VIDEO_RECIPE && r.item_id).map(r => r.item_id as string))
  // Mesma rotação de antes (o menos usado em 21 dias), agora devolvendo o MOTIVO junto (item_pick). Indisponível já ficou de fora da lista.
  const pickItem = (avoid?: Set<string>, strict = false): { id: string; pick: ItemPick } | null => {
    const rank = rankItems(items, usage, { avoid, strict })   // strict e nada livre = null: a oferta fica "pra fazer" em vez de repetir
    if (!rank) return null
    const item = items.find(i => i.id === rank.id)!
    usage.set(rank.id, (usage.get(rank.id) ?? 0) + 1)
    return { id: rank.id, pick: buildPickReason({ rule: 'least_used', item, cfg: itemCfg, rank }) }
  }
  const existing = ((existingRows ?? []) as { planned_for: string; item_id: string | null; recipe: string | null }[]).map(r => ({ ...r }))
  // 1 post por dia (dono, 13/11): QUALQUER peça ativa no dia já ocupa a vaga, de qualquer tipo. Antes só contava peça do
  // mesmo tipo, e completar a semana dobrava dias (Tespon 20 e 21/11, achado em 16/11). Arquivada/recusada não ocupa.
  const alreadyFilled = (date: string, _recipe: string | undefined, _producer: string): boolean => {
    const i = existing.findIndex(r => r.planned_for === date)
    if (i >= 0) { existing.splice(i, 1); return true }
    return false
  }

  const todo = new Map<string, { format: string; name: string; per_week: number; purpose: string }>()
  for (const m of plan.weekly_mix ?? []) if (m.producer === 'dm') todo.set(m.format, { format: m.format, name: m.name, per_week: m.per_week, purpose: m.purpose })

  const jobs: SlotJob[] = []
  const labelsOf = (slot: ReturnType<typeof weekSlots>[number]) => ({
    familia: slot.familia, pilar_ss: slot.pilar_ss, tema: slot.tema,
    intent: buildSlotIntent({ format: slot.format, pilar_ss: slot.pilar_ss }, plan, funnelPlan, ssPillars),
  })
  // Faltou material para a vaga (sem imóvel livre, receita bloqueada pelo rodízio): o dia NÃO fica vazio (dono, 2026-11-13) —
  // vira um post que não depende de imóvel, girando entre os do mix; sem nenhum no mix, o carrossel padrão da ficha (apelido).
  const mixPosts = (plan.weekly_mix ?? []).filter(m => m.producer === 'post')
  let fillerTurn = 0
  const pushFiller = (slot: ReturnType<typeof weekSlots>[number]) => {
    const m = mixPosts.length ? mixPosts[fillerTurn++ % mixPosts.length] : null
    const wanted = resolveAlias(m?.format ?? DECK_FORMAT, aliases)
    const format = formats.some(f => f.key === wanted) ? wanted : resolveAlias(DECK_FORMAT, aliases)
    jobs.push({ date: slot.date, producer: 'post', name: m?.name ?? slot.name, pillar: m?.pillar ?? slot.pillar, purpose: m?.purpose ?? slot.purpose, format,
      ...labelsOf(m ? { ...slot, format: m.format, familia: m.familia, pilar_ss: m.pilar_ss, tema: m.tema } : slot) })
  }
  for (const slot of slots) {
    const recipe = slot.producer === 'item_package' ? recipeOf.get(slot.format) : slot.producer === 'item_video' ? VIDEO_RECIPE : undefined
    if (alreadyFilled(slot.date, recipe, slot.producer)) continue
    if (slot.producer === 'post') {
      // Formato que a ficha desligou (ex.: card "tipo tweet" em imóveis) e
      // ainda está numa estratégia antiga → sai como carrossel de slides.
      // (carrossel_slides vira carrossel_educativo pelo apelido da ficha; sem apelido, fica como estava)
      const wanted = resolveAlias(slot.format, aliases)
      const format = formats.some(f => f.key === wanted) ? wanted : resolveAlias(DECK_FORMAT, aliases)
      jobs.push({ date: slot.date, producer: 'post', name: slot.name, pillar: slot.pillar, purpose: slot.purpose, format, ...labelsOf(slot) }); continue
    }
    if (slot.producer === 'item_video') {
      const picked = pickItem(videoItems)
      if (!picked) { pushFiller(slot); continue }
      videoItems.add(picked.id)
      jobs.push({ date: slot.date, producer: 'item_video', name: slot.name, pillar: slot.pillar, purpose: slot.purpose, format: slot.format, recipe: VIDEO_RECIPE, item_id: picked.id, item_pick: picked.pick, ...labelsOf(slot) })
      continue
    }
    // Oferta: o MESMO imóvel não repete a mesma receita antes de N semanas (ficha) nem 2x na semana (código; ângulo = receita).
    const recipeKey = recipe ? String(recipe) : ''
    const picked = recipeKey ? pickItem(new Set(itemIds.filter(i => recipeBlocked(pkgHistory, i, recipeKey, slot.date, themeCfg.cooldownWeeks))), true) : null
    if (!recipe || !picked) { pushFiller(slot); continue }
    pkgHistory.push({ item_id: picked.id, recipe: recipeKey, date: slot.date })
    jobs.push({ date: slot.date, producer: 'item_package', name: slot.name, pillar: slot.pillar, purpose: slot.purpose, recipe, item_id: picked.id, item_pick: picked.pick, ...labelsOf(slot) })
  }

  // C7 (b): teto de educativos na semana (ficha: educational_max_per_week). As vagas a mais viram peça de imóvel (receita com
  // foto real, mesmo rodízio e trava de repetição) ou, sem imóvel livre, um post do mix que não é educativo. Nada fica vazio.
  const edRules = await fetchEditorialRules(admin, company.vertical_key ?? null)
  const over = educationalOverflow(jobs.map(j => (j.producer === 'post' ? String(j.format ?? '') : '')), edRules)
  if (over.length) {
    const recipeFormats = formats.filter(f => f.producer === 'item_package' && f.recipe)
    const nonEduPosts = mixPosts.filter(m => !edRules.educationalFormats.includes(resolveAlias(m.format, aliases)))
    let turn = 0
    for (const idx of over) {
      const j = jobs[idx]
      let done = false
      for (let k = 0; k < recipeFormats.length && !done; k++) {
        const f = recipeFormats[(turn + k) % recipeFormats.length]
        const rk = String(f.recipe)
        const picked = pickItem(new Set(itemIds.filter(i => recipeBlocked(pkgHistory, i, rk, j.date, themeCfg.cooldownWeeks))), true)
        if (!picked) continue
        pkgHistory.push({ item_id: picked.id, recipe: rk, date: j.date })
        jobs[idx] = { date: j.date, producer: 'item_package', name: f.name ?? j.name, pillar: j.pillar, purpose: j.purpose, recipe: rk, item_id: picked.id, item_pick: picked.pick, familia: j.familia, pilar_ss: j.pilar_ss, tema: j.tema, intent: j.intent }
        turn += k + 1; done = true
      }
      if (!done && nonEduPosts.length) {
        const m = nonEduPosts[turn++ % nonEduPosts.length]
        jobs[idx] = { ...j, format: resolveAlias(m.format, aliases), name: m.name, purpose: m.purpose ?? j.purpose }
      }
    }
  }

  // Temas da semana INTEIRA reservados antes de disparar (vagas rodam em paralelo e não se enxergam): 1 pedido curto ao Diretor
  // Criativo → conferido em código (janela da ficha + entre as vagas) → repetiu: outro tema 1x → alternativa da ficha. Falha não trava o despacho.
  // C1b (correção 23/11): as vagas de FAQ também se enxergam — cada uma recebe AQUI uma dica diferente (sem repetir assunto
  // na semana); a que fica sem dica entra na reserva de temas como post comum. No fim, cada vaga leva a lista do que as
  // OUTRAS reservaram (week_reserved), e a geração confere contra ela (as vagas rodam em paralelo e não se veem no banco).
  const faqJobs = jobs.filter(j => j.producer === 'post' && j.format === FAQ_FORMAT && !j.opportunity_id)
  const faqNoTip = new Set<SlotJob>(faqJobs)
  const tipTitles: string[] = []
  const histAll = blockingThemes(((themeRows ?? []) as { idea: string | null; planned_for: string | null; created_at: string | null }[]).map(r => ({ idea: r.idea, date: r.planned_for || r.created_at })), weekOf, themeCfg)
  const weekAll = weekThemesOf(((themeRows ?? []) as { idea: string | null; planned_for: string | null }[]).map(r => ({ idea: r.idea, date: r.planned_for })), weekOf)
  if (faqJobs.length) {
    try {
      const fcfg = await fetchFaqConfig(admin, company.vertical_key ?? null)
      if (fcfg) {
        const { data: frows } = await admin.from('marketing_ai_knowledge').select('id, title, content, meta').eq('company_id', company.id).eq('module', 'dados').eq('kind', 'faq')
        const tips = ((frows ?? []) as FaqRow[]).filter(r => r.title && isUsableTip(r.meta, fcfg)).map(r => ({ id: r.id, title: r.title, used: r.meta?.used_count ?? 0 }))
        assignFaqTips(tips, faqJobs.length, histAll, weekAll, themeCfg).forEach((t, i) => {
          if (t) { faqJobs[i].faq_id = t.id; faqJobs[i].theme_idea = t.title; faqNoTip.delete(faqJobs[i]); tipTitles.push(t.title) }
        })
      }
    } catch (e) { console.error('planWeekFromStrategy: dicas do FAQ não reservadas (segue)', company.id, e) }
  }
  try {
    const postJobs = jobs.filter(j => j.producer === 'post' && (j.format !== FAQ_FORMAT || faqNoTip.has(j)) && !j.opportunity_id)
    const key = Deno.env.get('ANTHROPIC_API_KEY') ?? ''
    if (postJobs.length && key) {
      const history = histAll
      const slotsT = postJobs.map((j, i) => ({ key: `v${i + 1}`, date: j.date, hint: `${j.name} — ${j.purpose || j.pillar}${j.intent ? ` · ${intentBlock(j.intent).replace(/\s+/g, ' ').slice(0, 260)}` : ''}` }))
      // Contexto de mercado (opcional, montado em código, sem IA nova): sem sinal/tendência elegível o pedido é idêntico ao de antes.
      const market = await fetchMarketItems(admin, company.id)
      const weekHistory = [...weekAll, ...tipTitles]
      const assigned = await planWeekThemes({ slots: slotsT, history, weekHistory, cfg: themeCfg, brand: company.business_name, market, ask: p => callModel(key, p, 700, CHEAP_MODEL) })
      postJobs.forEach((j, i) => {
        const a = assigned.get(`v${i + 1}`); if (a?.idea) j.theme_idea = a.idea; if (a?.note) j.theme_note = a.note
        const mc = a?.idea && a.market ? buildMarketContext(a.market, market) : null
        if (mc) j.market_context = mc
      })
    }
  } catch (e) { console.error('planWeekFromStrategy: reserva de temas falhou (segue sem ela)', company.id, e) }
  const reservedAll = jobs.filter(j => j.producer === 'post' && j.theme_idea).map(j => j.theme_idea!)
  for (const j of jobs) if (j.producer === 'post') { const others = reservedAll.filter(t => t !== j.theme_idea).slice(0, 12); if (others.length) j.week_reserved = others }

  // Tours: foto e tipo de cada vaga de vídeo decididos AQUI, de uma vez, pra vagas paralelas não escolherem a mesma foto/cômodo.
  const videoJobs = jobs.filter(j => j.producer === 'item_video')
  if (videoJobs.length && cronSecret) {
    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY') ?? ''
    if (anthropicKey) {
      const tours = await planTours(admin, anthropicKey, company.id, company.vertical_key ?? null, videoJobs, videoJobs[0].date)
      videoJobs.forEach((j, i) => { if (tours[i]) j.tour = tours[i] })
    }
  }

  // Despacho: cada vaga é uma chamada própria; esperamos só o aceite.
  const perDay = new Map<string, number>()
  let planned = 0
  if (cronSecret) {
    // Vagas espaçadas (C1, 16/11): todas juntas estouravam o limite de chamadas do Supabase e as peças saíam sem imagem.
    // Cada vaga também leva um trace próprio, pra não dividir o mesmo limite com as outras vagas da rodada.
    const DISPATCH_GAP_MS = 2_500
    const accepted = await Promise.all(jobs.map(async (job, idx) => {
      try {
        if (idx) await new Promise(r => setTimeout(r, idx * DISPATCH_GAP_MS))
        const traceparent = `00-${crypto.randomUUID().replaceAll('-', '')}-${crypto.randomUUID().replaceAll('-', '').slice(0, 16)}-01`
        const res = await fetchRetry(`${supabaseUrl}/functions/v1/creative-generate`, {
          method: 'POST', headers: { Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json', traceparent },
          body: JSON.stringify({ action: 'plan_slot', cron_secret: cronSecret, company_id: company.id, slot: job }),
          signal: AbortSignal.timeout(20_000),
        })
        await res.body?.cancel()
        if (!res.ok) console.error('planWeekFromStrategy: vaga recusada', company.id, job.date, res.status)
        return res.ok
      } catch (e) { console.error('planWeekFromStrategy: despacho falhou', company.id, job.date, e); return false }
    }))
    accepted.forEach((ok, i) => { if (ok) { planned++; perDay.set(jobs[i].date, (perDay.get(jobs[i].date) ?? 0) + 1) } })
  } else console.error('planWeekFromStrategy: CRON_SECRET ausente — nada despachado')
  const days = dates.map(date => ({ date, posts: perDay.get(date) ?? 0, note: 'plano da estratégia' }))
  return { planned, days, todo: [...todo.values()] }
}

// Botão "Gerar agora" (Peças avulsas): o dono escolhe o tipo de criativo e
// sai UMA peça fora do calendário (sem dia — date vazio), pelo mesmo motor
// das vagas. Só tipos que funcionam hoje (status live) e não-DM. Item: o
// escolhido pelo dono ou o menos usado com 5+ fotos reais.
async function makeNowJob(admin: SupaClient, company: Company, formatKey: string, itemId: string | null): Promise<SlotJob | string> {
  const formats = await fetchFormatCatalog(admin, company.vertical_key ?? 'generico', company.id)
  formatKey = resolveAlias(formatKey, await fetchFormatAliases(admin, company.vertical_key ?? 'generico'))
  const f = formats.find(x => x.key === formatKey && x.status === 'live' && x.producer !== 'dm')
  if (!f) return 'Esse tipo de criativo não está disponível agora.'
  if (!inWeeklyPlan(f.producer)) return 'Vídeo do imóvel agora é feito no menu Tour virtual.'
  const job: SlotJob = { date: '', producer: f.producer as SlotJob['producer'], name: f.name, pillar: f.pillar, purpose: 'Peça avulsa pedida pelo dono', format: f.key, familia: familyOf(f), tema: f.pillar }
  if (f.producer === 'post') return job
  const recipe = f.producer === 'item_video' ? VIDEO_RECIPE : f.recipe
  if (!recipe) return 'Esse tipo de criativo ainda não tem receita pronta.'
  // Fase 4: mínimo de fotos da ficha + disponibilidade (itemService). Imóvel escolhido pelo dono e indisponível = recusa clara (400).
  const itemCfg = await fetchItemCfg(admin, company.vertical_key ?? null)
  if (itemId) {
    const msg = ownerBlockMessage(await getItem(admin, company.id, itemId), itemCfg)
    if (msg) return msg
  }
  const { items: ok } = await listPickableItems(admin, company.id, itemCfg)
  if (!ok.length) return `Precisa de um imóvel disponível com pelo menos ${itemCfg.minPhotos} fotos reais no catálogo.`
  const chosen = itemId ? ok.find(i => i.id === itemId) : undefined
  if (itemId && !chosen) return `Esse imóvel não foi encontrado ou tem menos de ${itemCfg.minPhotos} fotos.`
  if (chosen) return { ...job, recipe, item_id: chosen.id, item_pick: buildPickReason({ rule: 'owner_choice', item: chosen, cfg: itemCfg }) }
  const rank = rankItems(ok, await usageLastDays(admin, company.id, 21, ok.map(i => i.id)))!
  return { ...job, recipe, item_id: rank.id, item_pick: buildPickReason({ rule: 'least_used', item: ok.find(i => i.id === rank.id)!, cfg: itemCfg, rank }) }
}

// Uma vaga do calendário (chamada interna, relógio próprio de 150s).
// date vazio = peça avulsa (botão "Gerar agora"), sem dia no calendário.
async function runPlanSlot(admin: SupaClient, anthropicKey: string, company: Company, job: SlotJob, cronSecret: string): Promise<void> {
  try {
    // Apelido de formato da ficha (carrossel_slides → carrossel_educativo): vaga de estratégia antiga segue valendo.
    if (job.format) job = { ...job, format: resolveAlias(job.format, await fetchFormatAliases(admin, company.vertical_key ?? 'generico')) }
    if (job.producer === 'post') {
      // Vaga de dica: usa uma dica JÁ conferida (aba Dicas e FAQ). Sem dica
      // liberada, sai um carrossel de slides com o mesmo propósito.
      // Peça de oportunidade nunca vira a dica da FAQ (ela ignora a intenção do plano).
      if (job.format === FAQ_FORMAT && !job.opportunity_id && await runFaqSlot(admin, anthropicKey, company, job)) return
      // Com intenção (setor com Social Selling): o ângulo é o pilar de Social Selling + o texto da intenção
      // vai inteiro pro prompt. Sem ela (setor sem ficha de SS, vaga antiga/avulsa) fica como sempre foi.
      const ib = intentBlock(job.intent)
      const angleHead = job.intent?.opportunity ? 'Oportunidade aprovada pelo dono' : job.intent ? `Pilar ${job.intent.pilar_ss_name}` : `Pilar ${job.pillar}`
      // Guarda ligado (ficha com categorias/termos regulados): a dica geral é conferida em código (forceGeneral). Desligado
      // (deploy antes da migration): o fluxo antigo idêntico — a regra "dica GERAL" vai só no ângulo da vaga.
      const guardOn = job.format === FAQ_FORMAT ? !!(await loadGuardCfg(admin, company.vertical_key ?? null).catch(() => null)) : false
      const generalNote = job.format === FAQ_FORMAT && !guardOn ? ' — dica GERAL: sem número, prazo, taxa, valor nem nome de lei (nada foi conferido em fonte oficial).' : ''
      // titleIsFormat: job.name é o nome do formato no catálogo, não o assunto — fora da classificação do tema.
      const seed = { title: job.name, titleIsFormat: true, intent: ib || undefined, angle: `${angleHead}: ${job.purpose || 'serve a estratégia ativa'}${generalNote}`, format: 'foto' }
      // Só o card genérico (post_card, em setor que não desligou) usa o
      // caminho de imagem+template; qualquer outro formato de post — inclusive
      // um antigo que ficou numa estratégia — sai como carrossel de slides.
      await generateForCompany(admin, anthropicKey, company, 'organico', { bearer: '', isCron: true, cronSecret, plannedFor: job.date || null, seed, deck: job.format !== 'post_card', itemId: job.item_id ?? null, forceGeneral: job.format === FAQ_FORMAT, slotFormat: job.format, labels: { familia: job.familia, pilar_ss: job.pilar_ss, tema: job.tema ?? job.pillar }, intent: withMarketContext(job.intent, job.market_context), opportunityId: job.opportunity_id ?? null, itemPick: job.item_pick ?? null, reservedTheme: job.theme_idea ?? null, themeNote: job.theme_note ?? null, weekReserved: job.week_reserved ?? [] })
      return
    }
    if (job.producer === 'item_video') { await runVideoSlot(admin, anthropicKey, company, job, cronSecret); return }
    const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/catalog-package`, {
      method: 'POST', headers: { Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_id: job.item_id, only_recipe: job.recipe, planned_for: job.date || undefined, loose: !job.date, cron_secret: cronSecret, company_id: company.id, intent: intentBlock(job.intent) || undefined, familia: job.familia, pilar_ss: job.pilar_ss, tema: job.tema ?? job.pillar, item_pick: job.item_pick ?? undefined, ...(job.opportunity_id ? { opportunity_id: job.opportunity_id } : {}) }),
    })
    const r = await res.json().catch(() => ({})) as { error?: string; generated?: unknown[] }
    if (!res.ok || !r.generated?.length) console.error('runPlanSlot: catalog-package sem peça', company.id, job.date, job.recipe, res.status, r.error)
  } catch (e) {
    console.error('runPlanSlot falhou', company.id, job.date, e)
    // C7 (a): a vaga sem dica e sem alternativa fica registrada para o dono (não vira peça vazia).
    if (e instanceof NoReleasedTipError) { try { await admin.from('agent_performance').insert({ company_id: company.id, agent_role: 'conteudo', task_key: 'content_no_tip', task_description: `Vaga ${job.date}: ${e.message}`.slice(0, 300), latency_ms: 0, success: false, error_message: e.message }) } catch { /* só registro */ } }
  }
}

// Vaga "Dica/FAQ conferida": pega a dica liberada menos usada. Categoria REGULADA da ficha: só dica conferida em
// fonte oficial dentro do prazo (opção A, 2026-10-26); categoria leve: geral, aprovada pelo dono ou conferida
// (vencida é reconferida antes), faz o card de pergunta e resposta
// (render-format "faq") e a legenda só com o que a dica diz. O card nunca
// pode trazer número que a dica não tem. Devolve false se não tiver dica.
const FAQ_FORMAT = 'dica_faq'
async function runFaqSlot(admin: SupaClient, anthropicKey: string, company: Company, job: SlotJob): Promise<boolean> {
  const cfg = await fetchFaqConfig(admin, company.vertical_key ?? null)
  if (!cfg) return false
  const { data } = await admin.from('marketing_ai_knowledge').select('id, title, content, meta').eq('company_id', company.id).eq('module', 'dados').eq('kind', 'faq')
  const rows = (data ?? []) as FaqRow[]
  const ctx = { anthropicKey, tavilyKey: await getTavilyKey(admin), cfg, city: company.city ?? '', companyId: company.id }
  // Vencidas: reconfere (no máximo 2 por vaga) antes de escolher.
  for (const r of rows.filter(r => isDue(r.meta)).slice(0, 2)) Object.assign(r, await checkAndSave(admin, r, ctx))
  // C1b (23/11): a dica escolhida no plano (diferente por vaga). Sem ela (ou não vale mais), a menos usada que não repete o reservado da semana.
  const usable = rows.filter(r => isUsableTip(r.meta, cfg))
  const reserved = new Set((job.week_reserved ?? []).map(t => t.toLowerCase()))
  const tip = (job.faq_id ? usable.find(r => r.id === job.faq_id) : undefined)
    ?? usable.filter(r => !reserved.has(String(r.title ?? '').toLowerCase())).sort((a, b) => (a.meta?.used_count ?? 0) - (b.meta?.used_count ?? 0))[0]
  if (!tip) return false
  const chk = tip.meta!.check!
  const label = cfg.categories.find(c => c.key === tip.meta?.category)?.label ?? 'Dica'
  let out: { card_question?: string; card_answer?: string; caption?: string; hashtags?: string; cta?: string } = {}
  try {
    out = parseObj(await callClaude(anthropicKey, `Transforme esta dica de imóveis num post de Instagram de "${company.business_name}".
Pergunta: ${tip.title}
Resposta (já conferida — é a ÚNICA fonte de fatos): ${tip.content}
${chk.source_url ? `Fonte oficial: ${chk.source_title ?? ''} (${new URL(chk.source_url).hostname})` : ''}

- "card_question": a pergunta, curta (até 90 caracteres).
- "card_answer": a resposta resumida pro card (até 130 caracteres). Copie números exatamente como estão; não acrescente nenhum número.
- "caption": legenda que explica a resposta com calma, sem acrescentar fato, número ou lei que não esteja na resposta.${chk.source_url ? ' Termine com "Fonte: <nome do site oficial>".' : ''}
${HONESTY_RULE} Sem emoji no card. A legenda é pro público do Instagram — nunca um recado pro corretor.${lessonsBlock(await loadLessons(admin, company.id))}
Responda SÓ em JSON: {"card_question":"...","card_answer":"...","caption":"...","hashtags":"#a #b","cta":"..."}`, 900)) as typeof out
  } catch (e) { console.error('runFaqSlot: texto falhou', company.id, e); return false }
  const allowed = new Set(numbersIn(`${tip.title} ${tip.content}`))
  const cardQ = String(out.card_question ?? tip.title).slice(0, 120)
  let cardA = String(out.card_answer ?? '').slice(0, 160)
  // Rede de segurança: número no card que a dica não tem → usa a resposta conferida.
  if (!cardA || numbersIn(`${cardQ} ${cardA}`).some(n => !allowed.has(n))) cardA = tip.content.slice(0, 160)
  const caption = String(out.caption ?? '').trim()
  if (!caption || numbersIn(caption).some(n => !allowed.has(n))) { console.error('runFaqSlot: legenda com número fora da dica', company.id, tip.id); return false }

  const { data: bd } = await admin.from('brand_dna').select('colors, kit').eq('company_id', company.id).maybeSingle()
  const kit = (bd as { colors: string[] | null; kit: { colors?: { primary?: string[]; text?: string; bg?: string } } | null } | null)
  const brand: CardBrand = { primary: kit?.kit?.colors?.primary?.[0] || kit?.colors?.[0] || '#FF6D29', name: company.business_name, text: kit?.kit?.colors?.text, bg: kit?.kit?.colors?.bg }
  const url = await renderGraphicCard({ bearer: '', isCron: true, cronSecret: Deno.env.get('CRON_SECRET') ?? '' }, company.id, 'faq', { eyebrow: label, question: cardQ, answer: cardA }, brand)
  if (!url) { console.error('runFaqSlot: card falhou', company.id); return false }
  const badge = chk.status === 'geral' ? 'Dica geral (sem número nem regra).' : chk.status === 'aprovada_dono' ? 'Dica aprovada por você.' : `Conferida pela IA em ${new Date(chk.checked_at).toLocaleDateString('pt-BR')} — fonte: ${chk.source_url}`
  const { data: piece, error } = await admin.from('marketing_ai_test_content').insert({
    company_id: company.id, kind: 'organico', format: 'foto', idea: tip.title.slice(0, 200),
    caption, hashtags: out.hashtags ? String(out.hashtags) : null, cta: out.cta ? String(out.cta) : null,
    image_url: url, media: [{ url, type: 'photo' }], pillar: job.tema ?? job.pillar, recipe: FAQ_FORMAT, provider: 'faq_conferida',
    planned_for: job.date || null, reasoning: badge,
  }).select('id').single()
  if (error || !piece) { console.error('runFaqSlot: peça não gravada', company.id, error?.message); return false }
  await saveLabels(admin, piece.id, job) // sem intent: a dica é conferida em fonte, não segue o texto da estratégia
  await admin.from('marketing_ai_knowledge').update({ meta: { ...tip.meta, used_count: (tip.meta?.used_count ?? 0) + 1 } }).eq('id', tip.id)
  try { await scoreTestContent(company.id, piece.id) } catch (e) { console.error('runFaqSlot: nota falhou', e) }
  return true
}

// CTA alternativo (sem resposta do QUERO aprovada) vem da ficha: config.ctas.sem_automacao.
async function fetchFichaCtas(admin: SupaClient, verticalKey: string | null): Promise<{ sem_automacao?: unknown } | null> {
  try {
    const { data } = await admin.from('vertical_playbooks').select('config').eq('key', verticalKey ?? 'generico').eq('enabled', true).maybeSingle()
    const c = (data?.config ?? {}) as { ctas?: { sem_automacao?: unknown } }
    return c.ctas && typeof c.ctas === 'object' ? c.ctas : null
  } catch { return null }
}

// Vaga de vídeo: legenda (texto da IA, sem inventar) + peça no calendário com
// a foto de capa; o item-videos manda a foto pra Higgsfield (confere o teto) e
// liga o vídeo à peça (plan.piece_id). Se não der pra fazer o vídeo, a peça
// diz o motivo — nada é cobrado.
// `full` (menu Tour virtual, 2026-11-10): tour COMPLETO na ordem que o dono confirmou — vários trechos (abertura de fora,
// caminhadas entre cômodos vizinhos, cortes entre os outros) num vídeo só. A peça nasce sem dia e vai pra Aprovações.
export interface FullTour { photos: string[]; rooms: (string | null)[]; notes: string[]; outsideFirst?: boolean; seen?: (string | null)[] }
async function runVideoSlot(admin: SupaClient, anthropicKey: string, company: Company, job: SlotJob, cronSecret: string, full?: FullTour): Promise<{ pieceId?: string; error?: string }> {
  const { data: item } = await admin.from('marketing_ai_knowledge').select('id, title, meta').eq('id', job.item_id).eq('company_id', company.id).eq('kind', 'product').maybeSingle()
  const photos = ((item?.meta?.photos ?? []) as { url: string }[]).map(p => p.url).filter(Boolean)
  if (!item || !photos.length) { console.error('runVideoSlot: item sem fotos', company.id, job.item_id); return { error: 'Imóvel sem fotos.' } }
  // Foto(s) e tipo: vêm decididos do planejamento da semana (sem corrida entre vagas); peça avulsa escolhe aqui.
  // Nota de qualidade + cômodo (IA de visão) e a ficha (config.tour) mandam; sem nota, a foto é último recurso (nunca sorteio às cegas).
  const tcfg = await fetchTourCfg(admin, company.vertical_key ?? null)
  const claimLangV: 'pt' | 'en' = String(company.language ?? '').toLowerCase().startsWith('en') ? 'en' : 'pt'
  const claimCfgV = await loadClaimCfg(admin, company.vertical_key ?? null, claimLangV)
  const pubV = await loadPublicTextRules(admin, company.id)
  let tour: TourPlan | null = job.tour && job.tour.photos?.length && job.tour.photos.every(u => photos.includes(u)) ? job.tour : null
  if (full) {
    if (!full.photos.length || !full.photos.every(u => photos.includes(u))) return { error: 'As fotos do imóvel mudaram. Monte a ordem de novo.' }
    tour = { kind: 'room', photos: full.photos, rooms: full.rooms, notes: full.notes }
  }
  if (!tour) { try { tour = await chooseTour(admin, anthropicKey, company.id, item.id, job.format, tcfg) } catch (e) { console.error('runVideoSlot: escolha da foto falhou', company.id, String(e).slice(0, 200)) } }
  if (!tour) tour = { kind: 'room', photos: [photos[0]], rooms: [null], notes: ['não consegui analisar as fotos — usei a primeira do cadastro.'] }
  const photo = tour.photos[0]
  const f = (item.meta?.fields ?? {}) as Record<string, unknown>
  const hidden = await privateFieldKeys(admin, company.vertical_key ?? null)
  const facts = Object.entries(f).filter(([k, v]) => !hidden.has(k) && v !== null && v !== undefined && String(v).trim() !== '').map(([k, v]) => `${k}: ${String(v).slice(0, 600)}`).join('\n')
  // "Comente QUERO" só com a resposta do QUERO deste imóvel aprovada (decisão em código, não da IA).
  const { data: auto } = await admin.from('engagement_automations').select('active, message, keywords').eq('company_id', company.id).eq('item_id', item.id).maybeSingle()
  const decision = decideVideoCta(auto as { active?: boolean; message?: string; keywords?: string[] } | null, await fetchFichaCtas(admin, company.vertical_key))
  // Legenda: o vídeo é uma ANIMAÇÃO por IA de foto real (nunca "filmado"); sem duração; sem repetir a abertura das últimas legendas do imóvel.
  const prev = await previousCaptions(admin, company.id, item.id, VIDEO_RECIPE)
  const scene = full ? `um tour por este imóvel real${full.rooms[0] && tcfg.opening_rooms.includes(full.rooms[0]) ? ', começando de fora' : ''}, passando pelos ambientes em sequência (${full.photos.length} fotos reais animadas). Ambientes que aparecem, NESTA ORDEM: ${tourRoomLabels(full.seen ?? full.rooms, tcfg.rooms, !!full.outsideFirst).join(' → ')}. Descreva o percurso só com esses ambientes e nessa ordem — nunca cite fachada, portaria, entrada, porta abrindo ou outro cômodo que não esteja nesta lista` : tour.kind === 'pair' ? '2 ambientes vizinhos deste imóvel real, numa passagem suave de um para o outro' : tour.kind === 'opening' ? 'o exterior/a vista deste imóvel real, em abertura de câmera suave' : '1 ambiente deste imóvel real, em movimento de câmera suave'
  const basePrompt = `Você escreve a legenda de um Reels de "${company.business_name}" mostrando ${scene}.
Dados reais do imóvel (use só isto):
${facts || '(sem dados além do título)'}
Título: ${item.title}
Objetivo da peça na estratégia: ${job.purpose || job.name}${job.intent ? `\nINTENÇÃO DA ESTRATÉGIA PARA ESTA PEÇA:\n${intentBlock(job.intent)}\nO CTA sugerido acima é só sugestão: a regra de chamada final abaixo manda.` : ''}
${HONESTY_RULE} A legenda é pro público do Instagram — nunca um recado pro corretor.
${captionRules(tcfg.forbidden_claims, prev)}
NÚMEROS: só use número que esteja nos dados acima (em algarismo ou por extenso — "trezentos", "quatro quartos" contam). Sem o dado, não cite número nenhum.
${claimPromptRule(claimCfgV.terms)}${publicTextPromptRule(pubV?.config, claimLangV)}${decision.promptRule}${lessonsBlock(await loadLessons(admin, company.id))}
Responda SÓ em JSON: {"caption":"...","hashtags":"#a #b","cta":"..."}`
  const guardNotes: string[] = []
  const ask = async (extra = ''): Promise<Record<string, unknown>> => {
    try { return parseObj(await callClaude(anthropicKey, basePrompt + extra, 700)) } catch (e) { console.error('runVideoSlot: legenda falhou', company.id, e); return {} }
  }
  const textOf = (c: Record<string, unknown>) => `${c.caption ?? ''} ${c.hashtags ?? ''} ${c.cta ?? ''}`
  let cap = await ask()
  let check = checkCaption(textOf(cap), tcfg.forbidden_claims, prev)
  if (!check.ok && cap.caption) {
    // Reescreve 1 vez com os problemas apontados; se ainda reprovar, a frase proibida sai em código.
    cap = await ask(`\nLEGENDA REPROVADA:\n${String(cap.caption)}\n${rewriteRequest(check, prev)}`)
    check = checkCaption(textOf(cap), tcfg.forbidden_claims, prev)
    guardNotes.push('a legenda foi reescrita para tirar frase proibida/abertura repetida.')
  }
  if (check.forbidden.length && cap.caption) {
    const st = stripForbidden(String(cap.caption), tcfg.forbidden_claims)
    cap = { ...cap, caption: st.text }
    if (findForbidden(String(cap.cta ?? ''), tcfg.forbidden_claims).length) cap.cta = ''
    if (findForbidden(String(cap.hashtags ?? ''), tcfg.forbidden_claims).length) cap.hashtags = ''
    guardNotes.push('tirei da legenda uma frase que afirmava algo que o vídeo não é (ex.: "filmado") — confira o texto.')
  } else if (check.repeated) guardNotes.push('a abertura da legenda ficou parecida com a de outro vídeo deste imóvel — confira.')
  // Trava de número + afirmação de mercado (2026-11-02): todo número da legenda (algarismo OU por extenso) tem que estar no cadastro do imóvel,
  // e frase de mercado da ficha ("mais disputados", "demanda alta", "costuma ter liquidez") só vale se o cadastro traz a palavra.
  // Reescreve 1x (com aviso do que sobrou) → persistiu: corta SÓ a frase → "Tirei afirmação sem fonte: …" no reasoning.
  try {
    const ff = itemFacts(String(item.title ?? ''), Object.fromEntries(Object.entries(f).filter(([k]) => !hidden.has(k))), claimCfgV.fieldMap)
    const vctx = claimCtx(claimLangV, ff.texts, ff.nums, claimCfgV.terms, { ctx: claimCfgV.ctx, places: ff.places })
    if (!claimCfgV.terms) vctx.guard = { ...vctx.guard, terms: [] }   // setor sem lista na ficha (regra 6): sem termo de mercado genérico; o número vale sempre
    const noNums: ClaimCtx = { ...vctx }
    vctx.factNums = allowedValues(ff.texts)
    if (cap.caption) {
      const orig = String(cap.caption)
      const lk = await lockText(orig, vctx, async iss => String(parseObj(await callClaude(anthropicKey, captionRewritePrompt(company.business_name, orig, iss), 900)).caption ?? '').trim() || null)
      cap = { ...cap, caption: lk.text }
      const removed = [...lk.removed]
      const c2 = cutClaims(String(cap.cta ?? ''), noNums); if (c2.removed.length) { cap.cta = c2.text; removed.push(...c2.removed) }
      const h2 = cutHashtags(String(cap.hashtags ?? ''), noNums); if (h2.removed.length) { cap.hashtags = h2.text; removed.push(...h2.removed) }
      const cn = claimNotice(removed)
      if (cn) guardNotes.push(cn)
      else if (lk.text !== orig) guardNotes.push('a legenda foi reescrita para tirar número ou afirmação sem fonte.')
    }
  } catch (e) { console.error('runVideoSlot: trava de número/afirmação falhou (segue sem ela)', company.id, e) }
  if (pubV?.rules) {
    const pc = cutPublicText(String(cap.caption ?? ''), pubV.rules), pt = cutPublicText(String(cap.cta ?? ''), pubV.rules)
    if (pc.removed.length) cap = { ...cap, caption: pc.text }
    if (pt.removed.length) cap = { ...cap, cta: pt.text }
    const note = complianceNotice([...pc.removed, ...pt.removed]); if (note) guardNotes.push(note)
  }
  // Recado da IA pro corretor sai da legenda/CTA antes da trava do QUERO (2026-10-25).
  const sp = stripPieceTexts(cap.caption ? String(cap.caption) : null, cap.cta ? String(cap.cta) : null)
  const safe = sanitizeCaptionCta(sp.caption || null, sp.cta || null, decision)
  if (safe.changed) console.log('runVideoSlot: CTA ajustado pela trava', company.id, decision.approved ? 'com QUERO' : 'sem QUERO')
  // Encerramento de marca (logo + lugar + CTA sempre; preço só se cadastrado, exatamente como veio): por código, nunca pela IA de vídeo.
  const fieldText = (key: string) => (key && !hidden.has(key) && f[key] !== null && f[key] !== undefined ? String(f[key]).trim().slice(0, 80) : '')
  const { data: bd } = await admin.from('brand_dna').select('colors, kit, logo_url').eq('company_id', company.id).maybeSingle()
  const kit = bd as { colors: string[] | null; kit: { colors?: { primary?: string[]; accent?: string[]; text?: string; bg?: string } } | null; logo_url: string | null } | null
  const brand: CardBrand = { primary: kit?.kit?.colors?.primary?.[0] || kit?.colors?.[0] || '#FF6D29', name: company.business_name, accent: kit?.kit?.colors?.accent?.[0], text: kit?.kit?.colors?.text, bg: kit?.kit?.colors?.bg, logoUrl: kit?.logo_url ?? undefined }
  const card = await renderGraphicCardFull({ bearer: '', isCron: true, cronSecret }, company.id, 'tour_endcard',
    { bairro: fieldText(tcfg.endcard_place_field), preco: formatPrice(fieldText(tcfg.endcard_price_field), tcfg.endcard_currency, tcfg.endcard_locale), cta: decision.cta }, brand, { width: 1080, height: 1920 })
  // Avisos pro dono (reasoning): do tour (pair sem planta, queda de tipo…), da trava da legenda, do QUERO e do recado interno.
  const notice = [tourNotice([...tour.notes, ...guardNotes]), decision.approved ? '' : queroNotice(decision.cta), internalNotesNotice(sp.notes) ?? '', sp.emptied ? EMPTY_CAPTION_NOTICE : ''].filter(Boolean).join(' ')
  const withNotice = (msg: string) => notice ? `${msg} ${notice}` : msg
  const { data: piece, error } = await admin.from('marketing_ai_test_content').insert({
    company_id: company.id, kind: 'organico', format: 'reel', idea: `${item.title} — ${full ? 'tour virtual' : 'vídeo'}`,
    caption: safe.caption, hashtags: cap.hashtags ? String(cap.hashtags) : null, cta: safe.cta,
    image_url: photo, media: [{ url: photo, type: 'photo' }], item_id: item.id, pillar: job.tema ?? job.pillar, recipe: VIDEO_RECIPE, provider: 'higgsfield',
    planned_for: full ? null : (job.date || null), reasoning: withNotice(`${full ? 'Tour virtual' : 'Vídeo'} sendo feito na Higgsfield a partir de ${tour.photos.length > 1 ? 'fotos reais' : 'uma foto real'} — aparece aqui em alguns minutos.`),
  }).select('id').single()
  if (error || !piece) { console.error('runVideoSlot: peça não gravada', company.id, error?.message); return { error: 'Não consegui criar a peça.' } }
  await saveLabels(admin, piece.id, job, job.intent)
  await saveItemPick(admin, piece.id, job.item_pick)
  if (!card) {
    // Sem encerramento não sai vídeo (decisão do dono): nada foi gasto.
    console.error('runVideoSlot: encerramento falhou', company.id, piece.id)
    await admin.from('marketing_ai_test_content').update({ reasoning: withNotice('O vídeo não foi feito: não consegui desenhar o encerramento da marca. Nada foi cobrado.') }).eq('id', piece.id)
    try { await scoreTestContent(company.id, piece.id) } catch (e) { console.error('runVideoSlot: nota falhou', e) }
    return { pieceId: piece.id, error: 'Não consegui desenhar o encerramento da marca. Nada foi cobrado.' }
  }
  // Estúdio fora do ar: NÃO gasta. A peça fica "aguardando estúdio" e o tick do item-videos retoma (só então paga os trechos).
  let ready = false
  try { ready = await studioReady(admin) } catch (e) { console.error('runVideoSlot: conferir estúdio falhou', String(e).slice(0, 200)) }
  if (!ready && full) {
    // Tour completo não entra na fila de espera (o pedido tem vários trechos): avisa e o dono tenta de novo. Nada gasto.
    await admin.from('marketing_ai_test_content').update({ reasoning: withNotice('O tour não foi feito: o servidor de vídeo está fora do ar. Nada foi cobrado — tente de novo pelo menu Tour virtual.') }).eq('id', piece.id)
    return { pieceId: piece.id, error: 'O servidor de vídeo está fora do ar agora. Nada foi cobrado — tente de novo em alguns minutos.' }
  }
  if (!ready) {
    const pending = { item_id: item.id, kind: tour.kind, photos: tour.photos, endcard_url: card.url, endcard_seconds: tcfg.endcard_seconds, since: new Date().toISOString() }
    await admin.from('marketing_ai_test_content').update({ reasoning: withNotice(WAITING_STUDIO_PRE), concept: { tour_pending: pending } }).eq('id', piece.id)
    try { await scoreTestContent(company.id, piece.id) } catch (e) { console.error('runVideoSlot: nota falhou', e) }
    return { pieceId: piece.id }
  }
  let failure: string | undefined
  try {
    const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/item-videos`, {
      method: 'POST', headers: { Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', cron_secret: cronSecret, company_id: company.id, item_id: item.id, kind: full ? 'tour' : tour.kind, photos: tour.photos, ...(full ? { outside_first: full.outsideFirst === true } : {}), label: full ? 'Tour virtual' : 'Calendário', piece_id: piece.id, endcard_url: card.url, endcard_seconds: tcfg.endcard_seconds }),
    })
    const r = await res.json().catch(() => ({})) as { error?: string }
    if (!res.ok) {
      failure = `${r.error ?? `erro ${res.status}`}. Nada foi cobrado.`
      await admin.from('marketing_ai_test_content').update({ reasoning: withNotice(`O vídeo não foi feito: ${failure}`) }).eq('id', piece.id)
    }
  } catch (e) {
    failure = 'Falha de conexão. Nada foi cobrado.'
    await admin.from('marketing_ai_test_content').update({ reasoning: withNotice('O vídeo não foi feito (falha de conexão). Nada foi cobrado.') }).eq('id', piece.id)
    console.error('runVideoSlot: item-videos falhou', company.id, e)
  }
  try { await scoreTestContent(company.id, piece.id) } catch (e) { console.error('runVideoSlot: nota falhou', e) }
  return { pieceId: piece.id, ...(failure ? { error: failure } : {}) }
}

const COMPANY_SELECT = 'id, business_name, business_type, city, goal, business_description, ideal_customer, language, telegram_chat_id, vertical_key, playbook_answers, instagram_username'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? anonKey
    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY')
    if (!anthropicKey) return json({ error: 'ANTHROPIC_API_KEY não configurada.' }, 503)

    const admin = createClient(supabaseUrl, serviceKey)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const cronSecretEnv = Deno.env.get('CRON_SECRET')
    // IA pausada (feature_flags.ai_paused): agendamento pula sem erro; o botão do dono recebe 503 (mais abaixo).
    // O video_tick segue: ele só acompanha vídeos já pagos no Higgsfield, não chama a Anthropic.
    const aiPaused = await isAiPaused(admin)
    const isInternal = !!cronSecretEnv && body.cron_secret === cronSecretEnv
    // Virada 30/11 (5): posts diários desligados. Só o vídeo do imóvel segue (video_tick, tour_piece).
    if (!contentPostsAllows(await isContentPostsOn(admin), body.action)) {
      if (isInternal) return json({ ok: true, skipped: CONTENT_POSTS_OFF.code })
      return json(contentPostsOffBody(body.lang), 409)
    }
    if (isInternal && body.action !== 'video_tick' && aiPausedDecision(aiPaused, 'internal') === 'skip') {
      console.log('creative-generate: IA pausada, pulando', String(body.action ?? 'lote'), String(body.company_id ?? ''))
      return json({ ok: true, skipped: 'ai_paused' })
    }

    // ── Vídeos do calendário (cron a cada 5 min): o item-videos tem
    // verify_jwt, então o cron passa por aqui e encaminha com a chave de serviço.
    if (cronSecretEnv && body.cron_secret === cronSecretEnv && body.action === 'video_tick') {
      const res = await fetch(`${supabaseUrl}/functions/v1/item-videos`, {
        method: 'POST', headers: { Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'tick', cron_secret: cronSecretEnv }),
      })
      return json(await res.json().catch(() => ({ error: `item-videos ${res.status}` })), res.ok ? 200 : 502)
    }

    // ── Uma vaga do calendário (despachada por planWeekFromStrategy) ──
    if (cronSecretEnv && body.cron_secret === cronSecretEnv && body.action === 'plan_slot' && typeof body.company_id === 'string') {
      // Etapa 4B: peça de uma OPORTUNIDADE aprovada (despachada por opportunityPiecesRun, marketing-ai). Só aqui — chamada
      // interna autenticada por cron_secret — `opportunity_id` vale; o `make_now` (login do dono) e o corpo da vaga do
      // calendário o ignoram. Nada do corpo é confiado: o plano é recarregado do banco (por empresa) e precisa estar aprovado.
      if (body.opportunity_id !== undefined) {
        const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('id', body.company_id).maybeSingle()
        const company = companyRow as Company | null
        if (!company) return json({ error: 'empresa não encontrada' }, 404)
        if (!(await hasPaidAccess(admin, company.id))) return json({ error: 'sem plano' }, 402)
        const r = await buildOpportunityJob(admin, company, body.opportunity_id, body.piece, DECK_FORMAT)
        if (!r.ok) return json({ error: r.error }, r.status)
        // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
        EdgeRuntime.waitUntil(runPlanSlot(admin, anthropicKey, company, r.job, cronSecretEnv))
        return json({ ok: true, accepted: true, mode: r.mode }, 202)
      }
      const rawJob = body.slot as SlotJob | undefined
      // Campos novos (rótulo + intenção) revalidados: lista fixa / formato fixo / slice.
      const job = rawJob ? { ...rawJob, familia: undefined, pilar_ss: undefined, tema: undefined, ...cleanLabels(rawJob), intent: cleanIntent(rawJob.intent), theme_idea: typeof rawJob.theme_idea === 'string' && rawJob.theme_idea.trim() ? rawJob.theme_idea.trim().slice(0, 140) : undefined, theme_note: typeof rawJob.theme_note === 'string' && rawJob.theme_note.trim() ? rawJob.theme_note.trim().slice(0, 300) : undefined, faq_id: typeof rawJob.faq_id === 'string' && /^[0-9a-f-]{36}$/i.test(rawJob.faq_id) ? rawJob.faq_id : undefined, week_reserved: Array.isArray(rawJob.week_reserved) ? rawJob.week_reserved.filter((x: unknown): x is string => typeof x === 'string' && !!x.trim()).slice(0, 12).map((x: string) => x.trim().slice(0, 140)) : undefined, market_context: cleanMarketContext(rawJob.market_context) ?? undefined, item_pick: cleanItemPick(rawJob.item_pick) } as SlotJob : undefined
      if (!job || !/^\d{4}-\d{2}-\d{2}$/.test(String(job.date)) || !['post', 'item_package', 'item_video'].includes(String(job.producer))) return json({ error: 'vaga inválida' }, 400)
      const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('id', body.company_id).maybeSingle()
      const company = companyRow as Company | null
      if (!company) return json({ error: 'empresa não encontrada' }, 404)
      if (!(await hasPaidAccess(admin, company.id))) return json({ error: 'sem plano' }, 402)
      // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
      // pilar_ss precisa existir na ficha deste setor; desconhecido some (e a intenção junto).
      const ssKeys = await fetchSSPillars(admin, company.vertical_key)
      const okJob = dropUnknownPilar(job, ssKeys)
      if (okJob.pilar_ss !== job.pilar_ss) okJob.intent = null
      if (okJob.intent && !ssKeys.some(p => p.key === okJob.intent?.pilar_ss)) okJob.intent = null
      EdgeRuntime.waitUntil(runPlanSlot(admin, anthropicKey, company, okJob, cronSecretEnv))
      return json({ ok: true, accepted: true }, 202)
    }

    // ── Resto da semana, logo que a estratégia nova fica pronta (chamado pelo strategy-generate) ──
    if (cronSecretEnv && body.cron_secret === cronSecretEnv && body.action === 'plan_rest_of_week' && typeof body.company_id === 'string') {
      const companyId = body.company_id
      // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
      EdgeRuntime.waitUntil(planRestOfWeek(admin, companyId).then(r => console.log('plan_rest_of_week', companyId, JSON.stringify(r))).catch(e => console.error('plan_rest_of_week falhou', companyId, e)))
      return json({ ok: true, accepted: true }, 202)
    }

    // ── Calendário da Semana (cron, domingo 18h BRT): planeja + gera a
    // semana inteira pra toda empresa com auto_weekly_calendar ligado.
    if (cronSecretEnv && body.cron_secret === cronSecretEnv && body.action === 'run_weekly_plan' && !body.company_id) {
      // Quem planeja no domingo: quem ligou o interruptor (true) + quem tem
      // estratégia ativa com mix semanal e nunca desligou (null/sem linha —
      // "o calendário já vem da estratégia", 2026-10-14). false = desligado.
      const [{ data: onRows }, { data: offRows }, { data: stratRows }] = await Promise.all([
        admin.from('marketing_ai_config').select('company_id').eq('auto_weekly_calendar', true),
        admin.from('marketing_ai_config').select('company_id').eq('auto_weekly_calendar', false),
        admin.from('marketing_ai_strategies').select('company_id, content_plan').eq('kind', 'main').eq('status', 'active').not('content_plan', 'is', null),
      ])
      const off = new Set(((offRows ?? []) as { company_id: string }[]).map(r => r.company_id))
      const ids = new Set(((onRows ?? []) as { company_id: string }[]).map(r => r.company_id))
      // Liga sozinho só pra quem PAGOU (assinatura) ou teve acesso liberado à
      // mão — conta antiga sem assinatura não entra sem o dono ligar o
      // interruptor (regra do dono, 2026-10-14: "liga quando pagar").
      const candidates = ((stratRows ?? []) as { company_id: string; content_plan: ContentPlan | null }[])
        .filter(r => !off.has(r.company_id) && (r.content_plan?.weekly_mix?.length ?? 0) > 0).map(r => r.company_id)
      if (candidates.length) {
        // auto_strategy=false = conta com o automático desligado (dono, 30/11: contas de teste sem custo em segundo plano).
        const { data: paidRows } = await admin.from('companies').select('id').in('id', candidates).eq('auto_strategy', true).or('stripe_subscription_id.not.is.null,manual_access.eq.true')
        for (const r of (paidRows ?? []) as { id: string }[]) ids.add(r.id)
      }
      const configs = [...ids].map(company_id => ({ company_id }))
      let companies = 0, planned = 0, failed = 0
      for (const cfg of configs) {
        try {
          const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('id', cfg.company_id).maybeSingle()
          const company = companyRow as Company | null
          if (!company) continue
          if (!(await hasPaidAccess(admin, company.id))) continue // conta vitrine: cron não gasta IA
          const r = await planWeekForCompany(admin, anthropicKey, company, { bearer: '', isCron: true, cronSecret: cronSecretEnv })
          companies++; planned += r.planned
          if (r.planned > 0) {
            notifyMarketing(company.telegram_chat_id, company.id, 'AGENT_ACTION', {
              action: 'week_ready', count: r.planned, reason: 'Calendário da semana planejado',
            })
          }
        } catch (e) { failed++; console.error('creative-generate weekly plan falhou pra', cfg.company_id, e) }
      }
      return json({ ok: true, companies, planned, failed })
    }

    // ── Modo lote (cron, 10h BRT): 1 post pra toda empresa que ligou o botão
    // "gerar automaticamente" na Área de Testes. Uma empresa falhando não
    // derruba as outras — cada uma tem seu próprio try/catch.
    if (cronSecretEnv && body.cron_secret === cronSecretEnv && !body.company_id) {
      const { data: configs } = await admin.from('marketing_ai_config').select('company_id, auto_daily_test_image').eq('auto_daily_test', true)
      let generated = 0, failed = 0
      for (const cfg of (configs ?? []) as { company_id: string; auto_daily_test_image: boolean | null }[]) {
        try {
          const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('id', cfg.company_id).maybeSingle()
          const company = companyRow as Company | null
          if (!company) continue
          if (!(await hasPaidAccess(admin, company.id))) continue // conta vitrine: cron não gasta IA
          await generateForCompany(admin, anthropicKey, company, 'organico', { bearer: '', isCron: true, cronSecret: cronSecretEnv, skipImage: cfg.auto_daily_test_image === false })
          generated++
          notifyMarketing(company.telegram_chat_id, company.id, 'AGENT_ACTION', {
            action: 'posts_created', count: 1, reason: 'Post de teste diário gerado',
          })
        } catch (e) { failed++; console.error('creative-generate cron falhou pra', cfg.company_id, e) }
      }
      return json({ ok: true, generated, failed })
    }

    const bearer = req.headers.get('Authorization') ?? ''
    if (!bearer) return json({ error: 'Unauthorized' }, 401)
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: bearer } } })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Unauthorized' }, 401)

    const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('user_id', user.id).maybeSingle()
    const company = companyRow as Company | null
    if (!company) return json({ error: 'Empresa não encontrada.' }, 404)
    // Tour avulso (dono, 30/11 (4)): qualquer conta com tour comprado (ou liberada à mão) gera o tour, mesmo sem a
    // mensalidade; o uso é pego no item-videos, antes de gastar com o vídeo. O resto continua exigindo o plano.
    if (body.action === 'tour_piece') {
      const st = await addonStatus(admin, company.id, 'tour', NEW_FLOW_FROM)
      if (st.blocked) return json({ error: 'Disponível no plano', code: 'plan_required' }, 402)
      if (!st.exempt && st.available < 1) return json({ error: ADDON_REQUIRED_MESSAGE.tour, code: 'addon_required', kind: 'tour' }, 402)
    } else {
      const noPlan = await requirePaidAccess(admin, company.id)
      if (noPlan) return noPlan
    }
    // Tudo daqui para baixo gasta IA, menos as opções do "Gerar agora" (só lê o catálogo).
    if (body.action !== 'make_now_options' && aiPausedDecision(aiPaused, 'manual') === 'refuse') return json(aiPausedBody(company.language), 503)

    // Botão manual "Planejar semana agora" (Calendário da Semana) — mesma
    // lógica do cron de domingo, só que na hora, pro dono testar/adiantar.
    // Memória do Agente de Conteúdo: a tela chama depois que o dono exclui
    // uma peça com motivo ou edita a legenda. Devolve as lições atuais.
    // Menu Tour virtual (2026-11-10): o dono confirmou a ORDEM das fotos (item-videos plan_tour sugere) e pede o tour
    // completo. Aqui: confere fotos/imóvel/estúdio ANTES de gastar, faz a legenda com as travas (runVideoSlot) e manda os
    // trechos pro item-videos (que confere o teto e paga). A peça nasce sem dia e vai pra Aprovações — nada sai sem o dono.
    if (body.action === 'tour_piece') {
      if (!cronSecretEnv) return json({ error: 'Configuração do servidor incompleta.' }, 503)
      if (await isVideoPaused(admin)) return json({ error: VIDEO_PAUSED_MESSAGE.pt, code: 'video_paused' }, 503)
      const item = typeof body.item_id === 'string' ? await getItem(admin, company.id, body.item_id) : null
      if (!item) return json({ error: 'Imóvel não encontrado.' }, 404)
      const { data: pb } = await admin.from('vertical_playbooks').select('config').eq('key', company.vertical_key ?? 'generico').eq('enabled', true).maybeSingle()
      const tcfg = tourCfgFrom(pb?.config), ocfg = tourOrderCfgFrom(pb?.config, tcfg)
      const blockMsg = ownerBlockMessage(item, { ...(await fetchItemCfg(admin, company.vertical_key ?? null)), minPhotos: 0 })
      if (blockMsg) return json({ error: blockMsg, code: 'item_unavailable' }, 400)
      const meta = ((item.meta?.photos ?? []) as { url: string; room?: string | null; room_conf?: number | null }[])
      const byUrl = new Map(meta.map(p => [p.url, p]))
      const order = Array.isArray(body.photos) ? (body.photos as unknown[]).map(String) : []
      if (order.length < 2 || order.length > ocfg.tour_max_photos || new Set(order).size !== order.length || order.some(u => !byUrl.has(u))) {
        return json({ error: `Escolha de 2 a ${ocfg.tour_max_photos} fotos diferentes deste imóvel.` }, 400)
      }
      let ready = false
      try { ready = await studioReady(admin) } catch { /* trata como fora do ar */ }
      if (!ready) return json({ error: 'O servidor de vídeo está fora do ar agora. Nada foi cobrado — tente de novo em alguns minutos.' }, 503)
      // Cômodo de cada foto pela nota já gravada (nunca o que a tela mandou) e as passagens pela ficha.
      // Abrir de fora com a 1ª foto, se o dono escolheu (só cômodos que a ficha permite; nunca o que a tela mandou como cômodo).
      const outsideFirst = body.outside_first === true
      const rooms = withOutsideFirst(order.map(u => roomOf(byUrl.get(u) as never, tcfg)), tcfg.opening_rooms, ocfg.opening_candidates, outsideFirst)
      // Imóvel inteiro, ZERO cortes (dono, 2026-11-11): todo trecho é uma caminhada até a foto seguinte. `cuts` é ignorado.
      const { passages } = tourSegments(rooms, tcfg.adjacent_rooms, tcfg.opening_rooms)
      // Fotos de ligação (dono, 2026-11-11): passagem em que a ligação NÃO aparece nas fotos só é gerada com o
      // "gerar mesmo assim" do dono — senão a IA de vídeo inventaria o caminho (regra 4).
      const links = await checkPassages(admin, anthropicKey, company.id, String(item.id), order)
      const unlinked = links.map((c, i) => ({ to: i + 1, missing: c.missing, block: blocks(c) })).filter(x => x.block)
      if (unlinked.length && body.confirm_unlinked !== true) {
        return json({ error: 'Falta foto de ligação em ' + unlinked.length + ' passagem(ns). Inclua a foto que falta ou confirme "gerar mesmo assim".', code: 'unlinked', unlinked: unlinked.map(u => ({ to: u.to, missing: u.missing })) }, 409)
      }
      const notes: string[] = []
      if (passages.some(p => p === 'walk' || p === 'walk_unconfirmed' || p === 'walk_in')) notes.push(PAIR_NOTICE)
      const unconfirmed = passages.filter(p => p === 'walk_unconfirmed').length
      if (unconfirmed) notes.push(`${unconfirmed} passagem(ns) entre ambientes que a ficha não confirma serem vizinhos — confira no vídeo se a câmera não mostrou parede, porta ou cômodo que não existe.`)
      if (unlinked.length) notes.push(`${unlinked.length} passagem(ns) sem foto de ligação — você pediu para gerar mesmo assim; confira no vídeo se a câmera não inventou parede, porta ou escada.`)
      if (passages.includes('walk_in')) notes.push('A câmera começa na foto real de fora e entra no imóvel pela abertura visível — confira no vídeo se nada foi inventado no caminho.')
      const job: SlotJob = { date: '', producer: 'item_video', name: 'Tour virtual', pillar: 'tour', purpose: 'Tour virtual completo pedido pelo dono', item_id: item.id, recipe: VIDEO_RECIPE, familia: 'tour', tema: 'tour' }
      const r = await runVideoSlot(admin, anthropicKey, company, job, cronSecretEnv, { photos: order, rooms, notes, outsideFirst, seen: order.map(u => roomOf(byUrl.get(u) as never, tcfg)) })
      if (!r.pieceId) return json({ error: r.error ?? 'Não consegui criar o tour.' }, 500)
      return json({ ok: !r.error, piece_id: r.pieceId, ...(r.error ? { error: r.error } : {}) }, r.error ? 502 : 200)
    }

    if (body.action === 'relearn') {
      const r = await relearn(admin, anthropicKey, company.id)
      return json({ ok: true, ...r })
    }

    // Opções do "Gerar agora": só tipos que funcionam hoje (mesmo filtro do make_now).
    if (body.action === 'make_now_options') {
      const [formats, itemCfg] = await Promise.all([
        fetchFormatCatalog(admin, company.vertical_key ?? 'generico', company.id),
        fetchItemCfg(admin, company.vertical_key ?? null),
      ])
      // Fase 4: mesma regra do servidor (fotos mínimas da ficha + disponível) — o que a tela oferece é o que o make_now aceita.
      const items = (await listPickableItems(admin, company.id, itemCfg, { newestFirst: true })).items.map(r => ({ id: r.id, title: r.title || 'Imóvel' }))
      // Agente de conteúdo só com FOTO (dono, 2026-11-11): vídeo do imóvel só pelo menu Tour virtual.
      const canMake = (f: typeof formats[number]) => f.status === 'live' && f.producer !== 'dm' && inWeeklyPlan(f.producer) && (f.producer === 'post' || !!f.recipe)
      const view = (f: typeof formats[number]) => ({ key: f.key, name: f.name, producer: f.producer, status: f.status, can_make: canMake(f), media: f.media ?? null, surface: f.surface ?? (f.producer === 'item_video' ? 'reels' : f.producer === 'dm' ? 'dm' : 'feed') })
      // formats = o que dá pra gerar agora; all = a lista inteira da ficha
      // (aba Formatos do Padrão visual mostra tudo, com o status de cada um).
      return json({ ok: true, formats: formats.filter(canMake).map(view), all: formats.map(view), items })
    }

    if (body.action === 'make_now') {
      const job = await makeNowJob(admin, company, String(body.format ?? ''), typeof body.item_id === 'string' ? body.item_id : null)
      if (typeof job === 'string') return json({ error: job }, 400)
      // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
      EdgeRuntime.waitUntil(runPlanSlot(admin, anthropicKey, company, job, Deno.env.get('CRON_SECRET') ?? ''))
      return json({ ok: true, accepted: true, format: job.format, item_id: job.item_id ?? null }, 202)
    }

    if (body.action === 'plan_week') {
      const result = await planWeekForCompany(admin, anthropicKey, company, { bearer, isCron: false })
      return json({ ok: true, ...result })
    }

    const kind = ['organico', 'stories', 'campanhas'].includes(String(body.kind)) ? String(body.kind) : 'organico'
    const seed = body.idea && typeof body.idea === 'object' ? body.idea as { title?: string; hook?: string; angle?: string; format?: string } : null
    // Botão "Gerar post de teste": o dono pode escolher um template específico
    // ou "random", sem isso (undefined), cai na rotação automática.
    const templateChoice = body.template ? String(body.template) : null

    const result = await generateForCompany(admin, anthropicKey, company, kind, {
      bearer, isCron: false, seed, ideaId: body.idea_id ? String(body.idea_id) : null, templateChoice, deck: body.deck === true,
    })
    return json({ ok: true, ...result })
  } catch (err) {
    console.error('creative-generate error:', err)
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}
