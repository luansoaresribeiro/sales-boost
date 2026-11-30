/**
 * virtual-staging — "Mobiliar virtualmente" uma foto REAL de cômodo vazio
 * (Higgsfield, Qwen Image 3 Edit — o mesmo motor do criativo do kit grátis).
 * Pedido do dono, 2026-10-14. Ver migration 20261016120000_virtual_staging.sql.
 *
 * Regras:
 *  - Só a partir de uma foto que já está no item do catálogo (nunca imagem
 *    inventada do zero — regra 4); a instrução proíbe mexer na arquitetura.
 *  - Custa por foto → só com plano (402 na vitrine), teto mensal por
 *    empresa (VIRTUAL_STAGING_MONTHLY_CAP, padrão 10) e o teto ÚNICO de gasto
 *    do cliente em dólar (_shared/spendCap.ts).
 *  - Nunca grava a foto no item sozinho: a tela mostra o antes/depois e o
 *    dono escolhe "usar no imóvel".
 *  - Trava 1.3c (20/11): a foto pronta passa pela conferência de arquitetura
 *    (_shared/stagingCheck.ts). Mudou teto/parede/janela/vista/piso → recusada.
 *
 * Ações (POST, JWT do dono):
 *   { action: 'start', item_id, photo_url, style } → { id }
 *   { action: 'status', id }                       → { status, ready }
 *   { action: 'video', id }                        → vídeo "vazio → mobiliado" (30/11), só de foto já aprovada
 *   { action: 'video_status', id }                 → { video_status, video_url }
 *   { action: 'result', id }                       → bytes da imagem pronta
 *     (o link da Higgsfield expira e não libera CORS; a tela recorta 4:5 e
 *     sobe no nosso Storage, igual a qualquer foto do catálogo)
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { NEW_FLOW_FROM } from '../_shared/access.ts'
import { ADDON_REQUIRED_MESSAGE, addonStatus, claimAddon, releaseAddon } from '../_shared/addonCredit.ts'
import { clipStatus, COST_PER_SECOND, HF_BASE, hfHeaders, submitClip, takeCreditHit, VIDEO_BUCKET } from '../_shared/tourEngine.ts'
import { capMessage, fitsCap, HF_EDIT_COST_USD } from '../_shared/spendCap.ts'
import { checkStaging } from '../_shared/stagingCheck.ts'
import { isCreditError, isVideoPaused, markVideoNoCredit, VIDEO_PAUSED_MESSAGE } from '../_shared/videoCredit.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const ENDPOINT = '/alibaba/qwen-image-3/edit'
const MONTHLY_CAP = Number(Deno.env.get('VIRTUAL_STAGING_MONTHLY_CAP') ?? '10') || 10
const MAX_ATTEMPTS = 2

interface StagingConfig { base: string; negative: string; styles: { key: string; prompt: string }[]; video_prompt?: string }

// Vídeo "vazio → mobiliado" (dono, 30/11): o primeiro quadro é a foto REAL do cômodo vazio e o último é a foto
// mobiliada que já passou na conferência de arquitetura. Câmera parada: só os móveis aparecem. A instrução vem da ficha
// (virtual_staging.video_prompt, regra 6); este é só o padrão genérico.
const STAGING_VIDEO_SECONDS = 5
const DEFAULT_VIDEO_PROMPT = 'Static locked-off camera, no camera movement. The furniture gradually appears in the empty room until it matches the last image. Walls, windows, doors, floor, ceiling, lighting and the view stay exactly as in the first image. Do not add, remove or move any architectural element. No people, no text.'

let creditHit = false
async function submit(headers: Record<string, string>, cfg: StagingConfig, style: string, photo: string): Promise<string | null> {
  const st = cfg.styles.find(s => s.key === style)
  try {
    const res = await fetch(`${HF_BASE}${ENDPOINT}`, {
      method: 'POST', headers, signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({ prompt: `${cfg.base} ${st?.prompt ?? ''}`.trim().slice(0, 1500), negative_prompt: cfg.negative, image_urls: [photo], resolution: '2k', aspect_ratio: '3:4', enable_thinking: false, prompt_extend: false }),
    })
    const out = await res.json().catch(() => ({})) as { request_id?: string; detail?: unknown }
    if (!res.ok || !out.request_id) {
      const why = JSON.stringify(out.detail ?? out).slice(0, 300)
      console.log('[staging] higgsfield', res.status, why)
      if (res.status === 402 || isCreditError(why)) creditHit = true
      return null
    }
    return out.request_id
  } catch (e) { console.log('[staging] envio falhou', String(e)); return null }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const admin = createClient(supabaseUrl, serviceKey)

    const bearer = req.headers.get('Authorization') ?? ''
    if (!bearer) return json({ error: 'Unauthorized' }, 401)
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: bearer } } })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Unauthorized' }, 401)
    const { data: company } = await admin.from('companies').select('id, vertical_key').eq('user_id', user.id).maybeSingle()
    if (!company) return json({ error: 'Empresa não encontrada' }, 404)
    // Adicional avulso (dono, 30/11 (4)): qualquer conta não bloqueada entra; o "start" pega 1 cômodo comprado (ou é
    // conta liberada à mão / antiga, que não paga por uso).
    const addon = await addonStatus(admin, company.id as string, 'staging', NEW_FLOW_FROM)
    if (addon.blocked) return json({ error: 'Disponível no plano', code: 'plan_required' }, 402)
    const headers = hfHeaders()
    if (!headers) return json({ error: 'Mobiliar está indisponível no momento.' }, 503)

    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const { data: pb } = await admin.from('vertical_playbooks').select('config').eq('key', company.vertical_key ?? 'generico').eq('enabled', true).maybeSingle()
    const cfg = (pb?.config as { virtual_staging?: StagingConfig } | null)?.virtual_staging
    if (!cfg?.base || !Array.isArray(cfg.styles)) return json({ error: 'Este setor não tem "mobiliar" configurado.' }, 400)

    if (body.action === 'start') {
      if (await isVideoPaused(admin)) return json({ error: VIDEO_PAUSED_MESSAGE.pt, code: 'video_paused' }, 503)
      const itemId = typeof body.item_id === 'string' ? body.item_id : ''
      const photoUrl = typeof body.photo_url === 'string' ? body.photo_url : ''
      const style = typeof body.style === 'string' && cfg.styles.some(s => s.key === body.style) ? body.style : cfg.styles[0].key
      const { data: item } = await admin.from('marketing_ai_knowledge').select('id, meta').eq('id', itemId).eq('company_id', company.id).eq('kind', 'product').maybeSingle()
      if (!item) return json({ error: 'Item do catálogo não encontrado' }, 404)
      // Só foto REAL que já está no item (nunca uma já mobiliada, nunca link de fora).
      const photos = ((item.meta as { photos?: { url: string }[] } | null)?.photos ?? []).map(p => p.url)
      if (!photos.includes(photoUrl)) return json({ error: 'Escolha uma das fotos reais deste imóvel.' }, 400)

      const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString()
      const { count } = await admin.from('virtual_staging').select('id', { count: 'exact', head: true }).eq('company_id', company.id).gte('created_at', monthStart)
      if ((count ?? 0) >= MONTHLY_CAP) return json({ error: `Você já usou as ${MONTHLY_CAP} fotos mobiliadas deste mês.`, code: 'cap' }, 429)
      const spend = await fitsCap(admin, company.id, HF_EDIT_COST_USD)
      if (!spend.ok) return json({ error: capMessage(spend.spend.cap_usd), code: 'cap' }, 429)
      let purchaseId: string | null = null
      if (!addon.exempt) {
        purchaseId = await claimAddon(admin, company.id as string, 'staging', `staging:${itemId}`)
        if (!purchaseId) return json({ error: ADDON_REQUIRED_MESSAGE.staging, code: 'addon_required', kind: 'staging' }, 402)
      }

      // Grava ANTES de enviar (e reconta): dois cliques ao mesmo tempo não
      // furam o teto do mês.
      const { data: row, error } = await admin.from('virtual_staging').insert({ company_id: company.id, item_id: item.id, source_url: photoUrl, style }).select('id').single()
      if (error) { await releaseAddon(admin, purchaseId); return json({ error: 'Não consegui começar agora.' }, 500) }
      const { count: after } = await admin.from('virtual_staging').select('id', { count: 'exact', head: true }).eq('company_id', company.id).gte('created_at', monthStart)
      if ((after ?? 0) > MONTHLY_CAP) {
        await releaseAddon(admin, purchaseId)
        await admin.from('virtual_staging').update({ status: 'failed' }).eq('id', row.id)
        return json({ error: `Você já usou as ${MONTHLY_CAP} fotos mobiliadas deste mês.`, code: 'cap' }, 429)
      }
      const jobRef = await submit(headers, cfg, style, photoUrl)
      if (!jobRef) {
        await admin.from('virtual_staging').update({ status: 'failed' }).eq('id', row.id)
        await releaseAddon(admin, purchaseId) // nada foi gerado: o cômodo comprado volta
        if (creditHit) { await markVideoNoCredit(admin, 'mobiliar cômodo'); return json({ error: VIDEO_PAUSED_MESSAGE.pt, code: 'video_paused' }, 503) }
        return json({ error: 'Não consegui começar agora. Tente de novo em alguns minutos.' }, 502)
      }
      await admin.from('virtual_staging').update({ job_ref: jobRef }).eq('id', row.id)
      return json({ ok: true, id: row.id })
    }

    const id = typeof body.id === 'string' ? body.id : ''
    const { data: row } = await admin.from('virtual_staging').select('*').eq('id', id).eq('company_id', company.id).maybeSingle()
    if (!row) return json({ error: 'Pedido não encontrado' }, 404)

    if (body.action === 'status') {
      if (row.status !== 'processing') return json({ ok: true, status: row.status, ready: row.status === 'completed' && row.arch_check?.ok === true, rejected: row.arch_check && !row.arch_check.ok ? row.arch_check.reasons : undefined })
      const res = await fetch(`${HF_BASE}/requests/${encodeURIComponent(row.job_ref)}/status`, { headers, signal: AbortSignal.timeout(20_000) })
      if (!res.ok) return json({ ok: true, status: 'processing', ready: false })
      const d = await res.json() as { status?: string; images?: { url?: string }[] }
      const url = d.images?.[0]?.url
      if (d.status === 'completed' && url) {
        // 1.3c (20/11): trava obrigatória — a IA de visão compara a foto real com a mobiliada; se a arquitetura mudou
        // (teto, parede, janela, vista, piso) ou se não deu para conferir, a foto é recusada e nunca chega ao imóvel.
        const check = await checkStaging(admin, Deno.env.get('ANTHROPIC_API_KEY') ?? '', company.id as string, row.source_url, url)
        await admin.from('virtual_staging').update({ status: check.ok ? 'completed' : 'failed', result_url: url, arch_check: check }).eq('id', row.id)
        return check.ok ? json({ ok: true, status: 'completed', ready: true }) : json({ ok: true, status: 'failed', ready: false, rejected: check.reasons })
      }
      if (['failed', 'nsfw', 'canceled'].includes(String(d.status))) {
        if (row.attempts >= MAX_ATTEMPTS) {
          await admin.from('virtual_staging').update({ status: 'failed' }).eq('id', row.id)
          return json({ ok: true, status: 'failed', ready: false })
        }
        const again = await submit(headers, cfg, row.style, row.source_url)
        await admin.from('virtual_staging').update({ attempts: row.attempts + 1, job_ref: again ?? row.job_ref, status: again ? 'processing' : 'failed' }).eq('id', row.id)
      }
      return json({ ok: true, status: 'processing', ready: false })
    }

    if (body.action === 'video') {
      if (row.status !== 'completed' || row.arch_check?.ok !== true || !row.result_url) return json({ error: 'O vídeo só sai de uma foto mobiliada aprovada.' }, 409)
      if (row.video_status === 'processing' || row.video_status === 'completed') return json({ ok: true, video_status: row.video_status, video_url: row.video_url })
      if (await isVideoPaused(admin)) return json({ error: VIDEO_PAUSED_MESSAGE.pt, code: 'video_paused' }, 503)
      const cost = STAGING_VIDEO_SECONDS * COST_PER_SECOND
      const spend = await fitsCap(admin, company.id as string, cost)
      if (!spend.ok) return json({ error: capMessage(spend.spend.cap_usd), code: 'cap' }, 429)
      const ref = await submitClip(headers, cfg.video_prompt ?? DEFAULT_VIDEO_PROMPT, row.source_url, row.result_url, STAGING_VIDEO_SECONDS)
      if (!ref) {
        if (takeCreditHit()) { await markVideoNoCredit(admin, 'vídeo do mobiliado'); return json({ error: VIDEO_PAUSED_MESSAGE.pt, code: 'video_paused' }, 503) }
        return json({ error: 'Não consegui começar o vídeo agora. Nada foi cobrado — tente de novo em alguns minutos.' }, 502)
      }
      await admin.from('virtual_staging').update({ video_job_ref: ref, video_status: 'processing', video_cost_usd: cost }).eq('id', row.id)
      return json({ ok: true, video_status: 'processing' })
    }

    if (body.action === 'video_status') {
      if (row.video_status !== 'processing' || !row.video_job_ref) return json({ ok: true, video_status: row.video_status ?? null, video_url: row.video_url ?? null })
      const st = await clipStatus(headers, row.video_job_ref)
      if (!st) return json({ ok: true, video_status: 'processing' })
      if (st.status === 'completed' && st.url) {
        // O link da Higgsfield expira: guarda o mp4 no nosso Storage.
        const mp4 = await fetch(st.url, { signal: AbortSignal.timeout(60_000) })
        if (!mp4.ok) return json({ ok: true, video_status: 'processing' })
        const path = `staging/${company.id}/${row.id}.mp4`
        const up = await admin.storage.from(VIDEO_BUCKET).upload(path, new Uint8Array(await mp4.arrayBuffer()), { contentType: 'video/mp4', upsert: true })
        if (up.error) return json({ ok: true, video_status: 'processing' })
        const url = admin.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl
        await admin.from('virtual_staging').update({ video_status: 'completed', video_url: url }).eq('id', row.id)
        return json({ ok: true, video_status: 'completed', video_url: url })
      }
      if (['failed', 'nsfw', 'canceled'].includes(st.status)) {
        await admin.from('virtual_staging').update({ video_status: 'failed' }).eq('id', row.id)
        return json({ ok: true, video_status: 'failed' })
      }
      return json({ ok: true, video_status: 'processing' })
    }

    if (body.action === 'result') {
      if (row.status !== 'completed' || !row.result_url) return json({ error: 'Ainda não ficou pronto.' }, 409)
      // Sem a conferência de arquitetura aprovada, a foto não sai (vale também para pedidos antigos, de antes da trava).
      if (row.arch_check?.ok !== true) return json({ error: 'Esta foto mudou a arquitetura do ambiente e não pode ser usada.', code: 'architecture' }, 422)
      const img = await fetch(row.result_url, { signal: AbortSignal.timeout(60_000) })
      if (!img.ok) return json({ error: 'O link da imagem expirou — peça de novo.' }, 410)
      return new Response(new Uint8Array(await img.arrayBuffer()), { headers: { ...cors, 'Content-Type': img.headers.get('content-type') ?? 'image/png', 'Cache-Control': 'no-store' } })
    }

    return json({ error: 'Ação inválida' }, 400)
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}
