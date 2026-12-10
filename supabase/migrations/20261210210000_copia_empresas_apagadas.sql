-- 09/12 (10): cópia de segurança das empresas que o dono mandou apagar (fica só a A3).
-- Só acrescenta. Só service_role lê. Guarda a linha da empresa e os produtos dela (arquivos do storage não).
create table if not exists public.deleted_companies_backup (
  id bigserial primary key,
  company_id uuid not null,
  business_name text,
  snapshot jsonb not null,
  products jsonb not null default '[]'::jsonb,
  deleted_at timestamptz not null default now(),
  reason text
);
alter table public.deleted_companies_backup enable row level security;
revoke all on public.deleted_companies_backup from anon, authenticated;
grant all on public.deleted_companies_backup to service_role;
grant usage, select on sequence public.deleted_companies_backup_id_seq to service_role;
