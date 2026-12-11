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
import { agentAllowed, estimate, MODELS, PROVIDER, pollReservation, submitJob, TYPES } from '../_shared/higgsfieldApi.ts'

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Imagens no post-images (limite 5 MB); vídeos no bucket videos (só mp4, 50 MB). Preços, senha e envio: _shared/higgsfieldApi.ts.

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ ok: false, error: 'POST only' }, 405)
  const url = Deno.env.get('SUPABASE_URL')!
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  if (!await agentAllowed(admin, req)) return json({ ok: false, error: 'Unauthorized' }, 401)
  const cred = (Deno.env.get('HF_CREDENTIALS') ?? '').trim()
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
      const sent = await submitJob(admin, { model, input, usd, purpose, company, orderId })
      if (!sent.ok) return json({ ok: false, error: sent.error }, sent.status ?? 502)
      return json({ ok: true, reservation_id: sent.rid, request_id: sent.request_id, estimated_usd: usd })
    }

    if (action === 'status' || action === 'cancel') {
      const rid = String(body.reservation_id ?? '')
      if (!UUID.test(rid)) return json({ ok: false, error: 'reserva' }, 400)
      if (action === 'cancel') {
        const { data: row } = await admin.from('api_spend').select('provider_job_id').eq('reservation_id', rid).maybeSingle()
        if (!row?.provider_job_id) return json({ ok: false, error: 'reserva sem pedido' }, 404)
        const r = await fetch(`https://api.higgsfield.ai/requests/${encodeURIComponent(row.provider_job_id)}/cancel`, { method: 'POST', headers: { Authorization: `Key ${cred}` } })
        return json({ ok: r.ok, status: r.status })
      }
      const p = await pollReservation(admin, rid, 'bench')
      if (p.state === 'sem_pedido') return json({ ok: false, error: 'reserva sem pedido' }, 404)
      if (p.state === 'concluido') return json({ ok: true, state: 'concluido', video: p.kind === 'video' ? p.url : null, image: p.kind === 'image' ? p.url : null, provider_url: (p.provider as { url?: string } | null)?.url ?? null })
      return json({ ok: true, state: p.state, provider: p.provider })
    }

    return json({ ok: false, error: 'ação desconhecida' }, 400)
  } catch (e) {
    return json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 500)
  }
})
