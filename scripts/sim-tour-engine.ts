// Simulação do motor do tour com um Higgsfield FALSO (sem gasto). Roda: deno run --allow-env scripts/sim-tour-engine.ts
// Confere que as partes criadas por tour-produce (partToClips) são entendidas pelo motor que já existe (pollClips):
// envio de cada cena (foto inicial, foto final na caminhada, duração, prompt), cena que falha não é refeita sozinha,
// "Refazer cena" reenvia só aquela, e o fim devolve as URLs na ordem do roteiro para a montagem.
Deno.env.set('HF_CREDENTIALS', 'fake:fake')
const { pollClips, hfHeaders } = await import('../supabase/functions/_shared/tourEngine.ts')
const { partToClips, redoClip, spentUsd, partState } = await import('../supabase/functions/_shared/tourProduction.ts')
let n = 0
const ok = (m: string, c: boolean) => { if (!c) { console.error('FALHOU -', m); Deno.exit(1) } n++; console.log('ok -', m) }
const U = (i: number) => `https://x.supabase.co/storage/v1/object/public/post-images/renders/c1/catalog-${i}.jpg`
const b = { prompt: 'slow forward dolly', negative: 'Do not add doors.' }
const { photos, clips } = partToClips([
  { position: 1, part: 1, kind: 'ambiente', seconds: 5, start_photo_url: U(1), end_photo_url: null, brief: b },
  { position: 2, part: 1, kind: 'caminhada', seconds: 6, start_photo_url: U(1), end_photo_url: U(2), brief: b },
  { position: 3, part: 1, kind: 'ambiente', seconds: 5, start_photo_url: U(2), end_photo_url: null, brief: b },
])
const sent: Record<string, unknown>[] = []
const state = new Map<string, string>()
let failScene2 = true
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input)
  if (init?.method === 'POST') {
    const body = JSON.parse(String(init.body)); sent.push(body)
    const id = `req${sent.length}`
    state.set(id, body.last_image_url && failScene2 ? 'failed' : 'completed')
    if (body.last_image_url) failScene2 = false
    return new Response(JSON.stringify({ request_id: id }), { status: 200 })
  }
  const id = decodeURIComponent(url.split('/requests/')[1].split('/')[0])
  const st = state.get(id)!
  return new Response(JSON.stringify(st === 'completed' ? { status: 'completed', video: { url: `https://cdn.example/${id}.mp4` } } : { status: 'failed', error: 'generation failed' }), { status: 200 })
}) as typeof fetch

const h = hfHeaders()!
ok('motor com chave (falsa) pronto', !!h)
ok('antes do primeiro tick nada foi enviado', sent.length === 0 && partState('generating', clips) === 'fila')
let r = await pollClips(h, 'default', photos, clips)
ok('1º tick envia as 3 cenas', sent.length === 3)
ok('cena de ambiente vai só com a foto inicial e 5 s', sent[0].image_url === U(1) && !('last_image_url' in sent[0]) && sent[0].duration === 5)
ok('caminhada vai com foto inicial e final e 6 s', sent[1].image_url === U(1) && sent[1].last_image_url === U(2) && sent[1].duration === 6)
ok('restrições vão no texto e sem som', String(sent[0].prompt).includes('Do not add doors') && sent[0].sound === 'off')
r = await pollClips(h, 'default', photos, clips)
ok('2º tick: cenas 1 e 3 prontas, caminhada falhou e NÃO foi reenviada', r.done === 2 && r.failed && clips[1].status === 'failed' && sent.length === 3)
ok('gasto conta as 2 prontas + a gerada que falhou', spentUsd(clips) === Math.round(16 * 0.084 * 100) / 100)
const again = redoClip(clips, 1)
r = await pollClips(h, 'default', photos, again)
ok('"Refazer cena" reenvia só a caminhada', sent.length === 4 && sent[3].last_image_url === U(2))
r = await pollClips(h, 'default', photos, again)
ok('tudo pronto: URLs na ordem do roteiro para o estúdio montar', !r.failed && r.done === 3 && r.urls.join(',') === ['https://cdn.example/req1.mp4', 'https://cdn.example/req4.mp4', 'https://cdn.example/req3.mp4'].join(','))
console.log(`\n${n} ok`)
