// Higgsfield pela API — o que bench-higgsfield e showcase-produce usam juntos (10/12 (20)): tabela de preço das páginas
// oficiais, senha interna do agente (só o SHA-256 no banco, bench_access) e a consulta de um pedido que, pronto, copia o
// arquivo para o nosso armazenamento e fecha a reserva no livro (budget_settle). Tudo que gasta passa pelo livro.
// deno-lint-ignore no-explicit-any
type Admin = any

export const HF = 'https://api.higgsfield.ai'
export const PROVIDER = 'higgsfield_api'
export const MAX_RUNNING = 2
export const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' }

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
/** A senha interna do agente (cabeçalho x-bench-token) confere com uma linha ativa de bench_access? */
export async function agentAllowed(admin: Admin, req: Request): Promise<boolean> {
  const given = (req.headers.get('x-bench-token') ?? '').trim()
  if (given.length < 32) return false
  const { data } = await admin.from('bench_access').select('token_sha256').eq('active', true)
  const digest = await sha256(given)
  return (data ?? []).some((a: { token_sha256: string }) => sameToken(a.token_sha256, digest))
}

export const hfHeaders = () => ({ Authorization: `Key ${(Deno.env.get('HF_CREDENTIALS') ?? '').trim()}`, 'Content-Type': 'application/json' })

/**
 * Consulta uma reserva aceita. Pronto → copia o arquivo (imagem em post-images/renders/<empresa>/<pasta>/, vídeo em
 * videos/<pasta>/<empresa>/) e fecha a reserva pelo estimado (até a conciliação). Falhou → fecha sem cobrança.
 */
export async function pollReservation(admin: Admin, rid: string, folder: string): Promise<{ state: string; url: string | null; kind: 'image' | 'video' | null; provider: unknown }> {
  const url = Deno.env.get('SUPABASE_URL')!
  const pub = (path: string, bucket: string) => `${url}/storage/v1/object/public/${bucket}/${path}`
  const { data: row } = await admin.from('api_spend').select('*').eq('reservation_id', rid).maybeSingle()
  if (!row?.provider_job_id) return { state: 'sem_pedido', url: null, kind: null, provider: null }
  const r = await fetch(`${HF}/requests/${encodeURIComponent(row.provider_job_id)}/status`, { headers: hfHeaders(), signal: AbortSignal.timeout(20_000) })
  const d = await r.json().catch(() => ({})) as Record<string, unknown>
  const st = String(d.status ?? '')
  if (row.state !== 'aceito') return { state: row.state, url: null, kind: null, provider: d }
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
      const path = img ? `renders/${row.company_id}/${folder}/${rid}.${TYPES[okType]}` : `${folder}/${row.company_id}/${rid}.mp4`
      const { error } = await admin.storage.from(bucket).upload(path, bytes, { contentType: okType, upsert: true })
      if (!error) stored = pub(path, bucket)
      else console.log('[higgsfield] guardar', error.message)
    }
    await admin.rpc('budget_settle', { p_reservation: rid, p_state: 'concluido', p_charged_usd: row.estimated_usd, p_note: stored ? `${img ? 'imagem' : 'vídeo'}: ${stored}`.slice(0, 500) : 'sem arquivo' })
    return { state: 'concluido', url: stored, kind: img ? 'image' : 'video', provider: { url: v ?? null } }
  }
  if (['failed', 'nsfw', 'canceled'].includes(st)) {
    await admin.rpc('budget_settle', { p_reservation: rid, p_state: 'falhou', p_charged_usd: 0, p_note: `${st}: ${JSON.stringify(d.error ?? d.detail ?? '').slice(0, 300)}` })
    return { state: 'falhou', url: null, kind: null, provider: d }
  }
  return { state: 'aceito', url: null, kind: null, provider: st }
}

/** Reserva no livro (ligada ao pedido), envia e marca aceito. Recusa → fecha a reserva sem cobrança. */
export async function submitJob(admin: Admin, o: { model: string; input: Record<string, unknown>; usd: number; purpose: string; company: string; orderId?: string | null }): Promise<{ ok: true; rid: string; request_id: string } | { ok: false; error: string; status?: number }> {
  const { count } = await admin.from('api_spend').select('reservation_id', { count: 'exact', head: true }).eq('provider', PROVIDER).in('state', ['reservado', 'aceito'])
  if ((count ?? 0) >= MAX_RUNNING) return { ok: false, error: 'já há 2 gerações rodando', status: 429 }
  const { data: rid, error: rerr } = await admin.rpc('reserve_budget', { p_provider: PROVIDER, p_estimated_usd: o.usd, p_purpose: o.purpose.slice(0, 120), p_ref: o.model, p_company: o.company })
  if (rerr) return { ok: false, error: rerr.message, status: 402 }
  if (o.orderId) await admin.rpc('budget_link_order', { p_reservation: rid, p_order: o.orderId })
  const res = await fetch(`${HF}/${o.model}`, { method: 'POST', headers: hfHeaders(), body: JSON.stringify(o.input), signal: AbortSignal.timeout(30_000) })
  const out = await res.json().catch(() => ({})) as { request_id?: string }
  if (!res.ok || !out.request_id) {
    await admin.rpc('budget_settle', { p_reservation: rid, p_state: 'falhou', p_charged_usd: 0, p_note: `recusado no envio ${res.status}: ${JSON.stringify(out).slice(0, 300)}` })
    return { ok: false, error: 'higgsfield recusou', status: 502 }
  }
  await admin.rpc('budget_accepted', { p_reservation: rid, p_job: out.request_id })
  return { ok: true, rid, request_id: out.request_id }
}
