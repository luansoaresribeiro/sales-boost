// P3 — lead qualificado (regra aprovada pelo dono em 24/11: "proposta do doc", docs/CONVERSION.md).
// Lead qualificado = critérios 1 a 6. É a única base possível para cobrança futura, então só o SISTEMA marca
// (qualified_at / qualify_failed). A imobiliária pode contestar em até CONTEST_DAYS dias, com motivo fechado.
// Funções PURAS + 1 helper de banco. Teste: scripts/test-lead-qualify.mjs.

export const DEDUPE_DAYS = 30
export const CONTEST_DAYS = 7
export const CONTEST_REASONS = ['contato_invalido', 'duplicado', 'nao_comprador', 'spam'] as const
export type ContestReason = typeof CONTEST_REASONS[number]

export type Criterion = 'contato' | 'consentimento' | 'imovel' | 'origem' | 'repetido' | 'entregue'

export interface QualifyInput {
  contact: string | null | undefined
  consentAt: string | null | undefined
  itemId: string | null | undefined
  itemAvailable: boolean | null      // null = sem imóvel ou não deu para conferir
  linkId: string | null | undefined
  duplicate: boolean                 // mesmo contato + mesma imobiliária nos últimos DEDUPE_DAYS dias
  deliveredAt: string | null | undefined
}

/** Contato válido: e-mail em formato válido ou telefone com DDD (10 a 13 dígitos). ID do Instagram não passa. */
export function validContact(raw: unknown): boolean {
  const s = String(raw ?? '').trim()
  if (!s) return false
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return true
  if (/[a-z]/i.test(s)) return false
  const digits = s.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 13
}

/** Mesmo contato escrito de jeitos diferentes vira a mesma chave (e-mail em minúsculas; telefone só dígitos, sem 55). */
export function contactKey(raw: unknown): string {
  const s = String(raw ?? '').trim().toLowerCase()
  if (s.includes('@')) return s
  const d = s.replace(/\D/g, '')
  return d.length >= 12 && d.startsWith('55') ? d.slice(2) : d
}

export function qualifyLead(i: QualifyInput): { valid: boolean; qualified: boolean; failed: Criterion[] } {
  const failed: Criterion[] = []
  if (!validContact(i.contact)) failed.push('contato')
  if (!i.consentAt) failed.push('consentimento')
  if (!i.itemId || i.itemAvailable !== true) failed.push('imovel')
  if (!i.linkId) failed.push('origem')
  if (i.duplicate) failed.push('repetido')
  if (!i.deliveredAt) failed.push('entregue')
  const valid = !failed.includes('contato') && !failed.includes('consentimento')
  return { valid, qualified: failed.length === 0, failed }
}

/** A imobiliária ainda pode contestar? Até CONTEST_DAYS dias depois de o lead chegar, e uma vez só. */
export function canContest(deliveredAt: string | null | undefined, contestedAt: string | null | undefined, nowMs = Date.now()): boolean {
  if (contestedAt || !deliveredAt) return false
  const at = Date.parse(deliveredAt)
  return Number.isFinite(at) && nowMs - at <= CONTEST_DAYS * 86_400_000
}

// deno-lint-ignore no-explicit-any
type Admin = { from: (t: string) => any }

/**
 * Confere o lead recém-criado e grava o resultado (delivered_at, valid_at, qualified_at, qualify_failed).
 * Chamado logo depois de cada insert em `leads`. Nunca lança: erro só vai para o log.
 */
export async function qualifyLeadRow(admin: Admin, leadId: string, itemAvailable: (companyId: string, itemId: string) => Promise<boolean | null>): Promise<void> {
  try {
    const { data: l } = await admin.from('leads').select('id, company_id, contact, consent_at, item_id, link_id, created_at, delivered_at').eq('id', leadId).maybeSingle()
    if (!l) return
    const deliveredAt = (l.delivered_at as string | null) ?? (l.created_at as string | null) ?? new Date().toISOString()
    const key = contactKey(l.contact)
    let duplicate = false
    if (key) {
      const since = new Date(Date.parse(deliveredAt) - DEDUPE_DAYS * 86_400_000).toISOString()
      const { data: prev } = await admin.from('leads').select('id, contact').eq('company_id', l.company_id).neq('id', l.id).gte('created_at', since).lte('created_at', l.created_at).limit(500)
      duplicate = ((prev ?? []) as { contact: string | null }[]).some(p => contactKey(p.contact) === key)
    }
    const avail = l.item_id ? await itemAvailable(l.company_id as string, l.item_id as string) : null
    const r = qualifyLead({ contact: l.contact, consentAt: l.consent_at, itemId: l.item_id, itemAvailable: avail, linkId: l.link_id, duplicate, deliveredAt })
    const now = new Date().toISOString()
    await admin.from('leads').update({
      delivered_at: deliveredAt,
      valid_at: r.valid ? now : null,
      qualified_at: r.qualified ? now : null,
      qualify_failed: r.failed,
    }).eq('id', l.id)
  } catch (e) { console.log('[lead_qualify] falhou', leadId, String(e)) }
}
