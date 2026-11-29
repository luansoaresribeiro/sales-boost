// P4 (dono, 24/11): pagamento em dia. Regra PURA, igual no servidor e na tela (cópia em src/lib/paymentGrace.ts,
// conferida pelo teste scripts/test-payment-grace.mjs).
//  - active / trialing: libera;
//  - past_due / unpaid (pagamento recusado): libera só até GRACE_DAYS dias desde a 1ª recusa (payment_failed_at);
//    depois, só visualização;
//  - qualquer outro estado (canceled, incomplete, incomplete_expired, paused, sem assinatura): não libera por pagamento.
// Contas antigas (antes de 06/10), liberação manual do Owner e bloqueio continuam sendo decididos antes desta regra.

export const GRACE_DAYS = 7

export function subscriptionAllows(status: string | null | undefined, paymentFailedAt: string | null | undefined, nowMs = Date.now()): boolean {
  const s = String(status ?? '')
  if (s === 'active' || s === 'trialing') return true
  if (s === 'past_due' || s === 'unpaid') {
    const at = paymentFailedAt ? Date.parse(paymentFailedAt) : NaN
    // Sem a data da recusa (evento perdido): conta a tolerância a partir de agora — nunca tranca na hora.
    if (!Number.isFinite(at)) return true
    return nowMs - at <= GRACE_DAYS * 86_400_000
  }
  return false
}
