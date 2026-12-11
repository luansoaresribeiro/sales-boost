// Envio e consulta ao Higgsfield com um banco e um Higgsfield FALSOS (sem gasto). Roda:
//   deno run --allow-env scripts/sim-higgsfield-api.ts
// Confere: reserva no livro → liga ao pedido → envia → aceito; recusa fecha sem cobrança; máx. 2 ao mesmo tempo;
// pronto copia o arquivo para o nosso armazenamento e fecha pelo estimado; falhou fecha sem cobrança.
Deno.env.set('SUPABASE_URL', 'https://x.supabase.co'); Deno.env.set('HF_CREDENTIALS', 'fake:fake')
const { submitJob, pollReservation, estimate } = await import('../supabase/functions/_shared/higgsfieldApi.ts')
let n = 0
const ok = (m: string, c: boolean) => { if (!c) { console.error('FALHOU -', m); Deno.exit(1) } n++; console.log('ok -', m) }

type Row = Record<string, unknown>
function fakeAdmin() {
  const rows: Row[] = [], rpc: [string, Row][] = [], uploads: string[] = []
  let k = 0
  const q = (filters: [string, unknown][] = []) => ({
    select: (_c: string, o?: { count?: string }) => { const b = q(filters); return o?.count ? { eq: (a: string, v: unknown) => ({ in: (_a: string, vs: unknown[]) => Promise.resolve({ count: rows.filter(r => r[a] === v && vs.includes(r.state)).length }) }) } : b },
    eq: (a: string, v: unknown) => q([...filters, [a, v]]),
    maybeSingle: () => Promise.resolve({ data: rows.find(r => filters.every(([a, v]) => r[a] === v)) ?? null }),
  })
  return {
    rows, rpc, uploads,
    from: (_t: string) => q(),
    storage: { from: (b: string) => ({ upload: (p: string) => { uploads.push(`${b}/${p}`); return Promise.resolve({ error: null }) } }) },
    rpc: (name: string, a: Row) => {
      rpc.push([name, a])
      if (name === 'reserve_budget') { const id = `r${++k}`; rows.push({ reservation_id: id, provider: a.p_provider, state: 'reservado', estimated_usd: a.p_estimated_usd, company_id: a.p_company }); return Promise.resolve({ data: id, error: null }) }
      const row = rows.find(r => r.reservation_id === a.p_reservation)
      if (name === 'budget_accepted' && row) { row.state = 'aceito'; row.provider_job_id = a.p_job }
      if (name === 'budget_settle' && row) { row.state = a.p_state; row.charged_usd = a.p_charged_usd }
      if (name === 'budget_link_order' && row) row.order_id = a.p_order
      return Promise.resolve({ data: null, error: null })
    },
  }
}
let hfMode = 'ok'
globalThis.fetch = ((u: string, init?: RequestInit) => {
  const url = String(u)
  if (url.endsWith('/status')) return Promise.resolve(new Response(JSON.stringify(hfMode === 'fail' ? { status: 'failed' } : { status: 'completed', video: { url: 'https://cdn.fake/v.mp4' } })))
  if (url.startsWith('https://cdn.fake/')) return Promise.resolve(new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'video/mp4' } }))
  if (hfMode === 'refuse') return Promise.resolve(new Response('{"detail":"no"}', { status: 422 }))
  return Promise.resolve(new Response(JSON.stringify({ request_id: `job-${JSON.parse(String(init?.body)).prompt}` })))
}) as typeof fetch

const admin = fakeAdmin()
const usd = estimate('kling-video/v3.0/pro/image-to-video', 5, false)!
ok('tomada de 5 s no Kling = US$ 0,72 (tabela)', usd === 0.72)
const a = await submitJob(admin, { model: 'kling-video/v3.0/pro/image-to-video', input: { prompt: 'a' }, usd, purpose: 't', company: 'c1', orderId: 'o1' })
ok('envio: reserva, liga ao pedido e marca aceito', a.ok && admin.rows[0].state === 'aceito' && admin.rows[0].order_id === 'o1' && admin.rows[0].provider_job_id === 'job-a')
await submitJob(admin, { model: 'm', input: { prompt: 'b' }, usd, purpose: 't', company: 'c1' })
const c = await submitJob(admin, { model: 'm', input: { prompt: 'c' }, usd, purpose: 't', company: 'c1' })
ok('no máximo 2 rodando: o 3º espera sem reservar', !c.ok && c.status === 429 && admin.rows.length === 2)
const p = await pollReservation(admin, 'r1', 'engine/o1')
ok('pronto: copia o vídeo para videos/engine/o1/<empresa>/ e fecha pelo estimado', p.state === 'concluido' && admin.uploads[0] === 'videos/engine/o1/c1/r1.mp4' && admin.rows[0].state === 'concluido' && admin.rows[0].charged_usd === 0.72)
hfMode = 'fail'
const f = await pollReservation(admin, 'r2', 'engine/o1')
ok('falhou: fecha sem cobrança', f.state === 'falhou' && admin.rows[1].charged_usd === 0)
hfMode = 'refuse'
const x = await submitJob(admin, { model: 'm', input: { prompt: 'd' }, usd, purpose: 't', company: 'c1' })
ok('recusado no envio: a reserva fecha sem cobrança', !x.ok && admin.rows[2].state === 'falhou' && admin.rows[2].charged_usd === 0)
console.log(`\n${n} ok`)
