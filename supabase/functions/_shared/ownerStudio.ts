// Painel do dono no modelo novo (dono, 02/12): por cliente — plano, vídeos e criativos, downloads, nível e avulsos; no
// total — receita do mês (assinaturas R$ 199 + avulsos pagos), vídeos do mês e contas novas. Mesmas regras do painel do
// cliente (videoXp.ts). PURO: testado em scripts/test-owner-studio.mjs.
import { levelOf, videoXp } from './videoXp.ts'

export const PLAN_PRICE_CENTS = 19900

export interface StudioRows {
  tours: { company_id: string; created_at: string }[]          // video_tours kind=plan, status=completed
  staging: { company_id: string; created_at: string }[]        // virtual_staging video_status=completed
  creatives: { company_id: string; created_at: string; downloaded_at: string | null }[]
  downloads: { company_id: string; created_at: string }[]      // progress_events video_downloaded
  addons: { company_id: string; status: string; amount_cents: number; created_at: string }[]
}

export type PlanKind = 'blocked' | 'subscriber' | 'manual' | 'free'
export interface CompanyLite { id: string; created_at: string | null; subscription_status: string | null; manual_access: boolean | null; access_blocked_at: string | null }

export function planOf(c: CompanyLite): PlanKind {
  if (c.access_blocked_at) return 'blocked'
  if (['active', 'trialing'].includes(String(c.subscription_status ?? ''))) return 'subscriber'
  if (c.manual_access) return 'manual'
  return 'free'
}

export interface CompanyStudio {
  plan: PlanKind; videos_total: number; videos_month: number; creatives_month: number; downloads: number
  xp: number; level: string; last_generation_at: string | null; addons_bought: number; addon_revenue_cents: number
}

const inMonth = (iso: string, monthStart: number) => new Date(iso).getTime() >= monthStart

export function companyStudio(c: CompanyLite, r: StudioRows, monthStart: number): CompanyStudio {
  const mine = <T extends { company_id: string }>(xs: T[]) => xs.filter(x => x.company_id === c.id)
  const tours = mine(r.tours), staging = mine(r.staging), creatives = mine(r.creatives), dls = mine(r.downloads)
  const addons = mine(r.addons).filter(a => a.status !== 'refunded')
  const plan = planOf(c)
  const videos = [...tours, ...staging]
  const xp = videoXp(videos.length, dls.length, plan === 'subscriber')
  const dates = [...videos, ...creatives].map(x => x.created_at).sort()
  return {
    plan,
    videos_total: videos.length,
    videos_month: videos.filter(v => inMonth(v.created_at, monthStart)).length,
    creatives_month: creatives.filter(v => inMonth(v.created_at, monthStart)).length,
    downloads: dls.length + creatives.filter(x => x.downloaded_at).length,
    xp,
    level: levelOf(xp).level.key,
    last_generation_at: dates.length ? dates[dates.length - 1] : null,
    addons_bought: addons.length,
    addon_revenue_cents: addons.reduce((a, x) => a + (x.amount_cents || 0), 0),
  }
}

export interface Overview {
  subscribers: number; free: number; manual: number; blocked: number; new_week: number
  revenue_month_cents: number; subscriptions_month_cents: number; addons_month_cents: number
  videos_month: number; creatives_month: number; downloads_month: number
}

/** Receita do mês = assinantes em dia × R$ 199 (estimativa pela assinatura ativa) + avulsos pagos no mês (valor real). */
export function overview(cos: CompanyLite[], r: StudioRows, monthStart: number, now: number): Overview {
  const plans = cos.map(planOf)
  const count = (k: PlanKind) => plans.filter(p => p === k).length
  const subs = count('subscriber')
  const addonsMonth = r.addons.filter(a => a.status !== 'refunded' && inMonth(a.created_at, monthStart)).reduce((a, x) => a + (x.amount_cents || 0), 0)
  const weekAgo = now - 7 * 86400000
  return {
    subscribers: subs, free: count('free'), manual: count('manual'), blocked: count('blocked'),
    new_week: cos.filter(c => c.created_at && new Date(c.created_at).getTime() >= weekAgo).length,
    subscriptions_month_cents: subs * PLAN_PRICE_CENTS, addons_month_cents: addonsMonth,
    revenue_month_cents: subs * PLAN_PRICE_CENTS + addonsMonth,
    videos_month: [...r.tours, ...r.staging].filter(v => inMonth(v.created_at, monthStart)).length,
    creatives_month: r.creatives.filter(v => inMonth(v.created_at, monthStart)).length,
    downloads_month: r.downloads.filter(v => inMonth(v.created_at, monthStart)).length + r.creatives.filter(x => x.downloaded_at && inMonth(x.downloaded_at, monthStart)).length,
  }
}
