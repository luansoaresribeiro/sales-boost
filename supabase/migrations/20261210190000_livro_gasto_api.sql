-- Livro de gasto da API (dono, 09/12 (8)): nada é gerado sem orçamento. Cada pedido à API RESERVA antes de enviar
-- (reserva atômica: a linha do orçamento é travada, então dois pedidos simultâneos não passam do teto). Cada reserva tem
-- ID único; o job do provedor é único (não cobra duas vezes). Estimado e cobrado ficam separados. "Aceito" não é
-- "concluído": falha de consulta deixa a reserva contando até a CONCILIAÇÃO. Só acrescenta (tabelas e funções novas).
-- Tetos começam em 0 (nada passa) até o dono aprovar os valores em dólar (depois da investigação da API).
create table if not exists public.api_budget (
  provider text primary key,
  daily_cap_usd numeric(10,2) not null default 0 check (daily_cap_usd >= 0),
  total_cap_usd numeric(10,2) not null default 0 check (total_cap_usd >= 0),
  updated_at timestamptz not null default now()
);
insert into public.api_budget (provider) values ('higgsfield_api') on conflict do nothing;

create table if not exists public.api_spend (
  reservation_id uuid primary key default gen_random_uuid(),
  provider text not null references public.api_budget(provider),
  day date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  purpose text not null check (char_length(purpose) between 2 and 120),
  ref text check (ref is null or char_length(ref) <= 200),
  company_id uuid,
  estimated_usd numeric(10,4) not null check (estimated_usd > 0),
  charged_usd numeric(10,4) check (charged_usd is null or charged_usd >= 0),
  state text not null default 'reservado' check (state in ('reservado', 'aceito', 'concluido', 'falhou', 'expirado', 'conciliado')),
  provider_job_id text unique,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists api_spend_day on public.api_spend (provider, day);
alter table public.api_budget enable row level security;
alter table public.api_spend enable row level security;
revoke all on public.api_budget, public.api_spend from anon, authenticated;

-- Quanto já conta contra o orçamento: tudo que não foi conciliado conta pelo cobrado (ou, sem cobrança conhecida, pelo
-- estimado); conciliado conta só pelo cobrado.
create or replace function public.api_spend_used(p_provider text, p_day date default null)
returns numeric language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when state = 'conciliado' then coalesce(charged_usd, 0) else coalesce(charged_usd, estimated_usd) end), 0)
  from public.api_spend where provider = p_provider and (p_day is null or day = p_day)
$$;

-- Reserva atômica: trava a linha do orçamento, confere dia e total, grava a reserva. Passou do teto → erro budget_exceeded.
create or replace function public.reserve_budget(p_provider text, p_estimated_usd numeric, p_purpose text, p_ref text default null, p_company uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare b public.api_budget; today date := (now() at time zone 'America/Sao_Paulo')::date; rid uuid;
begin
  select * into b from public.api_budget where provider = p_provider for update;
  if not found then raise exception 'budget_unknown_provider'; end if;
  if public.api_spend_used(p_provider, today) + p_estimated_usd > b.daily_cap_usd then raise exception 'budget_exceeded_daily'; end if;
  if public.api_spend_used(p_provider, null) + p_estimated_usd > b.total_cap_usd then raise exception 'budget_exceeded_total'; end if;
  insert into public.api_spend (provider, day, purpose, ref, company_id, estimated_usd)
    values (p_provider, today, p_purpose, p_ref, p_company, p_estimated_usd) returning reservation_id into rid;
  return rid;
end $$;

-- O provedor aceitou o pedido (job único: o mesmo job nunca entra duas vezes).
create or replace function public.budget_accepted(p_reservation uuid, p_job text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.api_spend set state = 'aceito', provider_job_id = p_job, updated_at = now() where reservation_id = p_reservation and state = 'reservado';
  if not found then raise exception 'budget_bad_state'; end if;
end $$;

-- Resultado: concluido (com o cobrado, se conhecido), falhou (provedor confirmou que não gerou) ou expirado (sem resposta:
-- CONTINUA contando até a conciliação).
create or replace function public.budget_settle(p_reservation uuid, p_state text, p_charged_usd numeric default null, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_state not in ('concluido', 'falhou', 'expirado') then raise exception 'budget_bad_state'; end if;
  update public.api_spend set state = p_state, charged_usd = coalesce(p_charged_usd, charged_usd), note = coalesce(p_note, note), updated_at = now()
    where reservation_id = p_reservation and state in ('reservado', 'aceito', 'expirado');
  if not found then raise exception 'budget_bad_state'; end if;
end $$;

-- Conciliação: só depois de conferir no provedor o que de fato aconteceu; grava o cobrado real (0 se nada foi gerado).
create or replace function public.budget_reconcile(p_reservation uuid, p_charged_usd numeric, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_charged_usd is null or p_charged_usd < 0 or coalesce(char_length(p_note), 0) < 3 then raise exception 'budget_reconcile_needs_charge_and_note'; end if;
  update public.api_spend set state = 'conciliado', charged_usd = p_charged_usd, note = p_note, updated_at = now()
    where reservation_id = p_reservation and state in ('falhou', 'expirado', 'concluido');
  if not found then raise exception 'budget_bad_state'; end if;
end $$;

revoke all on function public.api_spend_used(text, date), public.reserve_budget(text, numeric, text, text, uuid), public.budget_accepted(uuid, text),
  public.budget_settle(uuid, text, numeric, text), public.budget_reconcile(uuid, numeric, text) from public, anon, authenticated;
grant execute on function public.api_spend_used(text, date), public.reserve_budget(text, numeric, text, text, uuid), public.budget_accepted(uuid, text),
  public.budget_settle(uuid, text, numeric, text), public.budget_reconcile(uuid, numeric, text) to service_role;
