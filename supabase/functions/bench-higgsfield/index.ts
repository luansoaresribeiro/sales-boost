// Benchmark F1.5 do Higgsfield pela API (dono, 09/12 (9) e (10)). Só o agente usa, com a senha interna: o banco guarda
// só o SHA-256 dela (bench_access, só service_role). Sem linha ativa, a função não abre; apagar a linha desliga. Nunca envia nada à A3 nem a clientes.
// Tudo que gasta passa pelo livro: reserve_budget (teto do dia e total) → envio → budget_accepted → status → budget_settle.
// actions:
//   upload {company_id, name, content_type, data_b64}      → imagem: post-images/renders/<empresa>/bench · mp4: videos/bench/<empresa>
//   product {company_id, product}                          → cadastra produto (sanitizeProduct, fotos da própria conta)
//   cleanup_deleted {names, bucket?}                              → apaga arquivos das empresas apagadas (deleted_companies_backup)
//   price {model, seconds, sound}                          → estimativa em US$ (tabela das páginas oficiais, 09/12)
//   submit {model, input, seconds, purpose, company_id, order_id?} → reserva (ligada ao pedido, se houver), envia, aceita (máx. 2 ao mesmo tempo)
//   status {reservation_id}                                → consulta; pronto → copia o vídeo e fecha a reserva
//   cancel {reservation_id}
//   ledger {}                                              → gasto do dia e total
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { sanitizeProduct } from '../_shared/products.ts'

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
const HF = 'https://api.higgsfield.ai'
const PROVIDER = 'higgsfield_api'
const MAX_RUNNING = 2
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' }
// Imagens no post-images (limite 5 MB); vídeos no bucket videos (só mp4, 50 MB).

// US$ por segundo, das páginas oficiais (open.higgsfield.ai/models/<slug>, 09/12). Sempre o maior valor da faixa
// usada, para a reserva nunca ficar abaixo do cobrado.
export const MODELS: Record<string, { usd_s: number; usd_s_sound?: number; images: string[]; per_image?: number }> = {
  'kling-video/v3.0/pro/image-to-video': { usd_s: 0.144, usd_s_sound: 0.144, images: ['image_url', 'last_image_url'] },
  'kling-video/o3/image-reference': { usd_s: 0.086, usd_s_sound: 0.1075, images: ['image_urls', 'first_frame_url', 'last_frame_url'] },
  'kling-video/o3/first-last-frame': { usd_s: 0.086, usd_s_sound: 0.1075, images: ['first_frame_url', 'last_frame_url'] },
  'minimax/h3-highspeed/image-to-video': { usd_s: 0.06, images: ['image_url', 'end_image_url'] },
  // Imagem (09/12 (11), passo 1 do Showcase: trocar o fundo mantendo o produto). Preço por imagem, o maior da faixa usada.
  'bytedance/seedream/v5.0/pro/edit': { usd_s: 0, per_image: 0.108, images: ['image_urls'] },
  'alibaba/qwen-image-3/edit': { usd_s: 0, per_image: 0.075, images: ['image_urls'] },
  'kling-image/v4.0/edit': { usd_s: 0, per_image: 0.063, images: ['image_urls'] },
}

export function estimate(model: string, seconds: number, sound: boolean): number | null {
  const m = MODELS[model]
  if (m?.per_image) return m.per_image
  if (!m || !Number.isInteger(seconds) || seconds < 3 || seconds > 10) return null
  return Math.round((sound && m.usd_s_sound ? m.usd_s_sound : m.usd_s) * seconds * 10000) / 10000
}

async function sha256(t: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('')
}

function sameToken(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false, error: 'POST only' }, 405)
  const url = Deno.env.get('SUPABASE_URL')!
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const given = (req.headers.get('x-bench-token') ?? '').trim()
  const { data: acc } = await admin.from('bench_access').select('token_sha256').eq('active', true)
  const digest = given.length >= 32 ? await sha256(given) : ''
  if (!digest || !(acc ?? []).some((a: { token_sha256: string }) => sameToken(a.token_sha256, digest))) return json({ ok: false, error: 'Unauthorized' }, 401)
  const cred = (Deno.env.get('HF_CREDENTIALS') ?? '').trim()
  const hf = { Authorization: `Key ${cred}`, 'Content-Type': 'application/json' }
  const pub = (path: string, bucket = 'post-images') => `${url}/storage/v1/object/public/${bucket}/${path}`
  try {
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? '')
    const company = String(body.company_id ?? '')
    const needCompany = async () => {
      if (!UUID.test(company)) return false
      const { data } = await admin.from('companies').select('id').eq('id', company).maybeSingle()
      return !!data
    }

    if (action === 'upload') {
      if (!await needCompany()) return json({ ok: false, error: 'empresa' }, 400)
      const ext = TYPES[String(body.content_type)]
      const name = String(body.name ?? '').replace(/[^a-z0-9._-]/gi, '').slice(0, 80)
      if (!ext || !name) return json({ ok: false, error: 'tipo ou nome' }, 400)
      const bytes = Uint8Array.from(atob(String(body.data_b64 ?? '')), c => c.charCodeAt(0))
      const isVideo = ext === 'mp4'
      if (!bytes.length || bytes.length > (isVideo ? 50 : 5) * 1024 * 1024) return json({ ok: false, error: 'tamanho' }, 400)
      const bucket = isVideo ? 'videos' : 'post-images'
      const path = isVideo ? `bench/${company}/${name}.mp4` : `renders/${company}/bench/${name}.${ext}`
      const { error } = await admin.storage.from(bucket).upload(path, bytes, { contentType: String(body.content_type), upsert: true })
      if (error) throw error
      return json({ ok: true, bucket, path, url: pub(path, bucket) })
    }

    if (action === 'product') {
      if (!await needCompany()) return json({ ok: false, error: 'empresa' }, 400)
      const { product, errors } = sanitizeProduct(body.product, pub(`renders/${company}/`))
      if (Object.keys(errors).length) return json({ ok: false, errors }, 400)
      const row = { company_id: company, name: product.name, summary: product.summary || null, specs: product.specs || null, photos: product.photos, cad_url: product.cad_url ?? null }
      const { data, error } = await admin.from('company_products').insert(row).select('id').single()
      if (error) throw error
      return json({ ok: true, id: data.id })
    }

    if (action === 'cleanup_deleted') {
      // names: caminhos no bucket post-images (o agente lista pelo SQL). Só apaga caminho que tem o id de uma empresa
      // apagada (deleted_companies_backup) e nenhum id de empresa que existe.
      const names = (Array.isArray(body.names) ? body.names : []).map(String).slice(0, 1000)
      const gone = new Set(((await admin.from('deleted_companies_backup').select('company_id')).data ?? []).map((g: { company_id: string }) => g.company_id))
      const alive = ((await admin.from('companies').select('id')).data ?? []).map((c: { id: string }) => c.id)
      const bucket = body.bucket === 'videos' ? 'videos' : 'post-images'
      const ok = names.filter((n: string) => n.split('/').some(seg => gone.has(seg)) && !alive.some((id: string) => n.includes(id)))
      for (let i = 0; i < ok.length; i += 100) {
        const { error } = await admin.storage.from(bucket).remove(ok.slice(i, i + 100))
        if (error) throw error
      }
      return json({ ok: true, removed: ok.length, refused: names.length - ok.length })
    }

    if (action === 'price') {
      const usd = estimate(String(body.model), Number(body.seconds), body.sound === true)
      return usd === null ? json({ ok: false, error: 'modelo ou duração' }, 400) : json({ ok: true, usd })
    }

    if (action === 'ledger') {
      const { data: day } = await admin.rpc('api_spend_used', { p_provider: PROVIDER, p_day: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) })
      const { data: total } = await admin.rpc('api_spend_used', { p_provider: PROVIDER })
      const { data: rows } = await admin.from('api_spend').select('reservation_id, purpose, ref, estimated_usd, charged_usd, state, created_at').eq('provider', PROVIDER).order('created_at', { ascending: false }).limit(50)
      return json({ ok: true, day, total, rows })
    }

    if (action === 'submit') {
      if (!cred) return json({ ok: false, error: 'sem chave do Higgsfield' }, 503)
      if (!await needCompany()) return json({ ok: false, error: 'empresa' }, 400)
      const model = String(body.model)
      const input = (body.input && typeof body.input === 'object' ? body.input : {}) as Record<string, unknown>
      const seconds = Number(input.duration)
      const usd = estimate(model, seconds, input.sound === 'on')
      if (usd === null) return json({ ok: false, error: 'modelo ou duração' }, 400)
      // Imagens só da nossa própria conta (nada de URL de fora).
      for (const k of MODELS[model].images) {
        const v = input[k]
        for (const u of Array.isArray(v) ? v : v === undefined ? [] : [v]) if (typeof u !== 'string' || !u.startsWith(pub(`renders/${company}/`))) return json({ ok: false, error: `imagem fora da conta: ${k}` }, 400)
      }
      const { count } = await admin.from('api_spend').select('reservation_id', { count: 'exact', head: true }).eq('provider', PROVIDER).in('state', ['reservado', 'aceito'])
      if ((count ?? 0) >= MAX_RUNNING) return json({ ok: false, error: 'já há 2 gerações rodando' }, 429)
      const purpose = String(body.purpose ?? 'benchmark F1.5').slice(0, 120)
      // Margem por vídeo (10/12 (19)): gasto de um pedido real fica ligado a ele — só pedido desta mesma empresa.
      const orderId = typeof body.order_id === 'string' && /^[0-9a-f-]{36}$/i.test(body.order_id) ? body.order_id : null
      if (body.order_id !== undefined && !orderId) return json({ ok: false, error: 'pedido inválido' }, 400)
      if (orderId) {
        const [{ data: v }, { data: t }] = await Promise.all([
          admin.from('presentation_requests').select('id').eq('id', orderId).eq('company_id', company).maybeSingle(),
          admin.from('tour_projects').select('id').eq('id', orderId).eq('company_id', company).maybeSingle(),
        ])
        if (!v && !t) return json({ ok: false, error: 'pedido de outra conta ou inexistente' }, 400)
      }
      const { data: rid, error: rerr } = await admin.rpc('reserve_budget', { p_provider: PROVIDER, p_estimated_usd: usd, p_purpose: purpose, p_ref: model, p_company: company })
      if (rerr) return json({ ok: false, error: rerr.message }, 402)
      if (orderId) await admin.rpc('budget_link_order', { p_reservation: rid, p_order: orderId })
      const res = await fetch(`${HF}/${model}`, { method: 'POST', headers: hf, body: JSON.stringify(input), signal: AbortSignal.timeout(30_000) })
      const out = await res.json().catch(() => ({})) as { request_id?: string }
      if (!res.ok || !out.request_id) {
        await admin.rpc('budget_settle', { p_reservation: rid, p_state: 'falhou', p_charged_usd: 0, p_note: `recusado no envio ${res.status}: ${JSON.stringify(out).slice(0, 300)}` })
        return json({ ok: false, error: 'higgsfield recusou', status: res.status, detail: out }, 502)
      }
      await admin.rpc('budget_accepted', { p_reservation: rid, p_job: out.request_id })
      return json({ ok: true, reservation_id: rid, request_id: out.request_id, estimated_usd: usd })
    }

    if (action === 'status' || action === 'cancel') {
      const rid = String(body.reservation_id ?? '')
      if (!UUID.test(rid)) return json({ ok: false, error: 'reserva' }, 400)
      const { data: row } = await admin.from('api_spend').select('*').eq('reservation_id', rid).maybeSingle()
      if (!row?.provider_job_id) return json({ ok: false, error: 'reserva sem pedido', row }, 404)
      const job = encodeURIComponent(row.provider_job_id)
      if (action === 'cancel') {
        const r = await fetch(`${HF}/requests/${job}/cancel`, { method: 'POST', headers: hf })
        return json({ ok: r.ok, status: r.status })
      }
      const r = await fetch(`${HF}/requests/${job}/status`, { headers: hf, signal: AbortSignal.timeout(20_000) })
      const d = await r.json().catch(() => ({})) as Record<string, unknown>
      const st = String(d.status ?? '')
      if (row.state !== 'aceito') return json({ ok: true, state: row.state, provider: d })
      if (st === 'completed') {
        const img = (d.images as { url?: string }[] | undefined)?.[0]?.url ?? (d.image as { url?: string } | undefined)?.url
        const v = (d.video as { url?: string } | undefined)?.url ?? img
        let stored: string | null = null
        if (v) {
          const res = await fetch(v)
          const type = img ? (res.headers.get('content-type') ?? 'image/png').split(';')[0] : 'video/mp4'
          const bytes = new Uint8Array(await res.arrayBuffer())
          const okType = TYPES[type] ? type : 'image/png'
          const bucket = img ? 'post-images' : 'videos'
          const path = img ? `renders/${row.company_id}/bench/${rid}.${TYPES[okType]}` : `bench/${row.company_id}/${rid}.mp4`
          const { error } = await admin.storage.from(bucket).upload(path, bytes, { contentType: okType, upsert: true })
          if (!error) stored = pub(path, bucket)
          else console.log('[bench] guardar', error.message)
        }
        // Cobrado = estimado (tabela) até a conciliação com o extrato do Higgsfield.
        await admin.rpc('budget_settle', { p_reservation: rid, p_state: 'concluido', p_charged_usd: row.estimated_usd, p_note: stored ? `${img ? 'imagem' : 'vídeo'}: ${stored}`.slice(0, 500) : 'sem arquivo' })
        return json({ ok: true, state: 'concluido', video: img ? null : stored, image: img ? stored : null, provider_url: v ?? null })
      }
      if (['failed', 'nsfw', 'canceled'].includes(st)) {
        await admin.rpc('budget_settle', { p_reservation: rid, p_state: 'falhou', p_charged_usd: 0, p_note: `${st}: ${JSON.stringify(d.error ?? d.detail ?? '').slice(0, 300)}` })
        return json({ ok: true, state: 'falhou', provider: d })
      }
      return json({ ok: true, state: 'aceito', provider_status: st })
    }

    return json({ ok: false, error: 'ação desconhecida' }, 400)
  } catch (e) {
    return json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 500)
  }
})
