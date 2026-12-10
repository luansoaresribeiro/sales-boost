-- Margem por vídeo (dono, 10/12 (19)): liga cada gasto de IA ao pedido e guarda o dólar oficial de cada dia.
-- Só acrescenta: coluna nova (vazia nos gastos antigos = testes e benchmark), função nova e tabela nova. Nada é alterado.
alter table public.api_spend add column if not exists order_id uuid;
create index if not exists api_spend_order on public.api_spend (order_id) where order_id is not null;

-- Liga uma reserva a um pedido (vídeo em presentation_requests ou passeio em tour_projects). Só uma vez.
create or replace function public.budget_link_order(p_reservation uuid, p_order uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.api_spend set order_id = p_order, updated_at = now() where reservation_id = p_reservation and order_id is null;
  if not found then raise exception 'budget_bad_state'; end if;
end $$;
revoke all on function public.budget_link_order(uuid, uuid) from public, anon, authenticated;
grant execute on function public.budget_link_order(uuid, uuid) to service_role;

-- Dólar do dia (PTAX venda do Banco Central, ou corrigido pelo dono). Só o servidor lê e escreve.
create table if not exists public.usd_brl_rates (
  day date primary key,
  rate numeric(8,4) not null check (rate between 1 and 20),
  source text not null check (source in ('ptax', 'dono')),
  fetched_at timestamptz not null default now()
);
alter table public.usd_brl_rates enable row level security;
revoke all on public.usd_brl_rates from anon, authenticated;
