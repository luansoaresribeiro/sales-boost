-- P3 (dono 24/11): lead qualificado e os estados até a visita (docs/CONVERSION.md). Só acrescenta.
-- Estados separados, cada um com data: válido, qualificado, entregue (sistema); em conversa, visita marcada (visit_at, já
-- existe), visita realizada, contestado (imobiliária).
alter table public.leads
  add column if not exists delivered_at timestamptz,
  add column if not exists valid_at timestamptz,
  add column if not exists qualified_at timestamptz,
  add column if not exists qualify_failed text[],
  add column if not exists in_conversation_at timestamptz,
  add column if not exists visit_done_at timestamptz,
  add column if not exists contested_at timestamptz,
  add column if not exists contest_reason text;

-- Trava: pelo login da imobiliária (papel "authenticated") os campos do SISTEMA não mudam, e a contestação só vale uma vez,
-- até 7 dias depois de o lead chegar, com motivo fechado. O servidor (service_role) não passa por esta trava.
create or replace function public.leads_protect_system_fields() returns trigger
language plpgsql as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    new.delivered_at   := old.delivered_at;
    new.valid_at       := old.valid_at;
    new.qualified_at   := old.qualified_at;
    new.qualify_failed := old.qualify_failed;
    if new.contested_at is distinct from old.contested_at or new.contest_reason is distinct from old.contest_reason then
      if old.contested_at is not null
         or new.contested_at is null
         or new.contest_reason not in ('contato_invalido', 'duplicado', 'nao_comprador', 'spam')
         or old.delivered_at is null
         or now() - old.delivered_at > interval '7 days' then
        raise exception 'Contestação fora da regra (uma vez, até 7 dias, motivo da lista).';
      end if;
      new.contested_at := now();
    end if;
  end if;
  return new;
end $$;

drop trigger if exists leads_protect_system_fields on public.leads;
create trigger leads_protect_system_fields before update on public.leads
  for each row execute function public.leads_protect_system_fields();

-- Desfazer:
-- drop trigger if exists leads_protect_system_fields on public.leads; drop function if exists public.leads_protect_system_fields();
-- alter table public.leads drop column if exists delivered_at, drop column if exists valid_at, drop column if exists qualified_at,
--   drop column if exists qualify_failed, drop column if exists in_conversation_at, drop column if exists visit_done_at,
--   drop column if exists contested_at, drop column if exists contest_reason;
