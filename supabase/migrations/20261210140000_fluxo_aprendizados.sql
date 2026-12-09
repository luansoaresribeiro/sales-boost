-- Aprendizado dos testes (dono, 09/12 (6)): cada teste de geração fica registrado (o que foi pedido, o resultado, o custo e
-- a análise do agente) e gera aprendizados (acertou/errou). Aprendizado é "proposto" pelo agente e só vira regra da
-- receita no Fluxo quando o dono confirma. Só acrescenta (tabelas novas). Só o servidor lê e grava (RLS sem políticas).
create table if not exists public.flow_tests (
  id uuid primary key default gen_random_uuid(),
  family text not null check (family in ('apresentacao', 'showcase', 'tour')),
  video_type text check (video_type is null or char_length(video_type) <= 60),
  scene text check (scene is null or char_length(scene) <= 120),
  title text not null check (char_length(title) between 2 and 160),
  request jsonb not null default '{}'::jsonb,
  result_url text check (result_url is null or result_url ~ '^https://'),
  credits numeric(8,2) not null default 0 check (credits >= 0),
  verdict text not null check (verdict in ('acertou', 'parcial', 'errou')),
  analysis text not null default '' check (char_length(analysis) <= 4000),
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists flow_tests_family on public.flow_tests (family, created_at desc);
alter table public.flow_tests enable row level security;
revoke all on public.flow_tests from anon, authenticated;

create table if not exists public.flow_learnings (
  id uuid primary key default gen_random_uuid(),
  family text not null check (family in ('apresentacao', 'showcase', 'tour')),
  video_type text check (video_type is null or char_length(video_type) <= 60),
  kind text not null check (kind in ('funciona', 'evitar')),
  rule text not null check (char_length(rule) between 4 and 300),
  why text not null default '' check (char_length(why) <= 1000),
  test_id uuid references public.flow_tests(id) on delete set null,
  status text not null default 'proposto' check (status in ('proposto', 'confirmado', 'descartado')),
  decided_at timestamptz,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists flow_learnings_family on public.flow_learnings (family, status, created_at desc);
alter table public.flow_learnings enable row level security;
revoke all on public.flow_learnings from anon, authenticated;
