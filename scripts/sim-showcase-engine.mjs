// Simulação do motor do vídeo do produto com um Higgsfield FALSO (sem gasto, nada sai daqui).
// Roda: node --experimental-strip-types scripts/sim-showcase-engine.mjs — mostra, passo a passo, um pedido da bancada da A3
// indo do pedido à entrega, e os casos em que o motor refaz ou segura com o dono.
import { startOrder, nextJobs, advance } from '../src/lib/showcaseEngine.ts'

export const BANCADA = { name: 'bancada de banheiro com duas cubas quadradas taupe e frontão', specs: 'pedra bege com veio linear, borda frontal grossa',
  photos: [{ url: 'https://x.supabase.co/storage/v1/object/public/post-images/renders/a3/prod-frente.jpg', role: 'frente' }, { url: 'https://x.supabase.co/storage/v1/object/public/post-images/renders/a3/prod-detalhe.jpg', role: 'detalhe' }] }
const GOOD = { composicao: 5, luz: 4, realismo: 4, fidelidade: 5, artefatos: 5, continuidade: 4, valor: 4 }

/**
 * Dirige um pedido até o fim. `judge` decide cada portão: still(job, attempt) → BaseCheck; take(job, attempt) → {ok, reasons};
 * film() → {scores, autoFail}. O provedor falso devolve uma URL para cada envio (ou falha, se `fail(job, attempt)`).
 */
export function drive(order, judge = {}) {
  let s = startOrder(order), guard = 0
  const sent = []
  while (!['segura', 'entregue'].includes(s.stage) && guard++ < 200) {
    if (s.stage === 'visual') { const v = judge.film?.() ?? { scores: GOOD, autoFail: [] }; s = advance(s, { type: 'portao_c', ...v }); continue }
    const batch = nextJobs(s)
    if (!batch.length) break
    for (const j of batch) { s = advance(s, { type: 'enviado', job: j.id }); sent.push(j.id) }
    for (const j of batch) {
      const cur = s.jobs.find(x => x.id === j.id), n = cur.attempts
      if (judge.fail?.(cur, n)) { s = advance(s, { type: 'falhou', job: j.id, error: 'timeout' }); continue }
      s = advance(s, { type: 'pronto', job: j.id, url: `https://fake.higgsfield/${j.id}-${n}.${j.kind === 'still' ? 'png' : 'mp4'}` })
      if (cur.kind === 'still') s = advance(s, { type: 'portao_a', job: j.id, check: judge.still?.(cur, n) ?? { fidelityOk: true, angleSeen: cur.base, lightOk: true } })
      else s = advance(s, { type: 'portao_b', job: j.id, ...(judge.take?.(cur, n) ?? { ok: true, reasons: [] }) })
      if (s.stage === 'segura') break
    }
  }
  return { s, sent }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const show = (title, r) => { console.log(`\n== ${title}\n   etapa final: ${r.s.stage}${r.s.hold ? ` (${r.s.hold})` : ''} · gasto simulado US$ ${r.s.spentUsd.toFixed(2)} de estimados US$ ${r.s.estimateUsd.toFixed(2)} · ${r.sent.length} envios`); r.s.log.forEach(l => console.log('   ·', l)) }
  const o = { id: 'sim-1', seed: 21, product: BANCADA, scene: 'auto', history: [] }
  show('Pedido normal (tudo aprovado)', drive(o))
  show('Foto "de cima" saiu em 3/4 na 1ª vez', drive(o, { still: (j, n) => ({ fidelityOk: true, angleSeen: j.base === 'cima' && n === 1 ? 'tres_quartos' : j.base, lightOk: true }) }))
  show('Tomada quase parada nas 2 tentativas', drive(o, { take: (j) => j.id === 'tomada-3' ? { ok: false, reasons: ['quase parada (total 0,05 < 0,12)'] } : { ok: true, reasons: [] } }))
  show('Cuba trocada no filme montado', drive(o, { film: () => ({ scores: { ...GOOD, fidelidade: 1 }, autoFail: ['pecas'] }) }))
  show('Cenário ainda sem receita (estúdio claro)', drive({ ...o, scene: 'estudio_claro' }))
}
