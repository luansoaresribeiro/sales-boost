-- Serviços adicionais avulsos (dono, 30/11 (4)): qualquer conta compra tour e mobiliar, com ou sem a mensalidade.
-- Cada linha é 1 uso pago no Stripe (gravada pelo stripe-webhook). Só acrescenta: tabela nova, nada existente muda.
create table if not exists public.addon_purchases (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null check (kind in ('tour', 'staging')),
  status text not null default 'paid' check (status in ('paid', 'used', 'refunded')),
  amount_cents integer not null check (amount_cents >= 0),
  member_price boolean not null default false,
  stripe_session_id text unique,
  used_at timestamptz,
  used_ref text,
  created_at timestamptz not null default now()
);
create index if not exists addon_purchases_company_kind_status on public.addon_purchases (company_id, kind, status);

alter table public.addon_purchases enable row level security;
-- O dono da conta só LÊ as próprias compras (a tela mostra quantos usos tem). Gravar é só pelo servidor (service role).
drop policy if exists addon_purchases_read_own on public.addon_purchases;
create policy addon_purchases_read_own on public.addon_purchases
  for select to authenticated
  using (company_id in (select id from public.companies where user_id = (select auth.uid())));

-- Desfazer:
-- drop table if exists public.addon_purchases;
