// Serviços adicionais avulsos (dono, 30/11 (4) — docs/DECISIONS.md "Preços: R$ 199 por mês e adicionais para qualquer
// conta"). Qualquer conta compra, com ou sem a mensalidade; quem assina paga menos:
//   tour do imóvel inteiro R$ 97 (assinante R$ 67) · mobiliar R$ 19 por cômodo (assinante R$ 12).
// Cada compra é 1 uso (tabela addon_purchases, gravada pelo stripe-webhook). O uso é "pego" ANTES de gastar com o
// fornecedor e devolvido se a geração nem começou. Contas liberadas à mão (testes, A3) e as antigas (antes do fluxo
// novo) não pagam por uso — como já valia para a plataforma completa.
//
// A parte pura (addonExempt, addonLookupKey, ADDON_PRICE_CENTS) é testada em scripts/test-addon-credit.mjs.
// deno-lint-ignore-file no-explicit-any

export type AddonKind = 'tour' | 'staging'
export const ADDON_KINDS: AddonKind[] = ['tour', 'staging']

export const ADDON_PRICE_CENTS: Record<AddonKind, { full: number; member: number }> = {
  tour: { full: 9700, member: 6700 },
  staging: { full: 1900, member: 1200 },
}

/** lookup_key do preço no Stripe. member = assinante do plano pago (em dia). */
export function addonLookupKey(kind: AddonKind, member: boolean): string {
  return `sb_addon_${kind}${member ? '_member' : ''}`
}

/** Conta que não paga por uso: liberada à mão ou criada antes do fluxo novo. */
export function addonExempt(co: { created_at?: string | null; manual_access?: boolean | null }, newFlowFrom: string): boolean {
  if (co.manual_access === true) return true
  const t = co.created_at ? new Date(co.created_at).getTime() : NaN
  return Number.isFinite(t) && t < new Date(newFlowFrom).getTime()
}

export const ADDON_REQUIRED_MESSAGE: Record<AddonKind, string> = {
  tour: 'Para gerar o tour, compre um tour avulso no menu Tour virtual. Nada foi cobrado.',
  staging: 'Para mobiliar, compre um cômodo mobiliado no menu Tour virtual. Nada foi cobrado.',
}

export type AddonStatus = { blocked: boolean; exempt: boolean; available: number }

/** Situação da conta para um adicional. Erro de leitura = sem uso disponível (nunca dá adicional de graça). */
export async function addonStatus(admin: any, companyId: string, kind: AddonKind, newFlowFrom: string): Promise<AddonStatus> {
  const { data: co } = await admin.from('companies').select('created_at, manual_access, access_blocked_at').eq('id', companyId).maybeSingle()
  if (!co) return { blocked: false, exempt: false, available: 0 }
  if (co.access_blocked_at) return { blocked: true, exempt: false, available: 0 }
  if (addonExempt(co, newFlowFrom)) return { blocked: false, exempt: true, available: 0 }
  const { count } = await admin.from('addon_purchases').select('id', { count: 'exact', head: true })
    .eq('company_id', companyId).eq('kind', kind).eq('status', 'paid')
  return { blocked: false, exempt: false, available: count ?? 0 }
}

/** Pega 1 uso comprado (o mais antigo). Devolve o id, ou null se não há. Seguro contra dois cliques ao mesmo tempo. */
export async function claimAddon(admin: any, companyId: string, kind: AddonKind, ref: string): Promise<string | null> {
  for (let i = 0; i < 3; i++) {
    const { data: row } = await admin.from('addon_purchases').select('id')
      .eq('company_id', companyId).eq('kind', kind).eq('status', 'paid').order('created_at', { ascending: true }).limit(1).maybeSingle()
    if (!row) return null
    const { data: got } = await admin.from('addon_purchases').update({ status: 'used', used_at: new Date().toISOString(), used_ref: ref })
      .eq('id', row.id).eq('status', 'paid').select('id').maybeSingle()
    if (got) return got.id as string
  }
  return null
}

/** Devolve o uso (a geração não começou e nada foi cobrado pelo fornecedor). */
export async function releaseAddon(admin: any, purchaseId: string | null): Promise<void> {
  if (!purchaseId) return
  await admin.from('addon_purchases').update({ status: 'paid', used_at: null, used_ref: null }).eq('id', purchaseId).eq('status', 'used')
}
