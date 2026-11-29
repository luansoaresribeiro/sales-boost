-- P4 (dono, 24/11): pagamento em dia. Só acrescenta.
-- payment_failed_at: 1ª recusa de pagamento ainda não resolvida (o webhook grava em invoice.payment_failed e limpa em
-- invoice.paid). Depois de 7 dias com a assinatura past_due/unpaid, a conta volta a só visualizar (_shared/paymentGrace.ts).
alter table public.companies add column if not exists payment_failed_at timestamptz;

-- Eventos do Stripe já processados: o mesmo evento entregue duas vezes não roda de novo.
create table if not exists public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security; -- sem policy: só o servidor (service_role) lê e grava

-- Desfazer:
-- drop table if exists public.stripe_events; alter table public.companies drop column if exists payment_failed_at;
