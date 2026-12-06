-- Jornada da apresentação — fase 1 (dono, 06/12): cadastro curto, briefing contínuo, pagamento (pacotes 30/60/90 s),
-- prazo de 5 dias úteis e CRM com histórico. Nenhum dado existente é alterado nem apagado:
--  · colunas novas em presentation_requests (todas opcionais);
--  · a lista de etapas aceitas AUMENTA (as antigas continuam valendo: o pedido de teste da A3 fica como está);
--  · o índice "1 pedido aberto por empresa" passa a contar as etapas novas;
--  · tabela nova presentation_events (histórico do CRM: etapas, e-mails, pagamento, anotações), só o servidor lê e grava.
-- Repetível. Sem gatilho, sem cron.
alter table public.presentation_requests
  add column if not exists contact_name text,
  add column if not exists contact_email text,
  add column if not exists contact_whatsapp text,
  add column if not exists package text,
  add column if not exists price_cents integer,
  add column if not exists paid_at timestamptz,
  add column if not exists due_at timestamptz,
  add column if not exists in_production_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists stripe_session_id text,
  add column if not exists origin jsonb not null default '{}'::jsonb;

alter table public.presentation_requests drop constraint if exists presentation_requests_status_check;
alter table public.presentation_requests add constraint presentation_requests_status_check
  check (status in ('started', 'briefing_done', 'paid', 'in_production', 'delivered', 'cancelled', 'submitted', 'approved', 'declined'));
alter table public.presentation_requests drop constraint if exists presentation_requests_package_check;
alter table public.presentation_requests add constraint presentation_requests_package_check check (package is null or package in ('30', '60', '90'));
create unique index if not exists presentation_requests_stripe_session on public.presentation_requests (stripe_session_id) where stripe_session_id is not null;

drop index if exists public.presentation_requests_one_open;
create unique index presentation_requests_one_open on public.presentation_requests (company_id)
  where status in ('started', 'briefing_done', 'paid', 'in_production', 'submitted', 'approved');

create table if not exists public.presentation_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.presentation_requests(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null check (kind in ('stage', 'email', 'payment', 'note', 'system')),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists presentation_events_request on public.presentation_events (request_id, created_at desc);
alter table public.presentation_events enable row level security;
revoke all on public.presentation_events from anon, authenticated;
