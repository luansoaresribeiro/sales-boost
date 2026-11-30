// Regra PURA da Meta desligada (dono, 30/11 (6)) — separada para o teste rodar sem rede. Ver metaOff.ts.
export type MetaGate = 'json' | 'redirect' | 'webhook' | 'cron'

/** Decisão PURA: com a Meta desligada, o que responder? null = segue normalmente. */
export function metaOffDecision(on: boolean, gate: MetaGate, method: string): 'pass' | 'json' | 'redirect' | 'ignore' {
  if (on || method === 'OPTIONS') return 'pass'
  if (gate === 'webhook') return method === 'GET' ? 'pass' : 'ignore'
  if (gate === 'cron') return 'ignore'
  return gate
}

