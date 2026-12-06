// Estratégia por imóvel (PR 1 da frente "Do imóvel à oportunidade", dono 02/12). Regra pura: _shared/propertyStrategy.ts.
//
// CONTRATO (JWT do dono da conta; tudo é conferido contra a empresa dele — imóvel de outra conta = 404):
//  · get      {item_id}                    → {strategy | null, stale, missing, angles}. Só lê. NUNCA chama a IA.
//  · generate {item_id}                    → {strategy, reused}. Se a estratégia atual tem a mesma assinatura de entrada
//                                             (input_sig), devolve a mesma (reused: true, sem IA). Senão: 1 chamada de
//                                             escrita (MODEL_WRITE), trava de número/afirmação, 1 reescrita se precisar;
//                                             persistiu ou IA pausada/falhou → texto só com fatos (source 'fatos').
//                                             Grava rascunho e promove a "current" numa transação (promote_property_strategy).
//                                             Custo em agent_performance (task ai_text_property_strategy, ref = estratégia).
//  · edit     {item_id, angle?, why?, hook?} → {strategy}. Correção do cliente por cima do texto gerado (client_edit), ligada
//                                             SÓ a este imóvel. Sinal gravado em agent_memory (fb_estrategia:<imóvel>), fora
//                                             das lições gerais até o PR 5.
// Erros: 401 unauthorized · 404 not_found · 400 bad_request | no_config · 409 busy (outra geração ao mesmo tempo) · 500.
// Sem cobrança (a estratégia é inteligência; o teto do grátis é decisão pendente do dono).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { claudeBody, MODEL_WRITE, textOf } from '../_shared/aiModels.ts'
import { anthropicCostUsd } from '../_shared/aiCost.ts'
import { isAiPaused } from '../_shared/aiPaused.ts'
import { claimCtx, itemFacts, loadClaimCfg } from '../_shared/claimLock.ts'
import { lessonsBlock, loadLessons } from '../_shared/contentLessons.ts'
import { trackUsage, withCostOperation } from '../_shared/costScope.ts'
import { audienceOf, itemAnglesCfgFrom, pickAngle } from '../_shared/itemMemory.ts'
import { allowedValues } from '../_shared/numberGuard.ts'
import { itemMarks, strengthsCfgFrom } from '../_shared/strengths.ts'
import { cleanEdit, collectFacts, factsOnlyText, fieldDefsFrom, inputSig, type Lang, missingInfo, overFreeLimit, parseStrategy, publicFields, safeText, type Signal, strategyCfgFrom, strategyIssues, strategyPrompt } from '../_shared/propertyStrategy.ts'
import { baseDirection, directionCfgFrom, directionProblems, directionPromptPart, mergeAiDirection, objectiveOf, parseAiDirection } from '../_shared/creativeDirection.ts'
import type { CatalogPhoto } from '../_shared/carouselOffer.ts'
import { dealOf, type OfferCreativeCfg } from '../_shared/offerCreative.ts'
import { type CompanyLite, planOf } from '../_shared/ownerStudio.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const err = (code: string, error: string, status: number) => json({ error, code }, status)

// deno-lint-ignore no-explicit-any
type Admin = any
const COLS = 'id, item_id, version, status, input_sig, lang, angle, angle_label, audience, why, hook, objective, facts, missing, direction, source, client_edit, edited_at, created_at'

/** Tudo que a estratégia usa, montado do banco SEM IA (get e generate usam o mesmo, então a assinatura bate). */
async function buildInput(admin: Admin, company: { id: string; business_name: string | null; vertical_key: string | null; language: string | null }, itemId: string) {
  const { data: item } = await admin.from('marketing_ai_knowledge').select('id, title, meta').eq('id', itemId).eq('company_id', company.id).eq('kind', 'product').maybeSingle()
  if (!item) return null
  const { data: pb } = await admin.from('vertical_playbooks').select('config').eq('key', company.vertical_key ?? 'generico').maybeSingle()
  const config = pb?.config ?? {}
  const cfg = strategyCfgFrom(config)
  const lang: Lang = company.language === 'en' || company.language === 'pt' ? company.language : (config as { default_language?: string }).default_language === 'en' ? 'en' : 'pt'
  const defs = fieldDefsFrom(config, lang)
  const meta = (item.meta ?? {}) as { photos?: CatalogPhoto[]; fields?: Record<string, unknown> }
  const fields = publicFields(meta.fields, defs)
  const photos = (meta.photos ?? []).filter(p => typeof p?.url === 'string')
  // A assinatura leva o cômodo de cada foto: a direção (capa, ordem do tour) muda quando a classificação chega.
  const photoUrls = photos.map(p => `${p.url}#${typeof p.room === 'string' ? p.room : ''}`)
  const sCfg = strengthsCfgFrom(config)
  const marks = itemMarks(fields, sCfg)
  const anglesCfg = itemAnglesCfgFrom(config)
  // Sinais de mercado com fonte, do bairro do imóvel (ficha: opportunity_fields.location). Só os com link entram como fato.
  const locKey = ((config as { opportunity_fields?: { location?: string } }).opportunity_fields?.location) ?? ''
  const loc = typeof fields[locKey] === 'string' ? String(fields[locKey]).trim() : ''
  let signals: Signal[] = []
  if (loc) {
    const { data } = await admin.from('market_signals').select('id, title, source_url, source_name').ilike('region', `%${loc.replace(/[%_,()]/g, '')}%`)
      .or(`company_id.is.null,company_id.eq.${company.id}`).order('observed_at', { ascending: false }).limit(3)
    signals = (data ?? []) as Signal[]
  }
  // O ângulo da estratégia é escolhido sem histórico de peças: é o "lado" principal do imóvel (o rodízio fica nas peças).
  const angle = pickAngle(anglesCfg, '', fields, marks, []).angle
  const sig = inputSig({ fields, marks, photoUrls, signalIds: signals.map(s => s.id), angle: angle?.key ?? null, lang })
  return { item, config, cfg, lang, defs, fields, photos, photoUrls, sCfg, marks, anglesCfg, angle, signals, sig, audience: audienceOf(anglesCfg, meta.fields ?? {}) }
}

/** O que a tela mostra: o texto gerado com a correção do cliente por cima. */
function view(row: Record<string, unknown> | null) {
  if (!row) return null
  const e = (row.client_edit ?? {}) as { angle?: string; why?: string; hook?: string }
  return { ...row, effective: { angle: e.angle ?? row.angle, why: e.why ?? row.why, hook: e.hook ?? row.hook } }
}

async function callClaude(key: string, prompt: string): Promise<{ text: string; cost: number }> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(claudeBody(MODEL_WRITE, { max_tokens: 400, messages: [{ role: 'user', content: prompt }] })),
  })
  if (!res.ok) throw new Error(`claude ${res.status}`)
  const data = await res.json()
  trackUsage(MODEL_WRITE, data.usage)
  return { text: textOf(data), cost: anthropicCostUsd(MODEL_WRITE, data.usage) }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const bearer = req.headers.get('Authorization') ?? ''
    if (!bearer) return err('unauthorized', 'Unauthorized', 401)
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: bearer } } })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return err('unauthorized', 'Unauthorized', 401)
    const { data: company } = await admin.from('companies').select('id, business_name, vertical_key, language').eq('user_id', user.id).maybeSingle()
    if (!company) return err('not_found', 'Empresa não encontrada.', 404)

    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = body.action
    const itemId = typeof body.item_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.item_id) ? body.item_id : ''
    if (!['get', 'generate', 'edit'].includes(String(action)) || !itemId) return err('bad_request', 'Pedido inválido.', 400)

    const inp = await buildInput(admin, company, itemId)
    if (!inp) return err('not_found', 'Imóvel não encontrado.', 404)
    if (!inp.cfg) return err('no_config', 'Estratégia ainda não disponível para este setor.', 400)
    const missing = missingInfo(inp.cfg, inp.fields, inp.defs, inp.marks, inp.lang)
    const { data: current } = await admin.from('property_strategies').select(COLS).eq('item_id', itemId).eq('company_id', company.id).eq('status', 'current').maybeSingle()

    const angles = (inp.anglesCfg?.angles ?? []).map(a => ({ key: a.key, label: a.label }))
    if (action === 'get') return json({ ok: true, strategy: view(current), stale: !!current && current.input_sig !== inp.sig, missing, angles })

    if (action === 'edit') {
      if (!current) return err('not_found', 'Gere a estratégia antes de corrigir.', 404)
      const edit = cleanEdit(body, (inp.anglesCfg?.angles ?? []).map(a => a.key))
      if (!edit) return err('bad_request', 'Nada para salvar.', 400)
      const merged = { ...(current.client_edit ?? {}), ...edit }
      const { data: row, error } = await admin.from('property_strategies').update({ client_edit: merged, edited_at: new Date().toISOString() }).eq('id', current.id).eq('company_id', company.id).select(COLS).single()
      if (error) throw error
      // Sinal ligado SÓ a este imóvel (não entra nas lições gerais: prefixo diferente de "fb:").
      await admin.from('agent_memory').upsert({ company_id: company.id, agent_role: 'conteudo_licoes', key: `fb_estrategia:${itemId}`, type: 'fact', updated_at: new Date().toISOString(),
        value: JSON.stringify({ kind: 'edit_strategy', item_id: itemId, before: { angle: current.angle, why: current.why, hook: current.hook }, after: merged }) }, { onConflict: 'company_id,agent_role,key' })
      return json({ ok: true, strategy: view(row) })
    }

    // generate
    if (current && current.input_sig === inp.sig) return json({ ok: true, strategy: view(current), reused: true, missing })
    // Limite do grátis (dono, 02/12: 10 imóveis). Só conta imóvel novo; assinante e conta liberada à mão não têm teto.
    if (!current) {
      const { data: acc } = await admin.from('companies').select('id, created_at, subscription_status, manual_access, access_blocked_at').eq('id', company.id).single()
      const plan = planOf(acc as CompanyLite)
      const limited = plan === 'free' || plan === 'blocked'
      const { count } = limited ? await admin.from('property_strategies').select('id', { count: 'exact', head: true }).eq('company_id', company.id).eq('status', 'current') : { count: 0 }
      if (overFreeLimit({ limited, hasCurrent: false, activeCount: count ?? 0, limit: inp.cfg.free_active_limit }))
        return err('strategy_limit', inp.lang === 'en' ? `The free plan includes strategy for up to ${inp.cfg.free_active_limit} listings.` : `O plano grátis inclui estratégia para até ${inp.cfg.free_active_limit} imóveis.`, 402)
    }
    const title = String(inp.item.title ?? '')
    const facts = collectFacts(inp.fields, inp.defs, inp.marks, inp.signals, inp.cfg)
    const claimCfg = await loadClaimCfg(admin, company.vertical_key, inp.lang)
    const f = itemFacts(title, inp.fields, claimCfg.fieldMap)
    const ctx = claimCtx(inp.lang, [...f.texts, ...facts.map(x => x.text)], f.nums, claimCfg.terms, { ctx: claimCfg.ctx, places: f.places })
    ctx.factNums = allowedValues(f.texts)
    const fallback = factsOnlyText(inp.angle, inp.marks, title, inp.lang)
    // Direção criativa: tudo que é regra e dado real sai daqui; a IA só reescreve textos (mesma chamada).
    const config = inp.config as { offer_creative?: OfferCreativeCfg; opportunity_fields?: { type?: string } }
    const dcfg = directionCfgFrom(inp.config)
    const deal = dealOf(inp.fields, config.offer_creative)
    const objective = objectiveOf(dcfg, 'strategy', deal, inp.lang)
    const fieldMap = { price: claimCfg.fieldMap?.price, location: claimCfg.fieldMap?.location, type: config.opportunity_fields?.type }
    const dirIn = (t: { why: string; hook: string }) => ({ lang: inp.lang, deal, facts, marks: inp.marks, photos: inp.photos, strengths: inp.sCfg, fieldMap, why: t.why, hook: t.hook })
    let aiRaw: unknown = null

    const { data: last } = await admin.from('property_strategies').select('version').eq('item_id', itemId).eq('company_id', company.id).order('version', { ascending: false }).limit(1).maybeSingle()
    const version = (last?.version ?? 0) + 1
    const draftId = crypto.randomUUID()
    const key = Deno.env.get('ANTHROPIC_API_KEY') ?? ''
    let text = fallback, source = 'fatos' as 'ia' | 'fatos', removed: string[] = [], cost = 0, error: string | null = null
    if (key && !(await isAiPaused(admin))) {
      try {
        await withCostOperation(admin, { companyId: company.id, role: 'conteudo', taskKey: 'ai_text_property_strategy', description: `Estratégia do imóvel: ${title}`.slice(0, 200), refId: draftId, trigger: 'manual' }, async () => {
          const prompt = strategyPrompt({ lang: inp.lang, business: String(company.business_name ?? ''), itemTitle: title, angle: inp.angle, audience: inp.audience, facts, lessons: lessonsBlock(await loadLessons(admin, company.id)), objective, directionPart: directionPromptPart(baseDirection(dcfg, dirIn(fallback)), dcfg, inp.lang) })
          const r1 = await callClaude(key, prompt); cost += r1.cost
          let t = parseStrategy(r1.text)
          let issues = t ? strategyIssues(t, ctx) : ['resposta inválida']
          if (issues.length) {
            const r2 = await callClaude(key, `${prompt}\n\nA versão anterior foi recusada por: ${issues.join('; ')}. Reescreva usando só os fatos.`); cost += r2.cost
            t = parseStrategy(r2.text) ?? t
            issues = t ? strategyIssues(t, ctx) : issues
          }
          aiRaw = t?.raw ?? null
          if (t && !issues.length) { text = t; source = 'ia' }
          else if (t) { const s = safeText(t, ctx, fallback); text = { why: s.why, hook: s.hook }; removed = s.removed; source = 'ia' }
        })
      } catch (e) { error = e instanceof Error ? e.message.slice(0, 300) : String(e); text = fallback; source = 'fatos' }
    }

    const merged = mergeAiDirection(baseDirection(dcfg, dirIn(text)), parseAiDirection(aiRaw), ctx, dcfg, inp.lang)
    removed = [...removed, ...merged.removed]
    const problems = directionProblems(merged.direction)
    if (problems.length) error = [error, `direção: ${problems.join('; ')}`].filter(Boolean).join(' · ').slice(0, 300)
    const { error: insErr } = await admin.from('property_strategies').insert({
      id: draftId, company_id: company.id, item_id: itemId, version, status: 'draft', input_sig: inp.sig, lang: inp.lang,
      angle: inp.angle?.key ?? null, angle_label: inp.angle?.label ?? null, audience: inp.audience, why: text.why, hook: text.hook,
      facts, missing, objective, direction: merged.direction, source, removed,
      model: source === 'ia' ? MODEL_WRITE : null, cost_usd: cost ? Number(cost.toFixed(5)) : null, error,
    })
    if (insErr) {
      if (String(insErr.code) === '23505') return err('busy', 'A estratégia deste imóvel já está sendo gerada. Atualize em instantes.', 409)
      throw insErr
    }
    const { error: promErr } = await admin.rpc('promote_property_strategy', { p_id: draftId })
    if (promErr) {
      await admin.from('property_strategies').update({ status: 'failed', error: String(promErr.message).slice(0, 300) }).eq('id', draftId)
      if (String(promErr.code) === '23505') return err('busy', 'A estratégia deste imóvel já está sendo gerada. Atualize em instantes.', 409)
      throw promErr
    }
    const { data: row } = await admin.from('property_strategies').select(COLS).eq('id', draftId).single()
    return json({ ok: true, strategy: view(row), reused: false, missing })
  } catch (e) {
    console.error('property-strategy', e)
    return err('internal', 'Não consegui montar a estratégia agora. Tente de novo.', 500)
  }
})
