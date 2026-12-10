// Aprendizado dos testes (dono, 09/12 (6)): o agente registra cada teste e PROPÕE aprendizados (✅ funciona / ❌ evitar);
// só o dono confirma ("Você confirma"), e aí o aprendizado vira regra da receita no Fluxo. Nada é apagado: descartado
// fica guardado. Regras puras para a função flow-learnings e a tela; cópia idêntica em supabase/functions/_shared/.
import { average, type Scores, validScores } from './qualityScore.ts'

export type Family = 'apresentacao' | 'showcase' | 'tour' | 'comercial'
export type Verdict = 'acertou' | 'parcial' | 'errou'
export type LearningKind = 'funciona' | 'evitar'
export type LearningStatus = 'proposto' | 'confirmado' | 'descartado'

export interface FlowTest { id: string; family: Family; video_type: string | null; scene: string | null; title: string; request: Record<string, unknown>; result_url: string | null; credits: number; verdict: Verdict; analysis: string; scores?: Scores | null; created_at: string }
export interface FlowLearning { id: string; family: Family; video_type: string | null; kind: LearningKind; rule: string; why: string; test_id: string | null; status: LearningStatus; decided_at: string | null; created_at: string }

export const VERDICT_LABEL: Record<Verdict, string> = { acertou: '✅ Acertou', parcial: '◐ Parcial', errou: '❌ Errou' }
export const STATUS_LABEL: Record<LearningStatus, string> = { proposto: 'Proposto', confirmado: 'Regra', descartado: 'Descartado' }

/** Só o dono decide, e só a partir de "proposto"; uma regra confirmada pode voltar a proposto (desfazer). */
export function canDecide(from: LearningStatus, to: LearningStatus): boolean {
  if (from === 'proposto') return to === 'confirmado' || to === 'descartado'
  return to === 'proposto'
}

/** O que o Fluxo mostra de uma família: regras confirmadas (o storyboard lê), propostas esperando o dono e os testes. */
export function flowFor(family: Family, tests: FlowTest[], learnings: FlowLearning[]) {
  const mine = learnings.filter(l => l.family === family)
  const rules = mine.filter(l => l.status === 'confirmado')
  const t = tests.filter(x => x.family === family)
  return {
    works: rules.filter(l => l.kind === 'funciona'),
    avoid: rules.filter(l => l.kind === 'evitar'),
    proposed: mine.filter(l => l.status === 'proposto'),
    discarded: mine.filter(l => l.status === 'descartado'),
    tests: t,
    score: {
      total: t.length, ok: t.filter(x => x.verdict === 'acertou').length, credits: Math.round(t.reduce((s, x) => s + Number(x.credits || 0), 0) * 100) / 100,
      // média das notas criativas (09/12 (7)) dos testes que já têm nota; null quando nenhum tem
      avg: (() => { const sc = t.map(x => x.scores).filter(validScores); return sc.length ? Math.round(sc.reduce((a, x) => a + average(x), 0) / sc.length * 100) / 100 : null })(),
    },
  }
}
