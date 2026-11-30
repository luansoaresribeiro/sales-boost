/**
 * strategy-generate — Agente de Estratégia / Hermes: lê o estado dos 9
 * domínios do Data Agent e decide a UMA tese estratégica principal da
 * empresa (nunca duas ao mesmo tempo — criar uma nova enquanto existe uma
 * ativa é um PIVÔ consciente, a antiga vira histórico via status:'paused').
 * Adaptado do framework "Hermes — Strategic Intelligence, Planning &
 * Decision Engine" (colado pelo dono 2026-09-21): diagnostica constraint +
 * oportunidade cruzando os domínios, escreve a tese no formato "porque
 * [evidência], acreditamos [hipótese]. por isso vamos [abordagem] por
 * [horizonte] pra alcançar [objetivo]", só ativa os componentes
 * necessários, define exclusões e condições de sucesso/fracasso.
 *
 * Fonte de verdade: a edge function `data-agent` (chamada aqui internamente
 * via cron_secret, nunca as tabelas brutas direto) — mesmo padrão que
 * hermes-proxy já usa pra consultar o Data Agent.
 *
 * GERAÇÃO EM 2 EXECUÇÕES SEPARADAS (2026-09-29) — o projeto está no plano
 * Free do Supabase: 150s de wall-clock por execução, incluindo trabalho em
 * segundo plano via EdgeRuntime.waitUntil (medido e confirmado: uma única
 * chamada de 4500 tokens à Claude já leva ~92s sozinha, e ainda assim saía
 * cortada — 2 tentativas na MESMA execução nunca caberiam em 150s). A
 * geração virou 2 passos, cada um sua própria execução HTTP (seu próprio
 * relógio de 150s):
 *   1. action='generate' cria a linha (status:'generating', nome
 *      provisório), devolve o id NA HORA, e dispara `runStep1` em segundo
 *      plano — só a tese/diagnóstico (menor, cabe com folga mesmo com 1
 *      retry). Ao terminar, grava esse pedaço (ainda 'generating') e chama
 *      o PRÓPRIO strategy-generate (action='continue') — uma execução
 *      nova, com relógio zerado.
 *   2. action='continue' (autenticada por cron_secret, chamada só por este
 *      arquivo) roda `runStep2` em segundo plano — funil/metas/orçamento/
 *      estimativas/campanha (a parte mais pesada; sem retry — ver
 *      callClaudeStep). Só aí grava status:'active' e pausa a estratégia
 *      principal antiga.
 * Nunca fica "gerando" pra sempre: se travar por mais de 10 min, tanto o
 * backend (próxima chamada de generate) quanto o frontend tratam como
 * 'failed'. Clique duplo devolve a geração já em andamento em vez de
 * duplicar.
 *
 * ARMADILHA DO verify_jwt (ver CLAUDE.md): esta function está deployada com
 * verify_jwt=true. A chamada interna 'continue' por isso PRECISA do header
 * `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>` além do cron_secret
 * no corpo — sem o header, o gateway barra com 401 antes do código rodar,
 * em silêncio (a 2ª etapa nunca aconteceria).
 *
 * `reanalyze` é o Strategy Health Check + Review (botão "Reavaliar",
 * monitoramento manual — sem cron automático nesta fase, pedido do dono):
 * relê o DELTA do Data Agent desde a última atualização da estratégia e
 * decide CONTINUE (não grava nada) ou REFINE/PIVOT/TERMINATE (grava UMA
 * recomendação em marketing_ai_strategy_log com decision_type). Regra do
 * produto (human-in-the-loop) sobrepõe o "Hermes decide" do framework
 * colado: aqui Hermes sempre só RECOMENDA — status fica 'proposed' até o
 * dono aprovar, nunca aplica sozinho. Não precisou da divisão em 2 passos
 * (resposta pequena, 900 tokens, sempre coube no tempo).
 *
 * TRAVA DE APROVAÇÃO (Fase 3, 2026-11-04): posicionamento, público e objetivos só mudam com o dono. O refresh automático
 * só mexe em plano de conteúdo + metas; PIVOT/TERMINATE automático gera uma PROPOSTA (status 'needs_review', metadados em
 * data_provenance.proposal) e a ativa continua rodando; `approve_proposal`/`discard_proposal` (JWT do dono) decidem.
 * Lógica pura em _shared/strategyLock.ts. "Pedir nova estratégia" (botão do dono) continua imediata: o clique É a aprovação.
 *
 * Interativo (generate/reanalyze/update_*) só: JWT do dono. 'continue' só:
 * cron_secret + Bearer de service role.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { answerContextBlock } from '../_shared/answerContext.ts'
import { fetchLearning, learningPromptBlock, learningHighlights } from '../_shared/learning.ts'
import { logAiCost, anthropicCostUsd, breakdownOf, cachedContent, totalTokens, type Usage } from '../_shared/aiCost.ts'
import { cleanBudgetText, fetchContentRules, fetchFormatCatalog, formatCatalogBlock, sanitizeContentPlan, type ContentPlan } from '../_shared/formatCatalog.ts'
import { hasFeatureAccess, requireFeatureAccess } from '../_shared/access.ts'
import { setupMissing } from '../_shared/setupReady.ts'
import { parseSSConfig, type SSConfig } from '../_shared/socialSelling.ts'
import { approvePatch, discardPatch, finishPlan, isPendingProposal, proposalOf, refreshPatch, repeatsDiscarded, type ProposalMeta } from '../_shared/strategyLock.ts'
import { claudeBody, textOf, MODEL_WRITE } from '../_shared/aiModels.ts'
import { aiPausedBody, aiPausedDecision, isAiPaused } from '../_shared/aiPaused.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
type SupaClient = ReturnType<typeof createClient>

// Mix semanal de formatos (estratégia → calendário). Validado por
// sanitizeContentPlan: só chaves do catálogo que funcionam hoje, máx. 14/semana.
// Vídeo: mínimo da ficha (content_rules.min_videos_per_week — decisão do dono
// 2026-10-14: "pelo menos uns 3 vídeos na semana, e a estratégia pode jogar
// pra cima"). O sanitizeContentPlan completa o mínimo se a IA pedir menos.
const weeklyMixRules = (minVideos: number, ss?: SSContext | null) => `- MIX DA SEMANA: escolha no CATÁLOGO DE FORMATOS quantas peças de cada formato entram por semana pra servir a tese (total entre 7 e 14 — o calendário faz 1-2 por dia). Só formatos que "funcionam hoje"; nada "em breve". ${minVideos > 0 ? `VÍDEO: coloque no mix pelo menos ${minVideos} vídeos por semana (diretriz interna do Sales Boost — pode pedir mais se a tese pedir; diga por quê). No texto da estratégia só diga quantos vídeos entram e como servem à tese: NUNCA chame de "mínimo" nem de "regra do setor" e NUNCA cite preço.` : 'Formatos de vídeo custam — use com moderação e diga por quê.'} Cada item diz qual objetivo da tese ele serve.${ss ? ' Todo item DEVE ter "pilar_ss" (uma chave da lista de PILARES de Social Selling); priorize os pilares ausentes/parciais e não deixe nenhum pilar ausente sem peça na semana. O mesmo formato pode repetir com pilares diferentes.' : ''}`
// Com Social Selling na ficha, cada item aponta o pilar que serve (chave da
// ficha, validada no sanitizeContentPlan); sem ficha, forma antiga.
const weeklyMixShape = (ss?: SSContext | null) => ss
  ? `[{"format":"chave do catálogo","per_week":1,"pilar_ss":"UMA chave de: ${ss.cfg.pillars.map(p => p.key).join(' | ')}","purpose":"qual parte da tese essa peça serve, 1 frase"}]`
  : '[{"format":"chave do catálogo","per_week":1,"pillar":"","purpose":"qual parte da tese essa peça serve, 1 frase"}]'
// Opções do sanitizeContentPlan: pilares da ficha + funil + nível no diagnóstico.
const planOpts = (ss: SSContext | null, funnel: unknown) => ({ ssKeys: ss?.cfg.pillars.map(p => p.key) ?? [], funnel, levels: ss?.levels ?? {} })

// Escopo do PRODUTO (pedido do dono 2026-10-19: "a estratégia precisa ser
// direcionada ao que a gente faz"). Vale pra todo setor — o que é de setor
// (formatos, pilares, CTAs) continua vindo da ficha. Atualizar quando o
// Sales Boost passar a executar algo novo (ex.: anúncio pago sair de "em breve").
const SCOPE_BLOCK = `

O QUE O SALES BOOST EXECUTA (a estratégia só planeja com isto — é o que o produto faz de verdade, sempre com aprovação do dono antes de ir ao público):
- Conteúdo no Instagram: posts, carrosséis, vídeos curtos (reels) e stories, só nos formatos do CATÁLOGO acima, criados sozinhos pelo calendário semanal que sai desta estratégia. Foto de item sempre real.
- Conversão no Instagram: "comente PALAVRA" com resposta automática na DM; respostas a comentários e DMs escritas pela IA e aprovadas pelo dono; quem demonstra interesse vira contato no funil de leads do Sales Boost (sem planilha nem registro manual).
- Aprendizado: lê as métricas reais do Instagram, faz o check-up semanal e a atualização mensal desta estratégia.
CUSTO INTERNO: o texto da estratégia é lido pelo cliente. NUNCA cite o custo interno do Sales Boost (preço por vídeo ou por imagem, teto mensal, "débito do teto", quanto o Sales Boost gasta). O orçamento fala só do que o dono informou.
O QUE O SALES BOOST NÃO EXECUTA HOJE: anúncio pago (em breve), WhatsApp, e-mail, site/SEO, Google, TikTok, CRM externo, ligação/videochamada, eventos.
REGRAS DE ESCOPO:
- Toda etapa do funil, formato, CTA, destino, meta e linha de orçamento usa só o que o Sales Boost executa. O destino de uma conversa é a DM do Instagram, que vira lead no Sales Boost; daí em diante o dono atende.
- O que está fora só aparece em "exclusões", dizendo por quê (ex.: "anúncio pago — em breve no Sales Boost; entra quando houver dado real de qual conteúdo gera conversa").
- Não planeje tarefa manual do dono que o Sales Boost já faz sozinho.`

// Opções que o Hermes recebe no prompt: só o que o Sales Boost move hoje. A
// validação na gravação continua aceitando a lista completa (GOAL_TYPES /
// COMPONENTS) pra estratégias antigas não quebrarem.
const PLANNED_GOAL_TYPES = ['lead_gen', 'instagram_growth', 'engagement', 'awareness']
const PLANNED_COMPONENTS = ['positioning', 'content', 'acquisition', 'conversion', 'competitive_response']

// Regras do plano tático (parte 2 e atualização mensal) que amarram funil,
// orçamento e vídeos ao que o Sales Boost executa.
const TACTICAL_SCOPE_RULES = `- Funil: cada etapa usa formato do catálogo, CTA no Instagram (comentário/DM/salvar/compartilhar) e destino dentro do Instagram/Sales Boost. Diga em "pillar" qual pilar de Social Selling a etapa fortalece.
- Orçamento: "allocation" só com o que o Sales Boost produz (conteúdo do calendário e vídeos curtos). Anúncio pago não entra no orçamento — está em breve no Sales Boost; se fizer sentido no futuro, cite só em "budget_reasoning". "paid_ads" fica null.
- Vídeo curto faz parte do mix da semana (mínimo abaixo) — não trate como opcional.
- Se o dono informou quanto gasta por mês pra conseguir clientes (gasto_aquisicao), use só essa faixa como ele disse (INFORMADO_PELO_DONO) ao falar de custo; nunca calcule retorno nem invente valor.`
function pillarsLine(plan: Partial<ContentPlan> | null): string {
  const p = plan?.pillars ?? []
  return p.length ? `\nComo a tese trabalha os pilares: ${p.map(x => `${x.name}: ${x.plan}`).join(' | ')}` : ''
}

const STALE_GENERATING_MS = 10 * 60 * 1000 // ponto 3: 'generating' há mais de 10min = tratado como 'failed'

interface Company {
  id: string; business_name: string; business_type: string | null; city: string | null; goal: string | null
  business_description: string | null; ideal_customer: string | null; business_stage: string | null
  main_challenges: string | null; website_summary: string | null; marketing_monthly_budget: number | null
  avg_ticket: number | null; vertical_key: string | null; playbook_answers: Record<string, unknown> | null
  telegram_chat_id: number | null; notification_prefs: Record<string, boolean> | null
  language?: string | null
}

const COMPANY_SELECT = 'id, business_name, business_type, city, goal, business_description, ideal_customer, business_stage, main_challenges, website_summary, marketing_monthly_budget, avg_ticket, vertical_key, playbook_answers, telegram_chat_id, notification_prefs, language'

// Custo (A.6, 2026-11-07): ANTES gravava US$ 0,15 FIXO com tokens_used 0 (estimativa, não custo). AGORA o custo real de cada
// chamada à Claude (tokens da resposta × preço em _shared/aiCost.ts) vai pra agent_performance em linhas próprias
// (agent_role 'estrategia_ia', task_key 'ai_text_strategy', uma por chamada — as 3 partes da geração rodam em execuções separadas).
// A linha 'estrategia' abaixo continua existindo SÓ como marcador da execução (o teto de chamadas automáticas por mês a conta),
// por isso fica com cost_usd 0 — somar as duas não conta o custo duas vezes.
interface CostCtx { admin: SupaClient; companyId: string; kind: string }

async function logStrategyCost(admin: SupaClient, companyId: string, kind: 'generate' | 'reanalyze' | 'refresh', success: boolean, errorMessage?: string, latencyMs = 0) {
  try {
    await admin.from('agent_performance').insert({
      company_id: companyId, agent_role: 'estrategia', task_key: `strategy_${kind}`,
      task_description: kind === 'generate' ? 'Geração de estratégia (Hermes)' : kind === 'reanalyze' ? 'Check-up semanal (Hermes)' : 'Atualização mensal do plano tático (Hermes)',
      success, error_message: errorMessage ? errorMessage.slice(0, 500) : null,
      cost_usd: 0, latency_ms: Math.round(latencyMs),   // marcador da execução; custo real: linhas 'estrategia_ia' (aiCost.ts)
    })
  } catch { /* nunca derruba o fluxo por causa do log de custo */ }
}

// Teto de custo (ajuste 4): quantas chamadas automaticas (cron) essa
// empresa ja teve no MES corrente -- cron_dispatch nao dispara mais se
// passar disso, protege contra reprocessamento em excesso/loop de erro.
// Nao se aplica a clique manual do dono (so ao caminho automatico).
const MAX_AUTO_CALLS_PER_MONTH = 10
async function autoCallsThisMonth(admin: SupaClient, companyId: string): Promise<number> {
  const monthStart = new Date(); monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0)
  const { count } = await admin.from('agent_performance').select('id', { count: 'exact', head: true })
    .eq('company_id', companyId).eq('agent_role', 'estrategia').gte('created_at', monthStart.toISOString())
  return count ?? 0
}

// Mesmo padrao de generate-posts/creative-generate -- avisa o dono (Telegram +
// aba Atividades, via log-bot-event) quando o Hermes decide algo sozinho que
// merece atencao. So chamado em PIVOT/TERMINATE (estrategia nova) -- REFINE/
// refresh de rotina sao silenciosos de proposito (ver ajuste do dono).
async function notifyStrategy(supabaseUrl: string, chatId: number | null, companyId: string, event: string, data?: Record<string, unknown>) {
  const secret = Deno.env.get('BOT_WEBHOOK_SECRET')
  try {
    await fetch(`${supabaseUrl}/functions/v1/log-bot-event`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: secret ?? '', bot_name: 'marketing', event_type: event, company_id: companyId, telegram_chat_id: chatId, data }),
    })
  } catch { /* nunca derruba o fluxo por causa de notificacao */ }
}

// Ficha de setor (vertical_playbooks) + respostas do onboarding da empresa,
// mescladas num bloco de texto pra injetar no prompt. Ficha vazia (caso
// 'generico', ou qualquer setor sem ficha configurada) + sem respostas =
// devolve '' = prompt fica idêntico ao de antes desta função existir. Nunca
// derruba a geração por causa de erro no banco de fichas (try/catch).
async function fetchPlaybookBlock(admin: SupaClient, verticalKey: string, playbookAnswers: Record<string, unknown> | null, companyId?: string): Promise<string> {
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
    // Onboarding v2: o que é fato, o que é "não sei" e o que falta (answerContext.ts).
    const ctx = await answerContextBlock(admin, companyId, c.onboarding_v2, playbookAnswers)
    if (ctx) parts.push(ctx)
    if (!parts.length) return ''
    return `\n\nFICHA DE SETOR — "${String(data?.name ?? verticalKey)}":\n${parts.join('\n\n')}`
  } catch { return '' }
}

// Social Selling (o centro do produto, docs/PRODUCT.md): os pilares vêm da
// ficha (onboarding_v2.social_selling) e o nível de cada um vem do
// diagnóstico grátis que esta empresa fez (diagnostics.social_selling, o mais
// recente ligado a ela). Sem ficha → bloco vazio e o prompt fica como antes.
interface SSContext { cfg: SSConfig; levels: Record<string, string>; block: string }
const LEVEL_LABEL: Record<string, string> = { forte: 'forte', parcial: 'parcial', ausente: 'ausente' }
async function fetchSocialSelling(admin: SupaClient, verticalKey: string, companyId: string): Promise<SSContext | null> {
  try {
    const [{ data: pb }, { data: diag }] = await Promise.all([
      admin.from('vertical_playbooks').select('config').eq('key', verticalKey).eq('enabled', true).maybeSingle(),
      admin.from('diagnostics').select('social_selling').eq('company_id', companyId).not('social_selling', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ])
    const cfg = parseSSConfig(((pb?.config ?? {}) as Record<string, Record<string, unknown>>).onboarding_v2?.social_selling)
    if (!cfg) return null
    // deno-lint-ignore no-explicit-any
    const ss = (diag?.social_selling ?? null) as any
    const levels: Record<string, string> = {}
    const lines = cfg.pillars.map(p => {
      const d = Array.isArray(ss?.pillars) ? ss.pillars.find((x: { key?: string }) => x?.key === p.key) : null
      if (d?.level && LEVEL_LABEL[d.level]) levels[p.key] = d.level
      const today = d ? ` — HOJE (diagnóstico, OBSERVADO): ${LEVEL_LABEL[d.level] ?? 'sem leitura'}${typeof d.count === 'number' && typeof ss.total === 'number' ? ` (${d.count} de ${ss.total} posts lidos)` : ''}${d.note ? `. ${d.note}` : ''}` : ''
      return `- ${p.key} (${p.name}): ${p.question} Por que importa: ${p.why}${today}`
    })
    const opp = ss?.opportunity?.gap ? `\nLacuna principal apontada no diagnóstico: ${ss.opportunity.gap}${ss.opportunity.shift ? ` Novo olhar: ${ss.opportunity.shift}` : ''}` : ''
    const block = `\n\nSOCIAL SELLING — o centro do Sales Boost: usar o Instagram pra criar confiança e abrir conversas comerciais, não só divulgar. Pergunta-guia: "quando um potencial cliente visita este perfil, o que encontra que o ajude a confiar, aprender e dar o próximo passo?"
PILARES (da ficha do setor):
${lines.join('\n')}${opp}
${ss ? 'Este cliente chegou pelo diagnóstico grátis: a estratégia CONTINUA esse diagnóstico — ataca primeiro os pilares ausentes/parciais.' : 'Ainda não há diagnóstico de Social Selling desta empresa: avalie os pilares pelo que os domínios mostram e diga isso.'}`
    return { cfg, levels, block }
  } catch { return null }
}

function withPillars(core: unknown, ss: SSContext | null): unknown {
  if (!core || typeof core !== 'object') return core
  const c = core as Record<string, unknown>
  return { ...c, pillars: resolvePillars(c.pillars, ss) }
}

// Liga a resposta da IA (pillars) aos pilares da ficha: só chaves que existem,
// nome da ficha e nível do diagnóstico (nunca o que a IA disser).
function resolvePillars(raw: unknown, ss: SSContext | null): Record<string, unknown>[] | undefined {
  if (!ss || !Array.isArray(raw)) return undefined
  const byKey = new Map(ss.cfg.pillars.map(p => [p.key, p]))
  return raw.map(x => (x ?? {}) as Record<string, unknown>)
    .filter(x => byKey.has(String(x.key)))
    .map(x => ({ key: String(x.key), name: byKey.get(String(x.key))!.name, level: ss.levels[String(x.key)] ?? null, today: x.today, plan: x.plan }))
}

function round1(n: number): string { return (Math.round(n * 10) / 10).toLocaleString('pt-BR') }
function fmtNum(n: number): string { return Math.round(n).toLocaleString('pt-BR') }

// Mesmo padrão de creative-generate's fetchRealStat — nunca inventa número.
async function fetchRealBaseline(admin: SupaClient, companyId: string): Promise<{ engagementPct: number | null; reach: number | null; followers: number | null; label: string } | null> {
  const { data } = await admin.from('instagram_performance_snapshots').select('followers, engagement_rate, reach').eq('company_id', companyId).order('captured_for', { ascending: false }).limit(1).maybeSingle()
  const d = data as { followers: number | null; engagement_rate: number | null; reach: number | null } | null
  if (!d) return null
  const parts: string[] = []
  if (d.engagement_rate != null && d.engagement_rate > 0) parts.push(`engajamento ${round1(d.engagement_rate)}%`)
  if (d.reach != null && d.reach > 0) parts.push(`alcance ${fmtNum(d.reach)}`)
  if (d.followers != null && d.followers > 0) parts.push(`${fmtNum(d.followers)} seguidores`)
  if (!parts.length) return null
  return { engagementPct: d.engagement_rate, reach: d.reach, followers: d.followers, label: parts.join(', ') }
}

// Chama a função data-agent internamente (cron_secret) — fonte de verdade
// dos 9 domínios, nunca re-consultamos as tabelas brutas aqui.
async function fetchDataAgentState(
  supabaseUrl: string, cronSecret: string, companyId: string, kind: 'state' | 'delta', since?: string,
): Promise<{ domains: Array<{ domain: string; summary: string; metrics: Record<string, unknown>; signals: unknown[] }> } | null> {
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/data-agent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, cron_secret: cronSecret, company_id: companyId, ...(since ? { since } : {}) }),
    })
    const data = await res.json()
    if (!res.ok || data.error) return null
    return data
  } catch { return null }
}

function formatDomains(state: { domains: Array<{ domain: string; summary: string; signals: unknown[] }> } | null): string {
  if (!state || !state.domains.length) return 'Data Agent ainda sem dado suficiente em nenhum domínio.'
  return state.domains.map(d => {
    const sigs = (d.signals as Array<{ key: string; evidence: string[]; business_relevance: string }>) ?? []
    const sigLines = sigs.length ? sigs.map(s => `    · [${s.business_relevance}] ${s.key}: ${s.evidence.join('; ')}`).join('\n') : '    (sem sinal real ainda)'
    return `- ${d.domain.toUpperCase()}: ${d.summary}\n${sigLines}`
  }).join('\n')
}

// callClaude "simples" — só pro reanalyze (900 tokens, nunca chegou perto
// do limite de tempo, não precisou da divisão em 2 passos).
async function callClaude(anthropicKey: string, prompt: string, maxTokens = 2400, cost?: CostCtx): Promise<string> {
  const t0 = Date.now()
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(claudeBody(MODEL_WRITE, { max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] })),
  })
  if (!res.ok) throw new Error(`Claude: ${await res.text()}`)
  const data = await res.json()
  if (cost) await recordCost(cost, data.usage, Date.now() - t0)
  return textOf(data).replace(/```(?:json)?\n?/g, '').trim()
}
function parseObj(raw: string): Record<string, unknown> {
  try { return JSON.parse(raw) } catch { /* */ }
  const m = raw.match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]) } catch { /* */ } }
  return {}
}

// callClaude "com etapa" — usado pelos passos 1 e 2 da geração. Ponto-chave
// (pedido explícito do dono): olha o stop_reason de verdade. Se vier
// 'max_tokens', a resposta foi CORTADA — repetir a MESMA chamada vai
// cortar de novo, então só tenta de novo com mais espaço (allowRetry+
// bumpedMaxTokens) ou desiste com motivo claro. JSON malformado SEM corte
// é outra causa (falha de formatação, não de tamanho) — aí sim vale
// repetir do mesmo tamanho. allowRetry=false (usado na parte 2, mais
// pesada) nunca tenta de novo, pra nunca arriscar estourar os 150s da
// execução dentro da qual está rodando.
const CALL_TIMEOUT_MS = 130_000
// Grava o custo REAL de 1 chamada (tokens da resposta da Anthropic). Nunca derruba a geração.
async function recordCost(c: CostCtx, usage: Usage | undefined, latencyMs: number): Promise<void> {
  const MODEL_ID = MODEL_WRITE
  await logAiCost(c.admin, { companyId: c.companyId, role: 'estrategia_ia', taskKey: 'ai_text_strategy', description: `Estratégia · ${c.kind} (texto da IA)`, tokens: totalTokens(breakdownOf(usage)), costUsd: anthropicCostUsd(MODEL_ID, usage), latencyMs, breakdown: breakdownOf(usage) })
}
async function callClaudeStep(
  anthropicKey: string, prompt: string, maxTokens: number,
  opts: { allowRetry: boolean; bumpedMaxTokens?: number; cost?: CostCtx; cachePrefix?: string }, label: string,
): Promise<{ ok: true; parsed: Record<string, unknown> } | { ok: false; reason: string }> {
  const attempt = async (tokens: number): Promise<{ text: string; stopReason: string } | null> => {
    try {
      const t0 = Date.now()
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', headers: { 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify(claudeBody(MODEL_WRITE, { max_tokens: tokens, messages: [{ role: 'user', content: cachedContent(prompt, opts.cachePrefix) }] })),
        // Teto por chamada abaixo dos 150s da execução (2026-11-03): antes, uma resposta lenta deixava a execução
        // morrer calada e a estratégia presa em 'generating' (Teste Zero). Agora vira 'failed' com motivo claro.
        signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      })
      if (!res.ok) { console.error(`callClaudeStep ${label}: Claude respondeu ${res.status}`); return null }
      const data = await res.json()
      if (opts.cost) await recordCost(opts.cost, data.usage, Date.now() - t0)   // cada tentativa paga conta (inclusive a repetida)
      const text = textOf(data).replace(/```(?:json)?\n?/g, '').trim()
      const stopReason = String(data.stop_reason ?? '')
      return { text, stopReason }
    } catch (e) { console.error(`callClaudeStep ${label}: erro de rede ou tempo esgotado:`, e); return null }
  }

  const first = await attempt(maxTokens)
  if (!first) return { ok: false, reason: `${label}: erro de rede/sobrecarga na chamada à Claude.` }

  if (first.stopReason === 'max_tokens') {
    console.error(`callClaudeStep ${label}: resposta CORTADA (stop_reason=max_tokens, ${maxTokens} tokens).`)
    if (!opts.allowRetry) return { ok: false, reason: `${label}: a resposta ficou grande demais pra esse limite — tente de novo.` }
    const bumped = await attempt(opts.bumpedMaxTokens ?? Math.round(maxTokens * 1.4))
    if (!bumped) return { ok: false, reason: `${label}: erro de rede/sobrecarga na nova tentativa.` }
    if (bumped.stopReason === 'max_tokens') return { ok: false, reason: `${label}: a resposta ficou grande demais mesmo com mais espaço — tente de novo.` }
    const parsed = parseObj(bumped.text)
    if (!Object.keys(parsed).length) return { ok: false, reason: `${label}: resposta não veio em JSON válido.` }
    return { ok: true, parsed }
  }

  const parsed = parseObj(first.text)
  if (Object.keys(parsed).length) return { ok: true, parsed }

  console.error(`callClaudeStep ${label}: JSON malformado (sem corte). Últimos 500 chars:`, first.text.slice(-500))
  if (!opts.allowRetry) return { ok: false, reason: `${label}: resposta não veio em JSON válido.` }
  const retry = await attempt(maxTokens)
  if (!retry) return { ok: false, reason: `${label}: erro de rede/sobrecarga na nova tentativa.` }
  if (retry.stopReason === 'max_tokens') return { ok: false, reason: `${label}: a resposta ficou grande demais na nova tentativa — tente de novo.` }
  const retryParsed = parseObj(retry.text)
  if (!Object.keys(retryParsed).length) return { ok: false, reason: `${label}: resposta não veio em JSON válido mesmo após nova tentativa.` }
  return { ok: true, parsed: retryParsed }
}

const GOAL_TYPES = ['lead_gen', 'sales', 'acquisition', 'awareness', 'instagram_growth', 'engagement', 'website_conversions', 'whatsapp', 'bookings', 'retention', 'other']
const COMPONENTS = ['positioning', 'offer', 'acquisition', 'content', 'conversion', 'customer_service', 'retention', 'reactivation', 'reputation', 'competitive_response', 'digital_infrastructure']

function businessPreamble(company: Company, cfg: { brand_voice?: string; target_audience?: string; content_pillars?: string[]; marketing_goals?: string }): string {
  // Idioma da conta (I2, 16/11): a estratégia e todo texto que o dono lê saem na língua da empresa (companies.language).
  const langRule = String(company.language ?? '').toLowerCase().startsWith('en')
    ? 'IMPORTANTE: escreva TODO o texto da resposta (títulos, objetivos, foco, público, justificativas, nomes de iniciativas) em INGLÊS — o dono e os clientes deste negócio falam inglês. As chaves do JSON continuam iguais.\n'
    : ''
  return `${langRule}Negócio: "${company.business_name}" (${company.business_type ?? 'tipo não informado'}) em ${company.city ?? 'Brasil'}.
O que o negócio faz: ${company.business_description ?? 'não informado'}.
Cliente ideal: ${company.ideal_customer ?? cfg.target_audience ?? 'não informado'}.
Fase do negócio: ${company.business_stage ?? 'não informada'}.
Maior desafio citado pelo dono: ${company.main_challenges ?? 'não informado'}.
Objetivo principal do dono: ${company.goal ?? cfg.marketing_goals ?? 'não informado'}.
Ticket médio: ${company.avg_ticket ? `R$ ${company.avg_ticket}` : 'não informado'}.
Orçamento de marketing mensal informado pelo dono: ${company.marketing_monthly_budget ? `R$ ${company.marketing_monthly_budget}` : 'não informado'}.
${company.website_summary ? `Resumo real do site (lido pela IA): ${company.website_summary}` : 'Site ainda não foi lido/resumido.'}`
}

function goalsWithBaselineFrom(rawGoals: unknown, baseline: { engagementPct: number | null; reach: number | null; followers: number | null } | null): Record<string, unknown>[] {
  const goals = (Array.isArray(rawGoals) ? rawGoals : []) as Record<string, unknown>[]
  return goals.slice(0, 3).map(g => {
    const goalType = GOAL_TYPES.includes(String(g.goal_type)) ? String(g.goal_type) : 'other'
    let baselineValue: number | null = null
    let baselineVerified = false
    if (baseline && (goalType === 'instagram_growth' || goalType === 'engagement' || goalType === 'awareness')) {
      if (goalType === 'engagement' && baseline.engagementPct != null) { baselineValue = baseline.engagementPct; baselineVerified = true }
      else if (baseline.followers != null) { baselineValue = baseline.followers; baselineVerified = true }
      else if (baseline.reach != null) { baselineValue = baseline.reach; baselineVerified = true }
    }
    return {
      name: String(g.name ?? '').slice(0, 200) || 'Meta', goal_type: goalType,
      baseline_value: baselineValue, baseline_verified: baselineVerified,
      target_value: typeof g.target_value === 'number' ? g.target_value : null,
      period: g.period ? String(g.period) : null,
      deadline: g.deadline ? String(g.deadline) : null,
      priority: ['high', 'medium', 'low'].includes(String(g.priority)) ? String(g.priority) : 'medium',
      data_source: g.data_source ? String(g.data_source) : null,
      measurement_method: g.measurement_method ? String(g.measurement_method) : null,
    }
  })
}

// ── PASSO 1 (execução do 'generate') — diagnóstico + tese. Roda em segundo
// plano via EdgeRuntime.waitUntil; ao terminar, grava o pedaço (ainda
// 'generating') e dispara o PRÓPRIO strategy-generate (action='continue')
// como uma execução nova, com relógio de 150s zerado, pro passo 2.
async function runStep1(
  admin: SupaClient, supabaseUrl: string, cronSecret: string, anthropicKey: string,
  company: Company, kind: 'main' | 'initiative', parentStrategyId: string | null, strategyId: string,
): Promise<void> {
  const markFailed = async (reason: string) => {
    console.error(`strategy-generate step1[${strategyId}]: FALHOU — ${reason}`)
    await admin.from('marketing_ai_strategies').update({ status: 'failed', reasoning: reason, updated_at: new Date().toISOString() }).eq('id', strategyId)
    await logStrategyCost(admin, company.id, 'generate', false, reason)
  }
  try {
    const t0 = Date.now()
    const lap = (label: string) => console.log(`TIMING strategy-generate step1[${strategyId}]: ${label} = ${Date.now() - t0}ms`)

    const [{ data: cfgRow }, dataAgentState, baseline, playbookBlock, formats, ss] = await Promise.all([
      admin.from('marketing_ai_config').select('brand_voice, target_audience, content_pillars, marketing_goals').eq('company_id', company.id).maybeSingle(),
      fetchDataAgentState(supabaseUrl, cronSecret, company.id, 'state'),
      fetchRealBaseline(admin, company.id),
      fetchPlaybookBlock(admin, company.vertical_key ?? 'generico', company.playbook_answers, company.id),
      fetchFormatCatalog(admin, company.vertical_key ?? 'generico', company.id),
      fetchSocialSelling(admin, company.vertical_key ?? 'generico', company.id),
    ])
    lap('data-agent + baseline + playbook + formatos (paralelo)')
    const cfg = (cfgRow ?? {}) as { brand_voice?: string; target_audience?: string; content_pillars?: string[]; marketing_goals?: string }

    let parentContext = ''
    if (kind === 'initiative' && parentStrategyId) {
      const { data: parent } = await admin.from('marketing_ai_strategies').select('name, primary_business_objective, strategic_focus, thesis').eq('id', parentStrategyId).maybeSingle()
      if (parent) parentContext = `\nEssa é uma INICIATIVA dentro da estratégia principal "${parent.name}" (tese: ${parent.thesis ?? parent.strategic_focus ?? '—'}) — a iniciativa precisa servir essa tese, não competir com ela.`
    }

    const prompt = `Você é Hermes, o motor de inteligência estratégica e decisão do Sales Boost — não um gerador de conteúdo, não um gestor de anúncios: você decide em QUE o negócio deve focar agora, por quê, por quanto tempo, e o que NÃO fazer.

Sua fonte de verdade são os 9 domínios do Data Agent (Business/Customer/Market/Competition/Digital/Content/History/Resources/Performance). Não analise os domínios isolados — procure relações entre eles antes de decidir (ex: concorrente compete por preço + cliente reclama de preço + negócio tem margem melhor em serviço premium + histórico mostra que desconto atraiu cliente ruim + performance mostra que cliente premium tem LTV maior ⇒ a resposta não é baixar preço, é reposicionar por valor).

${businessPreamble(company, cfg)}${playbookBlock}${formatCatalogBlock(formats)}${SCOPE_BLOCK}${ss?.block ?? ''}
${parentContext}

ESTADO ATUAL DOS 9 DOMÍNIOS (Data Agent):
${formatDomains(dataAgentState)}
${baseline ? `\nDADO REAL de performance atual (NÃO invente outro número — use exatamente este quando relevante): ${baseline.label}.` : '\nAinda não há dado real de performance coletado — trate qualquer número de baseline como DESCONHECIDO, nunca assuma 0 nem invente um valor.'}

Esta é a PARTE 1 de 2 (diagnóstico + tese). A parte 2 (funil/metas/orçamento) vem depois, com a sua tese como base — não tente incluir funil/metas/orçamento aqui.

REGRAS CRÍTICAS:
- NUNCA invente taxa de conversão, CPC, CPM, CAC, ROAS ou qualquer métrica histórica que não foi te dada acima. Quando precisar supor algo, rotule dentro do texto (reasoning/assumptions) com um destes níveis de confiança: VERIFICADO (veio de dado real acima), INFORMADO_PELO_DONO, OBSERVADO (sinal do Data Agent), ESTIMADO, INFERIDO, ou DESCONHECIDO — nunca apresente estimativa como fato.
- Diagnostique a RESTRIÇÃO PRINCIPAL primeiro (o que está travando o crescimento agora — não assuma automaticamente que é "falta de conteúdo" ou "falta de anúncio"; pode ser posicionamento fraco, oferta fraca, conversão fraca, confiança fraca, etc.) e a OPORTUNIDADE ESTRATÉGICA (a coisa de maior impacto que o Sales Boost consegue realmente influenciar agora, com o que ele executa).${ss ? '\n- A tese é uma tese de SOCIAL SELLING: diga quais pilares ela fortalece primeiro e por quê (comece pelos ausentes/parciais do diagnóstico).' : ''}
- A TESE precisa seguir o formato: "Porque [evidência], acreditamos [hipótese]. Por isso, vamos [abordagem] por [horizonte] pra alcançar [objetivo]." — baseada em evidência real acima, nunca genérica.
- Só ative os COMPONENTES necessários pra essa tese: ${PLANNED_COMPONENTS.join(', ')}.
- Defina EXCLUSÕES explícitas — o que o Sales Boost NÃO vai fazer agora e por quê (evita diluição estratégica).
- Cadência de revisão: campanha/tática rápida = "semanal"; estratégia ampla = "2-4 semanas".
- Horizonte: normalmente 1-6 meses — escolha com base no tipo de negócio/ciclo de venda, nunca um número fixo padrão; justifique.
- Seja específico ao negócio — nunca genérico ("poste mais", "use hashtags") sem conectar ao que foi dito sobre esse negócio específico.
- LINHA CENTRAL DE CONTEÚDO: a partir do CATÁLOGO DE FORMATOS acima, decida a linha de conteúdo que carrega a tese e escolha 2-4 formatos-âncora (só chaves do catálogo; prefira os que "funcionam hoje").

Retorne APENAS um JSON:
{
  "name": "nome curto da estratégia",
  "content_core": {"central_line": "1-2 frases: a linha central de conteúdo que sustenta a tese", "hero_formats": ["chave do catálogo", "..."], "why": "por que esses formatos, 1-2 frases simples"${ss ? `, "pillars": [{"key": "chave do pilar", "today": "como o pilar está hoje, 1 frase curta", "plan": "o que esta estratégia faz por ele, com formatos do catálogo, 1 frase"}]` : ''}},
  "thesis": "Porque [evidência], acreditamos [hipótese]. Por isso, vamos [abordagem] por [horizonte] pra alcançar [objetivo].",
  "primary_constraint": "a restrição principal que trava o crescimento agora, com a evidência",
  "strategic_opportunity": "a oportunidade de maior impacto que dá pra perseguir agora",
  "primary_business_objective": "",
  "primary_marketing_objective": "",
  "strategic_focus": "1 frase",
  "horizon": "ex: 90 dias",
  "review_cadence": "semanal|2-4 semanas",
  "reasoning": "por que essa estratégia, 2-4 frases, linguagem simples pra dono não-especialista",
  "assumptions": ["...", "..."],
  "constraints": ["...", "..."],
  "exclusions": ["o que não vamos fazer agora, e por quê", "..."],
  "active_components": ["só os necessários, escolha dentre: ${PLANNED_COMPONENTS.join('|')}"],
  "success_conditions": "que evidência mostraria que está funcionando",
  "failure_conditions": "que evidência mostraria que não está funcionando"
}`
    lap(`prompt 1 montado, ${prompt.length} chars`)

    // 2200/3200 cortava a resposta depois que a parte 1 passou a trazer os
    // pilares de Social Selling (teste real Tespon 2026-10-21: cortou nas duas
    // tentativas). 3600 cabe com folga; a nova tentativa (4200) só roda se cortar.
    const r1 = await callClaudeStep(anthropicKey, prompt, 3600, { allowRetry: true, bumpedMaxTokens: 4200, cost: { admin, companyId: company.id, kind: 'generate · parte 1' } }, 'Parte 1 (tese)')
    lap(`parte 1 concluída, ok=${r1.ok}`)
    if (!r1.ok) { await markFailed(r1.reason); return }
    const parsed1 = r1.parsed
    if (!parsed1.name || !parsed1.thesis) { await markFailed('Parte 1: resposta sem nome/tese mesmo com JSON válido.'); return }

    const activeComponents = (Array.isArray(parsed1.active_components) ? parsed1.active_components : []).filter((c: unknown) => COMPONENTS.includes(String(c)))

    await admin.from('marketing_ai_strategies').update({
      name: String(parsed1.name),
      thesis: String(parsed1.thesis),
      primary_constraint: parsed1.primary_constraint ? String(parsed1.primary_constraint) : null,
      strategic_opportunity: parsed1.strategic_opportunity ? String(parsed1.strategic_opportunity) : null,
      primary_business_objective: parsed1.primary_business_objective ? String(parsed1.primary_business_objective) : null,
      primary_marketing_objective: parsed1.primary_marketing_objective ? String(parsed1.primary_marketing_objective) : null,
      strategic_focus: parsed1.strategic_focus ? String(parsed1.strategic_focus) : null,
      horizon: parsed1.horizon ? String(parsed1.horizon) : null,
      review_cadence: parsed1.review_cadence ? String(parsed1.review_cadence) : null,
      reasoning: parsed1.reasoning ? String(parsed1.reasoning) : null,
      assumptions: Array.isArray(parsed1.assumptions) ? parsed1.assumptions : [],
      constraints: Array.isArray(parsed1.constraints) ? parsed1.constraints : [],
      exclusions: Array.isArray(parsed1.exclusions) ? parsed1.exclusions : [],
      active_components: activeComponents,
      success_conditions: parsed1.success_conditions ? String(parsed1.success_conditions) : null,
      failure_conditions: parsed1.failure_conditions ? String(parsed1.failure_conditions) : null,
      content_plan: sanitizeContentPlan(withPillars(parsed1.content_core, ss), formats),
      // status continua 'generating' de propósito — só a parte 2 põe 'active'.
      updated_at: new Date().toISOString(),
    }).eq('id', strategyId)
    lap('parte 1 gravada')

    // Proposta de pivô automático (Fase 3): se o dono já descartou uma proposta com ESTA mesma tese, não propõe de novo —
    // só registra no log e para aqui (poupa os passos 2 e 3). A estratégia ativa nunca foi tocada.
    const { data: provRow } = await admin.from('marketing_ai_strategies').select('data_provenance').eq('id', strategyId).maybeSingle()
    const prop = proposalOf(provRow?.data_provenance as Record<string, unknown> | null)
    if (prop) {
      const { data: pastRows } = await admin.from('marketing_ai_strategies').select('thesis, data_provenance').eq('company_id', company.id).eq('kind', 'main').eq('status', 'paused').neq('id', strategyId).order('updated_at', { ascending: false }).limit(30)
      if (repeatsDiscarded(parsed1.thesis, (pastRows ?? []) as { thesis: string | null; data_provenance: Record<string, unknown> | null }[])) {
        await admin.from('marketing_ai_strategies').update(discardPatch(provRow?.data_provenance as Record<string, unknown> | null, 'system', new Date().toISOString())).eq('id', strategyId)
        await closeProposalLog(admin, company.id, prop, 'dismissed', prop.reason || 'Mudança sugerida pelo check-up', 'não propus de novo: é a mesma tese que você já descartou')
        await logStrategyCost(admin, company.id, 'generate', true)
        lap('proposta repetida de uma descartada — parou')
        return
      }
    }

    let fired = false
    try {
      // Function deployada com --no-verify-jwt (ver CLAUDE.md) -- so o
      // cron_secret no corpo ja basta, sem precisar de Bearer nenhum.
      const res = await fetch(`${supabaseUrl}/functions/v1/strategy-generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'continue', strategy_id: strategyId, cron_secret: cronSecret }),
      })
      fired = res.ok
      if (!fired) console.error(`strategy-generate step1[${strategyId}]: 'continue' respondeu HTTP ${res.status}`)
    } catch (e) {
      console.error(`strategy-generate step1[${strategyId}]: falha ao disparar 'continue':`, e)
    }
    lap(`continue disparado, ok=${fired}`)
    if (!fired) await markFailed('Não consegui continuar a geração (falha ao disparar a 2ª etapa) — tente de novo.')
  } catch (e) {
    await markFailed(e instanceof Error ? e.message : String(e))
  }
}

// ── PASSO 2 (execução do 'continue') — mix da semana + funil. Execução própria, relógio de 150s zerado.
// Divisão em 2 (2026-11-03): numa empresa nova (Teste Zero) a parte 2 antiga — mix + funil + metas + orçamento +
// estimativas + campanha numa chamada só de 5000 tokens — cortou por tamanho num dia e no outro passou dos 150s e
// morreu calada (estratégia presa em 'generating'). Agora: passo 2 = mix + funil; passo 3 ('continue', step=3) =
// metas + orçamento + estimativas + campanha, cada um com o seu relógio. Sem retry (allowRetry:false).
type StepCtx = { company: Company; baseline: Awaited<ReturnType<typeof fetchRealBaseline>>; formats: Awaited<ReturnType<typeof fetchFormatCatalog>>; ss: SSContext | null; rules: Awaited<ReturnType<typeof fetchContentRules>>; header: string; stable: string }
async function tacticalCtx(admin: SupaClient, supabaseUrl: string, cronSecret: string, row: Record<string, unknown>): Promise<StepCtx | null> {
  const companyId = String(row.company_id)
  const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('id', companyId).maybeSingle()
  const company = companyRow as Company | null
  if (!company) return null
  const [dataAgentState, baseline, playbookBlock, formats, ss] = await Promise.all([
    fetchDataAgentState(supabaseUrl, cronSecret, companyId, 'state'),
    fetchRealBaseline(admin, companyId),
    fetchPlaybookBlock(admin, company.vertical_key ?? 'generico', company.playbook_answers, company.id),
    fetchFormatCatalog(admin, company.vertical_key ?? 'generico', companyId),
    fetchSocialSelling(admin, company.vertical_key ?? 'generico', companyId),
  ])
  const rules = await fetchContentRules(admin, company.vertical_key ?? 'generico')
  const prevPlan = (row.content_plan ?? null) as Partial<ContentPlan> | null
  // `stable` = começo que se repete igual nas partes 2 e 3 (passo 3 da economia de custos: reaproveitado pela Anthropic).
  // header = stable + o resto, exatamente o mesmo texto de antes.
  const stable = `Você é Hermes, continuando o plano tático de uma estratégia cuja tese já foi decidida (parte 1, já gravada) — não questione a tese, só desdobre em plano tático.

${businessPreamble(company, {})}${playbookBlock}${formatCatalogBlock(formats)}${SCOPE_BLOCK}${ss?.block ?? ''}

TESE JÁ DECIDIDA:
Nome: ${row.name}
Tese: ${row.thesis}
Restrição principal: ${row.primary_constraint ?? '—'}
Oportunidade estratégica: ${row.strategic_opportunity ?? '—'}
Objetivo: ${row.primary_business_objective ?? row.primary_marketing_objective ?? '—'}
Foco estratégico: ${row.strategic_focus ?? '—'}
Componentes ativos: ${Array.isArray(row.active_components) ? (row.active_components as string[]).join(', ') : '—'}
Horizonte: ${row.horizon ?? '—'}
`
  const header = `${stable}Linha central de conteúdo: ${prevPlan?.central_line || '—'}${prevPlan?.hero_formats?.length ? ` (formatos-âncora: ${prevPlan.hero_formats.map(h => h.key).join(', ')})` : ''}${pillarsLine(prevPlan)}

ESTADO ATUAL DOS 9 DOMÍNIOS (Data Agent):
${formatDomains(dataAgentState)}
${baseline ? `\nDADO REAL de performance atual (NÃO invente outro número — use exatamente este quando relevante): ${baseline.label}.` : '\nAinda não há dado real de performance coletado — trate qualquer número de baseline como DESCONHECIDO, nunca assuma 0 nem invente um valor.'}`
  return { company, baseline, formats, ss, rules, header, stable }
}

async function runStep2(admin: SupaClient, supabaseUrl: string, cronSecret: string, anthropicKey: string, row: Record<string, unknown>): Promise<void> {
  const strategyId = String(row.id)
  const companyId = String(row.company_id)
  const markFailed = async (reason: string) => {
    console.error(`strategy-generate step2[${strategyId}]: FALHOU — ${reason}`)
    await admin.from('marketing_ai_strategies').update({ status: 'failed', reasoning: reason, updated_at: new Date().toISOString() }).eq('id', strategyId)
    await logStrategyCost(admin, companyId, 'generate', false, reason)
  }
  try {
    const t0 = Date.now()
    const lap = (label: string) => console.log(`TIMING strategy-generate step2[${strategyId}]: ${label} = ${Date.now() - t0}ms`)
    const ctx = await tacticalCtx(admin, supabaseUrl, cronSecret, row)
    if (!ctx) { await markFailed('Empresa não encontrada na 2ª etapa.'); return }
    lap('contexto (2a etapa)')
    const prevPlan = (row.content_plan ?? null) as Partial<ContentPlan> | null

    const prompt = `${ctx.header}

Esta é a PARTE 2 de 3: só o MIX DA SEMANA e o FUNIL. Metas, orçamento e estimativas vêm na parte 3 — não inclua aqui.

REGRAS CRÍTICAS:
- NUNCA invente taxa de conversão, CPC, CPM, CAC, ROAS ou qualquer métrica histórica que não foi te dada acima.
${TACTICAL_SCOPE_RULES}
- Seja específico ao negócio e à tese acima — nunca genérico. Frases curtas.
${weeklyMixRules(ctx.rules.minVideosPerWeek, ctx.ss)}

Retorne APENAS um JSON:
{
  "weekly_mix": ${weeklyMixShape(ctx.ss)},
  "funnel_plan": [{"stage":"awareness|consideration|conversion|retention","pillar":"chave do pilar de Social Selling que esta etapa fortalece (se houver)","objective":"","audience":"","message":"","format":"","cta":"","destination":"","metric":"","dependencies":"","horizon":""}]
}`
    lap(`prompt 2 montado, ${prompt.length} chars`)
    const r2 = await callClaudeStep(anthropicKey, prompt, 3000, { allowRetry: false, cost: { admin, companyId, kind: 'generate · parte 2' }, cachePrefix: ctx.stable }, 'Parte 2 (mix e funil)')
    lap(`parte 2 concluída, ok=${r2.ok}`)
    if (!r2.ok) { await markFailed(r2.reason); return }
    const funnel = Array.isArray(r2.parsed.funnel_plan) ? r2.parsed.funnel_plan : []
    await admin.from('marketing_ai_strategies').update({
      funnel_plan: funnel,
      content_plan: sanitizeContentPlan({ weekly_mix: r2.parsed.weekly_mix }, ctx.formats, prevPlan, ctx.rules.minVideosPerWeek, planOpts(ctx.ss, funnel)) ?? prevPlan,
      // status continua 'generating' — só a parte 3 põe 'active'.
      updated_at: new Date().toISOString(),
    }).eq('id', strategyId)
    lap('parte 2 gravada')

    let fired = false
    try {
      const res = await fetch(`${supabaseUrl}/functions/v1/strategy-generate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'continue', step: 3, strategy_id: strategyId, cron_secret: cronSecret }),
      })
      fired = res.ok
      await res.body?.cancel()
      if (!fired) console.error(`strategy-generate step2[${strategyId}]: 'continue' (passo 3) respondeu HTTP ${res.status}`)
    } catch (e) { console.error(`strategy-generate step2[${strategyId}]: falha ao disparar o passo 3:`, e) }
    lap(`passo 3 disparado, ok=${fired}`)
    if (!fired) await markFailed('Não consegui continuar a geração (falha ao disparar a 3ª etapa) — tente de novo.')
  } catch (e) {
    await markFailed(e instanceof Error ? e.message : String(e))
  }
}

async function createCampaignDraft(admin: SupaClient, companyId: string, draft: { name?: string; goal?: string }, budget?: { paid_ads?: number | null }): Promise<void> {
  if (!draft?.name) return
  await admin.from('marketing_ai_campaigns').insert({
    company_id: companyId, name: String(draft.name).slice(0, 200), goal: draft.goal ? String(draft.goal) : null,
    budget: budget?.paid_ads ?? null, status: 'planned',
  })
}

// ── PASSO 3 (execução do 'continue', step=3) — metas, orçamento, estimativas e rascunho de campanha; ativa a
// estratégia e pede o calendário do resto da semana. Relógio de 150s próprio.
async function runStep3(admin: SupaClient, supabaseUrl: string, cronSecret: string, anthropicKey: string, row: Record<string, unknown>): Promise<void> {
  const strategyId = String(row.id)
  const companyId = String(row.company_id)
  const markFailed = async (reason: string) => {
    console.error(`strategy-generate step3[${strategyId}]: FALHOU — ${reason}`)
    await admin.from('marketing_ai_strategies').update({ status: 'failed', reasoning: reason, updated_at: new Date().toISOString() }).eq('id', strategyId)
    await logStrategyCost(admin, companyId, 'generate', false, reason)
  }
  try {
    const t0 = Date.now()
    const lap = (label: string) => console.log(`TIMING strategy-generate step3[${strategyId}]: ${label} = ${Date.now() - t0}ms`)
    const ctx = await tacticalCtx(admin, supabaseUrl, cronSecret, row)
    if (!ctx) { await markFailed('Empresa não encontrada na 3ª etapa.'); return }
    const { company, baseline } = ctx
    const funnel = Array.isArray(row.funnel_plan) ? row.funnel_plan as { stage?: string; objective?: string; metric?: string }[] : []
    const funnelLine = funnel.length ? funnel.map(f => `${f.stage ?? '?'}: ${f.objective ?? ''} (métrica: ${f.metric ?? '—'})`).join(' | ') : '—'

    const prompt = `${ctx.header}

FUNIL JÁ DEFINIDO (parte 2): ${funnelLine}

Esta é a PARTE 3 de 3: metas, orçamento, estimativas e rascunho de campanha. Não repita o funil nem o mix.

REGRAS CRÍTICAS:
- NUNCA invente taxa de conversão, CPC, CPM, CAC, ROAS ou qualquer métrica histórica que não foi te dada acima.
- NUNCA garanta um resultado. Use faixas/estimativas com a incerteza explícita.
- Metas: no máximo 3, "goal_type" sendo um destes: ${PLANNED_GOAL_TYPES.join('|')}. NÃO preencha baseline — isso é calculado à parte com dado real.
- Orçamento: só proponha valores SE o dono já informou orçamento mensal (${company.marketing_monthly_budget ? `informou: R$ ${company.marketing_monthly_budget}` : 'não informou'}); caso contrário, campos null e explique em "budget_reasoning" que falta essa informação.
${TACTICAL_SCOPE_RULES}
- Frases curtas e específicas ao negócio.

Retorne APENAS um JSON:
{
  "goals": [{"name":"","goal_type":"","target_value":null,"period":"daily|weekly|monthly|custom","deadline":null,"priority":"high|medium|low","data_source":"","measurement_method":""}],
  "budget": {"total":null,"currency":"BRL","period":"monthly","paid_ads":null,"organic":null,"creative":null,"other":null,"is_flexible":true,"allocation":[{"channel":"","amount":null,"reason":""}],"budget_reasoning":""},
  "estimates": {"time_to_signals":"","time_to_progress":"","time_to_target":"","confidence":"high|medium|low","risks":"","feasibility_status":"supports_plan|needs_more_data|needs_adjustment|significant_constraints","feasibility_reasoning":""},
  "campaign_draft": {"name":"","goal":""}
}`
    lap(`prompt 3 montado, ${prompt.length} chars`)
    const r3 = await callClaudeStep(anthropicKey, prompt, 2600, { allowRetry: false, cost: { admin, companyId, kind: 'generate · parte 3' }, cachePrefix: ctx.stable }, 'Parte 3 (metas e orçamento)')
    lap(`parte 3 concluída, ok=${r3.ok}`)
    if (!r3.ok) { await markFailed(r3.reason); return }
    const parsed3 = r3.parsed
    const goals = goalsWithBaselineFrom(parsed3.goals, baseline)

    // Fase 3: proposta de pivô automático NÃO ativa nada — fica 'needs_review' esperando o dono; a ativa segue rodando.
    // Geração pedida pelo dono (botão) ou 1ª estratégia: ativa como sempre.
    const fin = finishPlan(row as { kind?: string; data_provenance?: Record<string, unknown> | null })
    if (fin.pausePrevious) {
      // Só agora, com a geração inteira completa, pausa a antiga — se qualquer etapa tivesse falhado, a empresa
      // continuaria com a estratégia anterior ativa em vez de ficar sem nenhuma.
      await admin.from('marketing_ai_strategies').update({ status: 'paused', updated_at: new Date().toISOString() })
        .eq('company_id', companyId).eq('kind', 'main').eq('status', 'active').neq('id', strategyId)
    }
    if (fin.supersedeProposals) {
      // O dono pediu uma estratégia nova: propostas automáticas ainda abertas perdem o sentido (não apaga, só arquiva).
      const { data: open } = await admin.from('marketing_ai_strategies').select('id, status, data_provenance').eq('company_id', companyId).eq('kind', 'main').eq('status', 'needs_review').neq('id', strategyId)
      for (const o of (open ?? []) as { id: string; status: string; data_provenance: Record<string, unknown> | null }[]) {
        if (isPendingProposal(o)) await admin.from('marketing_ai_strategies').update(discardPatch(o.data_provenance, 'system', new Date().toISOString())).eq('id', o.id)
      }
    }

    const prevProv = (row.data_provenance && typeof row.data_provenance === 'object' ? row.data_provenance : {}) as Record<string, unknown>
    const prevProposal = proposalOf(prevProv)
    await admin.from('marketing_ai_strategies').update({
      budget: parsed3.budget && typeof parsed3.budget === 'object' ? cleanBudgetText(parsed3.budget) : {},
      estimates: parsed3.estimates && typeof parsed3.estimates === 'object' ? parsed3.estimates : {},
      data_provenance: {
        ...prevProv,
        baseline_source: baseline ? 'instagram_performance_snapshots' : 'nenhum dado real ainda — metas sem baseline verificado', source: 'data-agent',
        // O rascunho de campanha só nasce se o dono aprovar a proposta.
        ...(prevProposal ? { proposal: { ...prevProposal, campaign_draft: (parsed3.campaign_draft as { name?: string; goal?: string } | undefined) ?? null } } : {}),
      },
      status: fin.status,
      updated_at: new Date().toISOString(),
    }).eq('id', strategyId)
    lap(`parte 3 gravada, status=${fin.status}`)
    await logStrategyCost(admin, companyId, 'generate', true)
    // Proposta pronta de verdade → só agora avisa o dono (Telegram/Atividades).
    if (fin.status === 'needs_review' && prevProposal) {
      const prefs = company.notification_prefs ?? {}
      if (prefs.strategy !== false) await notifyStrategy(supabaseUrl, company.telegram_chat_id, companyId, 'STRATEGY_PIVOT', { proposal: true, decision: prevProposal.decision, reason: prevProposal.reason, reasoning: prevProposal.reasoning })
    }

    if (goals.length) {
      await admin.from('marketing_ai_strategy_goals').insert(goals.map(g => ({ ...g, strategy_id: strategyId })))
    }
    const campaignDraft = parsed3.campaign_draft as { name?: string; goal?: string } | undefined
    if (fin.createCampaign && campaignDraft?.name) {
      await createCampaignDraft(admin, companyId, campaignDraft, parsed3.budget as { paid_ads?: number | null } | undefined)
    }
    lap('goals + campaign draft gravados')

    // "Tudo automático" (2026-10-26): estratégia nova ativa → o calendário dos dias que FALTAM da semana atual
    // (amanhã até domingo) é planejado já. Quem decide se há o que fazer é o creative-generate. Só espera o aceite (202).
    if (fin.planRestOfWeek) {
      try {
        const res = await fetch(`${supabaseUrl}/functions/v1/creative-generate`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''}` },
          body: JSON.stringify({ action: 'plan_rest_of_week', company_id: companyId, cron_secret: cronSecret }),
          signal: AbortSignal.timeout(20_000),
        })
        await res.body?.cancel()
        if (!res.ok) console.error(`strategy-generate step3[${strategyId}]: plan_rest_of_week recusado (HTTP ${res.status})`)
      } catch (e) { console.error(`strategy-generate step3[${strategyId}]: falha ao pedir o calendário do resto da semana:`, e) }
    }
  } catch (e) {
    await markFailed(e instanceof Error ? e.message : String(e))
  }
}

async function runReanalyze(admin: SupaClient, supabaseUrl: string, cronSecret: string, anthropicKey: string, company: Company, strategyId: string): Promise<void> {
  try {
    const { data: strategy } = await admin.from('marketing_ai_strategies').select('*').eq('id', strategyId).eq('company_id', company.id).maybeSingle()
    if (!strategy) return
    const { data: goalRows } = await admin.from('marketing_ai_strategy_goals').select('*').eq('strategy_id', strategyId)
    const [delta, baseline, playbookBlock] = await Promise.all([
      fetchDataAgentState(supabaseUrl, cronSecret, company.id, 'delta', String(strategy.updated_at)),
      fetchRealBaseline(admin, company.id),
      fetchPlaybookBlock(admin, company.vertical_key ?? 'generico', company.playbook_answers, company.id),
    ])

    const prompt = `Você é Hermes fazendo o Strategy Health Check de uma tese já ativa — decida se ela continua sustentada pela evidência ou se precisa de ajuste. Novidade não muda a estratégia automaticamente: só muda se a evidência realmente invalidar a tese.

Estratégia ativa: "${strategy.name}"
Tese: ${strategy.thesis ?? strategy.strategic_focus ?? '—'}
Restrição principal identificada: ${strategy.primary_constraint ?? '—'}
Oportunidade perseguida: ${strategy.strategic_opportunity ?? '—'}
Condições de sucesso: ${strategy.success_conditions ?? '—'}
Condições de fracasso: ${strategy.failure_conditions ?? '—'}
Metas atuais: ${JSON.stringify((goalRows ?? []).map((g: Record<string, unknown>) => ({ name: g.name, goal_type: g.goal_type, target: g.target_value, baseline: g.baseline_value, progress: g.current_progress })))}
${baseline ? `Dado real ATUAL: ${baseline.label}.` : 'Ainda sem dado real de performance coletado.'}

O QUE MUDOU nos 9 domínios desde a última atualização (Data Agent, delta):
${formatDomains(delta)}
${playbookBlock}

Decida:
1. STRATEGY_STATUS: ON_TRACK | NEEDS_ADJUSTMENT | UNDERPERFORMING | AT_RISK | INVALIDATED
2. DECISION: CONTINUE | REFINE | PIVOT | TERMINATE (só REFINE/PIVOT/TERMINATE geram recomendação pro dono — CONTINUE significa "sem sinal forte o bastante pra mudar nada agora")
Não conclua que a estratégia toda falhou por causa de 1 sinal fraco isolado — considere volume de evidência, não ruído de curto prazo.

Retorne APENAS um JSON: {"status": "ON_TRACK|NEEDS_ADJUSTMENT|UNDERPERFORMING|AT_RISK|INVALIDATED", "decision": "continue|refine|pivot|terminate", "recommendation": "1-3 frases, o que mudar (vazio se decision=continue)", "reasoning": "por que, citando os sinais reais ou a falta deles"}`

    const raw = await callClaude(anthropicKey, prompt, 900, { admin, companyId: company.id, kind: 'reanalyze' })
    const parsed = parseObj(raw)
    const decision = String(parsed.decision ?? 'continue')
    // Marca sempre que o check-up rodou -- e o que o cron_dispatch usa
    // pra saber quando a proxima semana comeca (independente da decisao).
    await admin.from('marketing_ai_strategies').update({ last_reanalyzed_at: new Date().toISOString() }).eq('id', strategyId)
    await logStrategyCost(admin, company.id, 'reanalyze', true)

    if (decision !== 'continue' && parsed.recommendation) {
      await admin.from('marketing_ai_strategy_log').insert({
        company_id: company.id, strategy_id: strategyId, decision_type: decision,
        recommendation: String(parsed.recommendation), reasoning: String(parsed.reasoning ?? ''), status: 'proposed',
      })

      if (decision === 'refine') {
        // Ajuste do dono: check-up que pede ajuste ATUALIZA a estrategia
        // ativa em vez de so propor -- silencioso (nao avisa), mesmo
        // caminho do refresh mensal de rotina. Ja estamos em segundo
        // plano (waitUntil) -- espera o aceite (2xx) antes de seguir,
        // registra se nao sair.
        try {
          const res = await fetch(`${supabaseUrl}/functions/v1/strategy-generate`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'refresh', company_id: company.id, strategy_id: strategyId, cron_secret: cronSecret }),
          })
          if (!res.ok) console.error(`reanalyze[${strategyId}]: refresh recusado (${res.status}): ${await res.text()}`)
        } catch (e) { console.error(`reanalyze[${strategyId}]: falha ao disparar refresh:`, e) }
      } else if (decision === 'pivot' || decision === 'terminate') {
        // Fase 3 (trava de aprovação): mudança de rumo NUNCA troca a estratégia sozinha. Gera uma PROPOSTA (status
        // 'needs_review') que o dono aprova ou descarta na tela da Estratégia; a ativa continua rodando. Já existe uma
        // proposta aberta? Não gera outra (só fica no log acima).
        const { data: openRows } = await admin.from('marketing_ai_strategies').select('id, status, data_provenance').eq('company_id', company.id).eq('kind', 'main').eq('status', 'needs_review')
        if (((openRows ?? []) as { status: string; data_provenance: Record<string, unknown> | null }[]).some(isPendingProposal)) {
          // Já há uma proposta esperando o dono: este registro do check-up não fica aberto pra sempre.
          await closeProposalLog(admin, company.id, { from_strategy_id: strategyId, decision: decision === 'terminate' ? 'terminate' : 'pivot', reason: String(parsed.recommendation), reasoning: '' }, 'dismissed', String(parsed.recommendation), 'já existe uma proposta aberta esperando você')
        } else {
          try {
            const res = await fetch(`${supabaseUrl}/functions/v1/strategy-generate`, {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'generate', company_id: company.id, cron_secret: cronSecret, as_proposal: true, proposal: { from_strategy_id: strategyId, decision, reason: String(parsed.recommendation), reasoning: String(parsed.reasoning ?? '') } }),
            })
            if (!res.ok) console.error(`reanalyze[${strategyId}]: generate recusado (${res.status}): ${await res.text()}`)
          } catch (e) { console.error(`reanalyze[${strategyId}]: falha ao disparar generate:`, e) }
        }
        // O aviso ao dono NÃO sai aqui: só quando a proposta de fato chega em 'needs_review' (fim do passo 3).
      }
    }
  } catch (err) {
    console.error(`runReanalyze[${strategyId}]:`, err)
    await logStrategyCost(admin, company.id, 'reanalyze', false, err instanceof Error ? err.message : String(err))
  }
}

async function runRefresh(admin: SupaClient, supabaseUrl: string, cronSecret: string, anthropicKey: string, company: Company, strategyId: string): Promise<void> {
  try {
    const { data: strategy } = await admin.from('marketing_ai_strategies').select('*').eq('id', strategyId).eq('company_id', company.id).maybeSingle()
    if (!strategy) return

    const { data: goalRows } = await admin.from('marketing_ai_strategy_goals').select('*').eq('strategy_id', strategyId)
    const { data: pastLog } = await admin.from('marketing_ai_strategy_log').select('decision_type, recommendation, status, created_at').eq('strategy_id', strategyId).order('created_at', { ascending: false }).limit(5)
    const [dataAgentState, baseline, playbookBlock, formats, ss] = await Promise.all([
      fetchDataAgentState(supabaseUrl, cronSecret, company.id, 'state'),
      fetchRealBaseline(admin, company.id),
      fetchPlaybookBlock(admin, company.vertical_key ?? 'generico', company.playbook_answers, company.id),
      fetchFormatCatalog(admin, company.vertical_key ?? 'generico', company.id),
      fetchSocialSelling(admin, company.vertical_key ?? 'generico', company.id),
    ])
    const rules = await fetchContentRules(admin, company.vertical_key ?? 'generico')
    const prevPlan = (strategy.content_plan ?? null) as Partial<ContentPlan> | null

    // P2: números 80/20 calculados por código (aditivo; se falhar, prompt igual ao de antes).
    let learningBlock = ''
    let learningPhrases: string[] = []
    try { const lr = await fetchLearning(admin, company.id); learningBlock = learningPromptBlock(lr); learningPhrases = learningHighlights(lr) } catch (e) { console.error('learning 80/20 falhou (ignorado):', e) }

    const prompt = `Você é Hermes, ATUALIZANDO uma estratégia ativa (refresh de rotina mensal, ou porque o check-up semanal pediu ajuste) — a TESE principal, os objetivos, o PÚBLICO e o orçamento já foram aprovados pelo dono e NÃO mudam aqui; só o plano de conteúdo (mix, pilares, linha central) e as metas precisam refletir o que já funcionou até agora + os dados mais recentes.

${businessPreamble(company, {})}${playbookBlock}${formatCatalogBlock(formats)}${SCOPE_BLOCK}${ss?.block ?? ''}

TESE ATIVA (não mude, só use como base):
Nome: ${strategy.name}
Tese: ${strategy.thesis ?? strategy.strategic_focus ?? '—'}
Restrição principal: ${strategy.primary_constraint ?? '—'}
Componentes ativos: ${Array.isArray(strategy.active_components) ? (strategy.active_components as string[]).join(', ') : '—'}

PLANO TÁTICO ATUAL:
Funil: ${JSON.stringify(strategy.funnel_plan ?? [])}
Metas: ${JSON.stringify((goalRows ?? []).map((g: Record<string, unknown>) => ({ name: g.name, goal_type: g.goal_type, target: g.target_value, progress: g.current_progress })))}
Orçamento: ${JSON.stringify(strategy.budget ?? {})}
Linha central de conteúdo: ${prevPlan?.central_line || '—'}
Mix semanal atual: ${JSON.stringify((prevPlan?.weekly_mix ?? []).map(m => ({ format: m.format, per_week: m.per_week })))}${pillarsLine(prevPlan)}

DECISÕES/RECOMENDAÇÕES PASSADAS (memória — o que já foi tentado/sugerido, pra não repetir o que não funcionou nem descartar o que já provou valor):
${(pastLog ?? []).length ? (pastLog ?? []).map((l: Record<string, unknown>) => `- [${l.decision_type}/${l.status}] ${l.recommendation}`).join('\n') : 'Nenhuma recomendação anterior ainda.'}

${baseline ? `Dado real ATUAL: ${baseline.label}.` : 'Ainda sem dado real de performance coletado.'}

ESTADO ATUAL DOS 9 DOMÍNIOS (Data Agent):
${formatDomains(dataAgentState)}
${learningBlock}
REGRAS: mantenha a tese, os objetivos e o público intactos (em cada etapa do funil copie "audience" e "objective" exatamente como estão acima; ajuste só mensagem, formato, CTA e métrica); não mexa no orçamento; priorize (regra 80/20) manter e reforçar o que os sinais reais mostram que já funciona, reservando só uma fatia menor pra testar algo novo; NUNCA invente métrica que não foi te dada acima; metas no máximo 3 (goal_type: ${PLANNED_GOAL_TYPES.join('|')}), NÃO preencha baseline.
${TACTICAL_SCOPE_RULES}
${weeklyMixRules(rules.minVideosPerWeek, ss)}

Retorne APENAS um JSON:
{
  "what_changed": "2-4 frases: o que mudou no plano tático e por quê, citando os sinais reais que motivaram",
  "weekly_mix": ${weeklyMixShape(ss)},
  "funnel_plan": [{"stage":"awareness|consideration|conversion|retention","pillar":"chave do pilar de Social Selling que esta etapa fortalece (se houver)","objective":"","audience":"","message":"","format":"","cta":"","destination":"","metric":"","dependencies":"","horizon":""}],
  "goals": [{"name":"","goal_type":"","target_value":null,"period":"daily|weekly|monthly|custom","deadline":null,"priority":"high|medium|low","data_source":"","measurement_method":""}]
}`

    const r = await callClaudeStep(anthropicKey, prompt, 5000, { allowRetry: false, cost: { admin, companyId: company.id, kind: 'refresh' } }, 'Refresh (atualização mensal)')
    if (!r.ok) { await logStrategyCost(admin, company.id, 'refresh', false, r.reason); return }
    const parsed = r.parsed
    const goals = goalsWithBaselineFrom(parsed.goals, baseline)

    // Trava de aprovação (Fase 3): só plano de conteúdo + funil (com público/objetivo da etapa travados) + metas. Tese,
    // foco, objetivos e orçamento nunca entram neste UPDATE (ver _shared/strategyLock.ts).
    const patch = refreshPatch(strategy as { funnel_plan?: unknown }, parsed.funnel_plan, null, new Date().toISOString())
    patch.content_plan = sanitizeContentPlan({ weekly_mix: parsed.weekly_mix }, formats, prevPlan, rules.minVideosPerWeek, planOpts(ss, patch.funnel_plan)) ?? prevPlan
    await admin.from('marketing_ai_strategies').update(patch).eq('id', strategyId)

    if (goals.length) {
      await admin.from('marketing_ai_strategy_goals').delete().eq('strategy_id', strategyId)
      await admin.from('marketing_ai_strategy_goals').insert(goals.map(g => ({ ...g, strategy_id: strategyId })))
    }

    // Frase medida (montada por código): se a IA não a citou, anexa — o número no log é sempre o medido.
    const changed = String(parsed.what_changed ?? '')
    const missing = learningPhrases.filter(f => !changed.includes(f))
    const measured = missing.length ? ` Medido: ${missing.join(' ')}` : ''
    await admin.from('marketing_ai_strategy_log').insert({
      company_id: company.id, strategy_id: strategyId, decision_type: 'update',
      recommendation: String(parsed.what_changed ?? 'Plano tático atualizado com dados novos.') + measured,
      reasoning: changed + measured, status: 'implemented',
    })
    await logStrategyCost(admin, company.id, 'refresh', true)
  } catch (err) {
    console.error(`runRefresh[${strategyId}]:`, err)
    await logStrategyCost(admin, company.id, 'refresh', false, err instanceof Error ? err.message : String(err))
  }
}

// Fase 3: fecha o registro da proposta no log (o 'proposed' que o check-up gravou; se não achar, grava um novo).
async function closeProposalLog(admin: SupaClient, companyId: string, p: ProposalMeta | null, status: 'approved' | 'dismissed', text: string, note?: string): Promise<void> {
  try {
    if (p?.from_strategy_id) {
      const { data: open } = await admin.from('marketing_ai_strategy_log').select('id, recommendation').eq('company_id', companyId).eq('strategy_id', p.from_strategy_id).eq('status', 'proposed').in('decision_type', ['pivot', 'terminate']).order('created_at', { ascending: false }).limit(1).maybeSingle()
      if (open?.id) { await admin.from('marketing_ai_strategy_log').update({ status, ...(note ? { recommendation: `${String(open.recommendation ?? '')} (${note})`.slice(0, 1200) } : {}) }).eq('id', open.id); return }
    }
    await admin.from('marketing_ai_strategy_log').insert({ company_id: companyId, strategy_id: p?.from_strategy_id ?? null, decision_type: p?.decision ?? 'pivot', recommendation: note ? `${text} (${note})` : text, reasoning: p?.reason ?? '', status })
  } catch (e) { console.error('closeProposalLog falhou', e) }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? anonKey
    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY')
    const cronSecret = Deno.env.get('CRON_SECRET') ?? ''
    if (!anthropicKey) return json({ error: 'ANTHROPIC_API_KEY não configurada.' }, 503)

    const admin = createClient(supabaseUrl, serviceKey)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? 'generate')

    // Deploy com --no-verify-jwt (ver CLAUDE.md, armadilha do gateway) --
    // o codigo valida por conta propria: cron_secret no corpo (chamada
    // automatica, interna ou do pg_cron) OU JWT real do dono (chamada
    // interativa). NUNCA aceita company_id vindo do corpo quando quem
    // chama e um JWT de dono -- a empresa e sempre resolvida por
    // user_id=auth.uid(), nunca pelo que o corpo pediu (evita um dono
    // pedir dado de outra empresa so trocando o company_id no payload).
    const isCron = !!cronSecret && String(body.cron_secret ?? '') === cronSecret

    // ── 'continue' — 2a execucao da geracao (ver nota da arquitetura no
    // topo do arquivo). So cron_secret, sem JWT nenhum -- e o proprio
    // strategy-generate (passo 1) se rechamando.
    if (action === 'continue') {
      if (!isCron) return json({ error: 'Unauthorized' }, 401)
      const strategyId = String(body.strategy_id ?? '')
      const { data: row } = await admin.from('marketing_ai_strategies').select('*').eq('id', strategyId).maybeSingle()
      // A prova de repeticao (ponto 4): so segue se ainda 'generating' E a
      // parte 1 ja gravou (thesis presente) -- senao, ja foi processada,
      // falhou, ou a parte 1 ainda nao terminou; ignora sem erro.
      if (!row || row.status !== 'generating' || !row.thesis) return json({ ok: true, skipped: true })
      const step3 = Number(body.step) === 3
      // Passo 3 só segue se o passo 2 já gravou o funil (prova de repetição igual à de cima).
      if (step3 && !(Array.isArray(row.funnel_plan) && row.funnel_plan.length)) return json({ ok: true, skipped: true })
      // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
      EdgeRuntime.waitUntil((step3 ? runStep3 : runStep2)(admin, supabaseUrl, cronSecret, anthropicKey, row as Record<string, unknown>))
      return json({ ok: true })
    }

    // ── 'cron_dispatch' — o despachante do Hermes independente: acha ate
    // ROUND_LIMIT empresas elegiveis (auto_strategy=true) por rodada e
    // dispara 1 chamada por empresa (generate se nao tem estrategia ativa,
    // reanalyze se ja passou 1 semana desde o ultimo check-up, refresh se
    // ja passou 1 mes desde o ultimo refresh) -- espera cada chamada ser
    // aceita (2xx) antes de seguir pra proxima, registra as que falharem.
    if (action === 'cron_dispatch') {
      if (!isCron) return json({ error: 'Unauthorized' }, 401)
      // Interruptor GERAL (painel Owner) -- desligado mata tudo, mesmo que
      // alguma empresa individual esteja com auto_strategy=true.
      const { data: hermesCfg } = await admin.from('hermes_config').select('auto_strategy_enabled').eq('id', true).maybeSingle()
      if (hermesCfg && hermesCfg.auto_strategy_enabled === false) return json({ ok: true, dispatched: 0, results: [], skipped_reason: 'auto_strategy_enabled=false no painel Owner' })
      // IA pausada: não despacha nada (a próxima rodada depois da volta segue normal).
      if (aiPausedDecision(await isAiPaused(admin), 'internal') === 'skip') return json({ ok: true, dispatched: 0, results: [], skipped_reason: 'ai_paused' })
      const ROUND_LIMIT = Number(body.round_limit ?? 5)
      const WEEK_MS = 7 * 24 * 60 * 60 * 1000
      const MONTH_MS = 30 * 24 * 60 * 60 * 1000
      const now = Date.now()

      const { data: companies } = await admin.from('companies').select('id, business_name').eq('auto_strategy', true)
      const results: { company_id: string; business_name: string; action: string; ok: boolean; error?: string }[] = []
      let dispatched = 0

      for (const c of (companies ?? [])) {
        if (dispatched >= ROUND_LIMIT) break
        if (!(await hasFeatureAccess(admin, c.id as string, 'strategy'))) continue // três níveis (30/11): estratégia é do grátis
        const { data: activeStrategy } = await admin.from('marketing_ai_strategies')
          .select('id, last_reanalyzed_at, last_refreshed_at')
          .eq('company_id', c.id).eq('kind', 'main').eq('status', 'active').maybeSingle()

        let targetAction: string | null = null
        let extra: Record<string, unknown> = {}

        if (!activeStrategy) {
          const { data: generating } = await admin.from('marketing_ai_strategies')
            .select('id, created_at').eq('company_id', c.id).eq('kind', 'main').eq('status', 'generating')
            .order('created_at', { ascending: false }).limit(1).maybeSingle()
          if (generating && (now - new Date(generating.created_at as string).getTime()) < STALE_GENERATING_MS) continue
          // 1ª estratégia só com os requisitos principais preenchidos (_shared/setupReady.ts).
          if ((await setupMissing(admin, c.id as string)).length > 0) continue
          targetAction = 'generate'
        } else {
          const lastReanalyzed = activeStrategy.last_reanalyzed_at ? new Date(activeStrategy.last_reanalyzed_at as string).getTime() : 0
          const lastRefreshed = activeStrategy.last_refreshed_at ? new Date(activeStrategy.last_refreshed_at as string).getTime() : 0
          if (now - lastReanalyzed >= WEEK_MS) { targetAction = 'reanalyze'; extra = { strategy_id: activeStrategy.id } }
          else if (now - lastRefreshed >= MONTH_MS) { targetAction = 'refresh'; extra = { strategy_id: activeStrategy.id } }
        }
        if (!targetAction) continue

        // Teto de custo (ajuste 4) -- ja bateu no limite mensal de chamadas
        // automaticas pra essa empresa? Pula, nao conta na rodada.
        const callsSoFar = await autoCallsThisMonth(admin, c.id as string)
        if (callsSoFar >= MAX_AUTO_CALLS_PER_MONTH) {
          results.push({ company_id: c.id as string, business_name: String(c.business_name), action: targetAction, ok: false, error: `Teto mensal de ${MAX_AUTO_CALLS_PER_MONTH} chamadas automáticas atingido.` })
          continue
        }

        dispatched++
        try {
          const res = await fetch(`${supabaseUrl}/functions/v1/strategy-generate`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: targetAction, company_id: c.id, cron_secret: cronSecret, ...extra }),
          })
          results.push({ company_id: c.id, business_name: String(c.business_name), action: targetAction, ok: res.ok, error: res.ok ? undefined : await res.text() })
        } catch (e) {
          results.push({ company_id: c.id, business_name: String(c.business_name), action: targetAction, ok: false, error: e instanceof Error ? e.message : String(e) })
        }
      }
      return json({ ok: true, dispatched, results })
    }

    // ── Todo o resto (generate/reanalyze/refresh/update_*) resolve a
    // empresa por cron (company_id no corpo) OU por JWT real do dono
    // (nunca confia em company_id do corpo nesse caminho) ──
    let company: Company | null = null
    if (isCron) {
      const cronCompanyId = String(body.company_id ?? '')
      if (!cronCompanyId) return json({ error: 'company_id obrigatório no modo cron.' }, 400)
      const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('id', cronCompanyId).maybeSingle()
      company = companyRow as Company | null
    } else {
      const bearer = req.headers.get('Authorization') ?? ''
      if (!bearer) return json({ error: 'Unauthorized' }, 401)
      const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: bearer } } })
      const { data: { user } } = await userClient.auth.getUser()
      if (!user) return json({ error: 'Unauthorized' }, 401)
      const { data: companyRow } = await admin.from('companies').select(COMPANY_SELECT).eq('user_id', user.id).maybeSingle()
      company = companyRow as Company | null
    }
    if (!company) return json({ error: 'Empresa não encontrada.' }, 404)
    // Só as ações que gastam IA, e só no caminho do usuário (cron já filtrado no despachante).
    if (!isCron && ['generate', 'reanalyze', 'refresh'].includes(action)) {
      const noPlan = await requireFeatureAccess(admin, company.id, 'strategy')
      if (noPlan) return noPlan
    }
    if (['generate', 'reanalyze', 'refresh'].includes(action)) {
      const paused = aiPausedDecision(await isAiPaused(admin), isCron ? 'internal' : 'manual')
      if (paused === 'skip') return json({ ok: true, skipped: 'ai_paused' })
      if (paused === 'refuse') return json(aiPausedBody(company.language), 503)
    }

    if (action === 'generate') {
      const kind = body.kind === 'initiative' ? 'initiative' : 'main'
      const parentId = body.parent_strategy_id ? String(body.parent_strategy_id) : null
      if (kind === 'initiative' && !parentId) return json({ error: 'Falta a estratégia principal pra vincular essa iniciativa.' }, 400)

      // 1ª estratégia (nenhuma principal ativa ainda): só nasce com os
      // requisitos principais preenchidos — os mesmos do sino de pendências
      // (decisão do dono 2026-10-14). Vale pra todo caminho: tela, pagamento
      // (stripe-webhook) e cron. Quem já tem estratégia segue igual.
      if (kind === 'main') {
        const { data: hasActive } = await admin.from('marketing_ai_strategies').select('id')
          .eq('company_id', company.id).eq('kind', 'main').eq('status', 'active').limit(1).maybeSingle()
        if (!hasActive) {
          const missing = await setupMissing(admin, company.id)
          if (missing.length > 0) return json({ error: `A estratégia nasce assim que o básico estiver preenchido. Falta: ${missing.join(' · ')}.`, code: 'setup_incomplete', missing }, 409)
        }
      }

      // Ponto 4 — clique duplo: já existe uma geração em andamento (<10min)
      // pra essa empresa+kind? Devolve o id dela em vez de duplicar.
      let existingQuery = admin.from('marketing_ai_strategies').select('id, created_at')
        .eq('company_id', company.id).eq('kind', kind).eq('status', 'generating')
      if (kind === 'initiative') existingQuery = existingQuery.eq('parent_strategy_id', parentId)
      const { data: existing } = await existingQuery.order('created_at', { ascending: false }).limit(1).maybeSingle()
      if (existing) {
        const ageMs = Date.now() - new Date(existing.created_at as string).getTime()
        if (ageMs < STALE_GENERATING_MS) return json({ ok: true, strategy_id: existing.id, status: 'generating' })
        // Ponto 3 — travada há mais de 10min: trata como falha e segue criando uma nova.
        await admin.from('marketing_ai_strategies').update({ status: 'failed', reasoning: 'Demorou demais e não terminou — tente gerar de novo.', updated_at: new Date().toISOString() }).eq('id', existing.id)
      }

      // "Pedir nova estratégia" (dono, manual) usa o MESMO caminho do PIVOT
      // automático (reanalyze decidindo pivot/terminate): loga a decisão
      // presa à estratégia ANTIGA com o motivo que o dono deu, e avisa
      // Telegram/Atividades na hora — o dono já decidiu, não é uma
      // recomendação esperando aprovação (por isso status:'implemented',
      // não 'proposed').
      const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
      // Pivô AUTOMÁTICO (só cron): nasce como proposta, sem tocar na ativa. Botão do dono nunca passa por aqui.
      let proposalMeta: ProposalMeta | null = null
      if (isCron && kind === 'main' && body.as_proposal === true) {
        const pr = (body.proposal && typeof body.proposal === 'object' ? body.proposal : {}) as Record<string, unknown>
        const fromId = typeof pr.from_strategy_id === 'string' && /^[0-9a-f-]{36}$/i.test(pr.from_strategy_id) ? pr.from_strategy_id : null
        proposalMeta = { from_strategy_id: fromId, decision: pr.decision === 'terminate' ? 'terminate' : 'pivot', reason: String(pr.reason ?? '').slice(0, 600), reasoning: String(pr.reasoning ?? '').slice(0, 1200) }
      }
      if (kind === 'main' && reason && !proposalMeta) {
        const { data: oldActive } = await admin.from('marketing_ai_strategies').select('id').eq('company_id', company.id).eq('kind', 'main').eq('status', 'active').maybeSingle()
        if (oldActive) {
          await admin.from('marketing_ai_strategy_log').insert({
            company_id: company.id, strategy_id: oldActive.id, decision_type: 'pivot',
            recommendation: reason, reasoning: 'Pivô pedido manualmente pelo dono.', status: 'implemented',
          })
          const prefs = company.notification_prefs ?? {}
          if (prefs.strategy !== false) {
            await notifyStrategy(supabaseUrl, company.telegram_chat_id, company.id, 'STRATEGY_PIVOT', { decision: 'pivot', reason, reasoning: 'Pedido manual do dono.' })
          }
        }
      }

      // Ponto 6 — a linha nasce com as colunas obrigatórias preenchidas
      // (name não é null-able) com um valor provisório.
      const { data: inserted, error: insErr } = await admin.from('marketing_ai_strategies').insert({
        company_id: company.id, kind, parent_strategy_id: parentId,
        name: 'Gerando estratégia...', status: 'generating', created_by: 'ai',
        ...(proposalMeta ? { data_provenance: { proposal: proposalMeta } } : {}),
      }).select('id').single()
      if (insErr) throw new Error(insErr.message)

      // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
      EdgeRuntime.waitUntil(runStep1(admin, supabaseUrl, cronSecret, anthropicKey, company, kind, parentId, inserted.id as string))
      return json({ ok: true, strategy_id: inserted.id, status: 'generating' })
    }

    if (action === 'reanalyze') {
      // Modo cron pode nao mandar strategy_id -- resolve a principal ativa
      // da propria empresa (o dispatcher ja manda, mas o cron_dispatch
      // tambem cobre esse caso caso mude no futuro).
      let strategyId = String(body.strategy_id ?? '')
      if (!strategyId) {
        const { data: activeMain } = await admin.from('marketing_ai_strategies').select('id').eq('company_id', company.id).eq('kind', 'main').eq('status', 'active').maybeSingle()
        strategyId = activeMain?.id ? String(activeMain.id) : ''
      }
      const { data: strategyExists } = await admin.from('marketing_ai_strategies').select('id').eq('id', strategyId).eq('company_id', company.id).maybeSingle()
      if (!strategyExists) return json({ error: 'Estratégia não encontrada.' }, 404)

      // Responde na hora (o despachante espera so o aceite 2xx pra seguir
      // pra proxima empresa) -- o raciocinio de verdade roda em segundo
      // plano, mesmo padrao do 'generate' (runStep1/runStep2).
      // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
      EdgeRuntime.waitUntil(runReanalyze(admin, supabaseUrl, cronSecret, anthropicKey, company, strategyId))
      return json({ ok: true, strategy_id: strategyId, deferred: true })
    }

    // 'refresh' -- ATUALIZA a estrategia ativa no lugar (metas, plano de
    // conteudo e funil com publico/objetivo travados; orcamento, tese e
    // objetivos NAO mudam sem o dono -- Fase 3, strategyLock.ts) com dado novo + o que ja funcionou -- a TESE
    // principal nunca muda aqui (isso so acontece via 'generate', e so
    // quando o reanalyze decidiu PIVOT/TERMINATE). Disparado: (a) pelo
    // cron_dispatch, 1x por mes por empresa; (b) pelo proprio reanalyze
    // quando a decisao foi REFINE (fora do calendario mensal). Silencioso
    // de proposito -- nao avisa o dono (so PIVOT/TERMINATE avisam).
    if (action === 'refresh') {
      let strategyId = String(body.strategy_id ?? '')
      if (!strategyId) {
        const { data: activeMain } = await admin.from('marketing_ai_strategies').select('id').eq('company_id', company.id).eq('kind', 'main').eq('status', 'active').maybeSingle()
        strategyId = activeMain?.id ? String(activeMain.id) : ''
      }
      const { data: strategyExists } = await admin.from('marketing_ai_strategies').select('id').eq('id', strategyId).eq('company_id', company.id).maybeSingle()
      if (!strategyExists) return json({ error: 'Estratégia não encontrada.' }, 404)

      // Responde na hora (quem chama -- cron_dispatch ou o proprio
      // reanalyze -- so precisa do aceite 2xx) -- o refresh de verdade
      // (chamada IA de ~70-90s) roda em segundo plano.
      // @ts-ignore — EdgeRuntime é o global do Supabase Edge Functions pra background tasks
      EdgeRuntime.waitUntil(runRefresh(admin, supabaseUrl, cronSecret, anthropicKey, company, strategyId))
      return json({ ok: true, strategy_id: strategyId, deferred: true })
    }

    if (action === 'update_goal') {
      const goalId = String(body.goal_id ?? '')
      const patch = body.patch as Record<string, unknown>
      const { data: ownerCheck } = await admin.from('marketing_ai_strategy_goals').select('id, strategy_id, marketing_ai_strategies!inner(company_id)').eq('id', goalId).maybeSingle()
      const owned = (ownerCheck as { marketing_ai_strategies?: { company_id?: string } } | null)?.marketing_ai_strategies?.company_id === company.id
      if (!owned) return json({ error: 'Meta não encontrada.' }, 404)
      const allowed = ['name', 'goal_type', 'target_value', 'period', 'deadline', 'priority', 'data_source', 'measurement_method', 'current_progress', 'status']
      const safePatch: Record<string, unknown> = { updated_at: new Date().toISOString() }
      for (const k of allowed) if (k in (patch ?? {})) safePatch[k] = patch[k]
      const { error } = await admin.from('marketing_ai_strategy_goals').update(safePatch).eq('id', goalId)
      if (error) throw new Error(error.message)
      return json({ ok: true })
    }

    // ── Fase 3: o dono decide sobre a PROPOSTA de mudança de rumo (só JWT do dono; cron nunca aprova nem descarta). ──
    if (action === 'approve_proposal' || action === 'discard_proposal') {
      if (isCron) return json({ error: 'Só o dono decide sobre uma proposta.' }, 403)
      const proposalId = String(body.strategy_id ?? '')
      const { data: row } = await admin.from('marketing_ai_strategies').select('id, name, kind, status, thesis, data_provenance').eq('id', proposalId).eq('company_id', company.id).maybeSingle()
      if (!row || row.kind !== 'main' || !isPendingProposal(row as { status: string; data_provenance: Record<string, unknown> | null })) return json({ error: 'Essa proposta não está mais aberta.', code: 'not_pending' }, 409)
      const prov = row.data_provenance as Record<string, unknown> | null
      const meta = proposalOf(prov)
      const now = new Date().toISOString()
      if (action === 'discard_proposal') {
        // Fica no histórico (status 'paused' + data_provenance.proposal.discarded_*); a estratégia ativa não é tocada.
        const { error } = await admin.from('marketing_ai_strategies').update(discardPatch(prov, 'owner', now)).eq('id', proposalId).eq('company_id', company.id).eq('status', 'needs_review')
        if (error) throw new Error(error.message)
        await closeProposalLog(admin, company.id, meta, 'dismissed', `Você descartou a proposta de mudança: ${String(row.name ?? '').slice(0, 120)}.`)
        return json({ ok: true })
      }
      // Aprovar: a atual vai pro histórico (pausada), a proposta vira a ativa e o calendário do resto da semana é pedido.
      // Ordem (nunca fica sem ativa): 1) ativa a proposta com UPDATE condicional (status='needs_review'); 0 linhas = alguém já decidiu →
      // 409 sem tocar na ativa. 2) só então pausa as outras ativas. Entre 1 e 2 há, por milissegundos, duas ativas (inofensivo); se o 2 falhar,
      // a proposta volta a 'needs_review' e a ativa antiga segue — nunca zero, nunca duas por muito tempo.
      const { data: activated, error } = await admin.from('marketing_ai_strategies').update(approvePatch(prov, now)).eq('id', proposalId).eq('company_id', company.id).eq('status', 'needs_review').select('id')
      if (error) throw new Error(error.message)
      if (!activated?.length) return json({ error: 'Essa proposta não está mais aberta.', code: 'not_pending' }, 409)
      const { error: pErr } = await admin.from('marketing_ai_strategies').update({ status: 'paused', updated_at: now }).eq('company_id', company.id).eq('kind', 'main').eq('status', 'active').neq('id', proposalId)
      if (pErr) {
        await admin.from('marketing_ai_strategies').update({ status: 'needs_review', data_provenance: prov, updated_at: now }).eq('id', proposalId).eq('company_id', company.id)
        throw new Error(pErr.message)
      }
      await closeProposalLog(admin, company.id, meta, 'approved', `Você aprovou a mudança: ${String(row.name ?? '').slice(0, 120)}.`)
      if (meta?.campaign_draft?.name) await createCampaignDraft(admin, company.id, meta.campaign_draft).catch(e => console.error('rascunho de campanha da proposta falhou', e))
      try {
        const res = await fetch(`${supabaseUrl}/functions/v1/creative-generate`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${serviceKey}` },
          body: JSON.stringify({ action: 'plan_rest_of_week', company_id: company.id, cron_secret: cronSecret }), signal: AbortSignal.timeout(20_000),
        })
        await res.body?.cancel()
        if (!res.ok) console.error(`approve_proposal[${proposalId}]: plan_rest_of_week recusado (HTTP ${res.status})`)
      } catch (e) { console.error(`approve_proposal[${proposalId}]: falha ao pedir o calendário:`, e) }
      return json({ ok: true })
    }

    if (action === 'update_strategy') {
      const strategyId = String(body.strategy_id ?? '')
      const patch = body.patch as Record<string, unknown>
      const allowed = [
        'name', 'status', 'thesis', 'primary_constraint', 'strategic_opportunity',
        'primary_business_objective', 'primary_marketing_objective', 'strategic_focus', 'horizon', 'review_cadence',
        'assumptions', 'constraints', 'exclusions', 'active_components', 'success_conditions', 'failure_conditions',
        'funnel_plan', 'budget',
      ]
      const safePatch: Record<string, unknown> = { updated_at: new Date().toISOString() }
      for (const k of allowed) if (k in (patch ?? {})) safePatch[k] = patch[k]
      const { error } = await admin.from('marketing_ai_strategies').update(safePatch).eq('id', strategyId).eq('company_id', company.id)
      if (error) throw new Error(error.message)
      return json({ ok: true })
    }

    return json({ error: 'Ação desconhecida.' }, 400)
  } catch (err) {
    console.error('strategy-generate error:', err)
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}
