// Checagem criativa com nota (dono, 09/12 (7)): além da checagem técnica (texto, logo, duração, formato, quadro preto), cada
// vídeo recebe nota de 1 a 5 em 8 critérios. Vai sozinho ao cliente com MÉDIA ≥ 4 e NENHUM critério abaixo de 3. Abaixo
// disso, refaz só as cenas fracas (dentro do teto); se ainda não passar, segura e avisa o dono. Cena de alto risco (produto
// girando, nível 2/3) sempre vai para o dono olhar. Puro; cópia idêntica em supabase/functions/_shared/.
export const CRITERIA = ['cinematografia', 'luz', 'consistencia', 'materiais', 'movimento', 'edicao', 'som', 'marca'] as const
export type Criterion = typeof CRITERIA[number]
export type Scores = Record<Criterion, number>
export const CRITERION_LABEL: Record<Criterion, string> = {
  cinematografia: 'Câmera e enquadramento', luz: 'Luz', consistencia: 'Consistência visual', materiais: 'Materiais e texturas',
  movimento: 'Movimento', edicao: 'Edição e ritmo', som: 'Som (música, ambiente, efeitos)', marca: 'Marca (tipografia e logo)',
}
export const MIN_AVERAGE = 4
export const MIN_EACH = 3

/** Checagem técnica ampliada (09/12 (7)): o que o agente mede antes da nota criativa. */
export const TECH_CHECKS = [
  'Texto da tela = blueprint, letra por letra', 'Logo presente, sem fundo, no canto (quando ligado)', 'Duração e formato certos',
  'Resolução e quadros por segundo certos', 'Sem quadro preto, congelado ou cintilando', 'Sem salto de câmera nem transição brusca',
  'Sem objeto deformado ou duplicado', 'Áudio: volume equilibrado, sem corte', 'Sem narração',
] as const

export function validScores(x: unknown): x is Scores {
  if (!x || typeof x !== 'object') return false
  return CRITERIA.every(c => { const v = (x as Record<string, unknown>)[c]; return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5 })
}
export const average = (s: Scores) => Math.round((CRITERIA.reduce((a, c) => a + s[c], 0) / CRITERIA.length) * 100) / 100
export const weakCriteria = (s: Scores) => CRITERIA.filter(c => s[c] < MIN_EACH)

export type Verdict = 'entregar' | 'refazer' | 'segurar'
/** O que fazer com o vídeo: entregar sozinho, refazer as cenas fracas (ainda há tentativa e teto) ou segurar e avisar o dono. */
export function deliveryVerdict(o: { scores: Scores; techOk: boolean; highRisk: boolean; retriesLeft: number; withinBudget: boolean }): { verdict: Verdict; why: string } {
  if (!o.techOk) return o.retriesLeft > 0 && o.withinBudget ? { verdict: 'refazer', why: 'checagem técnica falhou' } : { verdict: 'segurar', why: 'checagem técnica falhou e acabaram as tentativas ou o teto' }
  const avg = average(o.scores)
  const weak = weakCriteria(o.scores)
  const pass = avg >= MIN_AVERAGE && weak.length === 0
  if (!pass) {
    const why = `nota ${avg.toLocaleString('pt-BR')}${weak.length ? `; abaixo de ${MIN_EACH}: ${weak.map(c => CRITERION_LABEL[c]).join(', ')}` : ''}`
    return o.retriesLeft > 0 && o.withinBudget ? { verdict: 'refazer', why } : { verdict: 'segurar', why: `${why}; sem tentativa ou teto para refazer` }
  }
  if (o.highRisk) return { verdict: 'segurar', why: `nota ${avg.toLocaleString('pt-BR')}, mas tem cena de alto risco: o dono olha antes` }
  return { verdict: 'entregar', why: `nota ${avg.toLocaleString('pt-BR')}, nenhum critério abaixo de ${MIN_EACH}` }
}
