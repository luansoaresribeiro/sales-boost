// P3 (dono 24/11): estados do lead até a visita, na tela. Espelha supabase/functions/_shared/leadQualify.ts (prazo de
// contestação e motivos). Função PURA; teste em scripts/test-lead-qualify.mjs.
export const CONTEST_DAYS = 7
export const CONTEST_REASONS = ['contato_invalido', 'duplicado', 'nao_comprador', 'spam'] as const

export interface LeadQS {
  delivered_at: string | null; qualified_at: string | null; qualify_failed: string[] | null
  in_conversation_at: string | null; visit_at: string | null; visit_done_at: string | null
  contested_at: string | null; contest_reason: string | null
}

export const LEAD_TX = {
  pt: {
    qualified: '✓ Lead qualificado', notQualified: 'Não qualificado', pending: 'Qualificação ainda não conferida',
    missing: { contato: 'contato válido', consentimento: 'consentimento', imovel: 'imóvel disponível', origem: 'link de origem', repetido: 'não repetido em 30 dias', entregue: 'data de entrega' } as Record<string, string>,
    talk: 'Em conversa', visit: 'Visita marcada', done: 'Visita realizada', contest: 'Contestar',
    visitDate: 'Data da visita', save: 'Salvar', cancel: 'Cancelar', contestedAs: 'Contestado',
    reasons: { contato_invalido: 'Contato inválido', duplicado: 'Duplicado', nao_comprador: 'Não é comprador/locatário', spam: 'Spam' } as Record<string, string>,
    contestHint: 'Só até 7 dias depois de o lead chegar, uma vez.', fail: 'Não deu para salvar. Tente de novo.',
  },
  en: {
    qualified: '✓ Qualified lead', notQualified: 'Not qualified', pending: 'Qualification not checked yet',
    missing: { contato: 'valid contact', consentimento: 'consent', imovel: 'available property', origem: 'source link', repetido: 'not repeated in 30 days', entregue: 'delivery date' } as Record<string, string>,
    talk: 'In conversation', visit: 'Visit scheduled', done: 'Visit done', contest: 'Dispute',
    visitDate: 'Visit date', save: 'Save', cancel: 'Cancel', contestedAs: 'Disputed',
    reasons: { contato_invalido: 'Invalid contact', duplicado: 'Duplicate', nao_comprador: 'Not a buyer/renter', spam: 'Spam' } as Record<string, string>,
    contestHint: 'Only up to 7 days after the lead arrives, once.', fail: 'Could not save. Try again.',
  },
} as const

export function canContestLead(q: Pick<LeadQS, 'delivered_at' | 'contested_at'>, nowMs = Date.now()): boolean {
  if (q.contested_at || !q.delivered_at) return false
  const at = Date.parse(q.delivered_at)
  return Number.isFinite(at) && nowMs - at <= CONTEST_DAYS * 86_400_000
}

/** Frase da qualificação: "✓ Lead qualificado" ou "Não qualificado — falta: …". */
export function qualifyLine(q: Pick<LeadQS, 'qualified_at' | 'qualify_failed' | 'delivered_at'>, lang: 'pt' | 'en'): { ok: boolean | null; text: string } {
  const t = LEAD_TX[lang]
  if (q.qualified_at) return { ok: true, text: t.qualified }
  if (!q.delivered_at) return { ok: null, text: t.pending }
  const miss = (q.qualify_failed ?? []).map(k => t.missing[k] ?? k)
  return { ok: false, text: miss.length ? `${t.notQualified} — ${lang === 'en' ? 'missing' : 'falta'}: ${miss.join(', ')}` : t.notQualified }
}
