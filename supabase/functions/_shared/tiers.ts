// Três níveis (dono, 30/11 — docs/DECISIONS.md "Três níveis"). Regra PURA, igual no servidor e na tela
// (cópia idêntica em src/lib/tiers.ts, conferida por scripts/test-tiers.mjs).
//  - Grátis (conta nova sem pagar): inteligência e planejamento — notícias do mercado, oportunidades e estratégia.
//  - Plano pago: tudo do grátis + posts prontos, publicação, análises extras (concorrentes, avaliações, menções,
//    insights, diagnóstico do site), relatórios e o resto que gasta.
//  - Additional Services (tour, mobiliar, campanha): compra avulsa por qualquer conta (dono, 30/11 (4)) — quem decide é
//    _shared/addonCredit.ts (uso comprado), não featureAllowed; aqui ficam marcados como 'addon' só para o mapa.
// Quem é "pago" continua sendo decidido em _shared/access.ts (assinatura em dia, liberação manual, conta antiga).

export type Feature =
  | 'market_intel' | 'opportunities' | 'strategy'               // grátis
  | 'posts' | 'publish' | 'analyses' | 'reports' | 'other'       // plano pago
  | 'addon_tour' | 'addon_staging' | 'addon_campaign'            // Additional Services

export type Level = 'free' | 'paid' | 'addon'

export const FEATURE_LEVEL: Record<Feature, Level> = {
  market_intel: 'free', opportunities: 'free', strategy: 'free',
  posts: 'paid', publish: 'paid', analyses: 'paid', reports: 'paid', other: 'paid',
  addon_tour: 'addon', addon_staging: 'addon', addon_campaign: 'addon',
}

/** A conta (paga ou não) pode usar a função? Adicional exige o plano pago. */
export function featureAllowed(paid: boolean, feature: Feature): boolean {
  return FEATURE_LEVEL[feature] === 'free' || paid
}
