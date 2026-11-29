// Liga a regra pura (leadQualify.ts) aos dados: disponibilidade do imóvel pela ficha do setor da imobiliária.
import { qualifyLeadRow } from './leadQualify.ts'
import { availabilityOf, fetchItemCfg, getItem } from './itemService.ts'

// deno-lint-ignore no-explicit-any
type Admin = { from: (t: string) => any }

/** Confere e grava a qualificação do lead recém-criado. Chamar logo depois de cada insert em `leads`. */
export async function qualifyNewLead(admin: Admin, leadId: string | null | undefined): Promise<void> {
  if (!leadId) return
  await qualifyLeadRow(admin, leadId, async (companyId, itemId) => {
    try {
      const { data: co } = await admin.from('companies').select('vertical_key').eq('id', companyId).maybeSingle()
      const [cfg, item] = await Promise.all([fetchItemCfg(admin, (co?.vertical_key as string | null) ?? null), getItem(admin, companyId, itemId)])
      if (!item) return false
      return !availabilityOf(item, cfg.availability).blocking
    } catch { return null }
  })
}
