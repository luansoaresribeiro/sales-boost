-- 09/12 (10): acesso da função bench-higgsfield (benchmark F1.5). Guarda só o SHA-256 da senha interna do agente,
-- nunca a senha. Só acrescenta; só service_role. Desligar: update bench_access set active=false (ou apagar a linha).
create table if not exists public.bench_access (
  id bigserial primary key,
  token_sha256 text not null unique check (token_sha256 ~ '^[0-9a-f]{64}$'),
  note text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.bench_access enable row level security;
revoke all on public.bench_access from anon, authenticated;
grant all on public.bench_access to service_role;
