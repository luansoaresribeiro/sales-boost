-- Referências por direção visual (dono, 09/12 (7)): o agente propõe links públicos (inspiração, nunca cópia, sem gasto) e o
-- dono aprova no Fluxo. Só acrescenta (tabela nova). Só o servidor lê e grava (RLS sem políticas).
create table if not exists public.direction_refs (
  id uuid primary key default gen_random_uuid(),
  direction text not null check (direction in ('luxury-editorial', 'cinematic-commercial', 'modern-minimal', 'futuristic', 'industrial-premium', 'lifestyle', 'bold-advertising', 'architectural-film')),
  ref_type text not null check (ref_type in ('clima', 'composicao', 'camera', 'cor_luz', 'motion')),
  url text not null check (url ~ '^https://' and char_length(url) <= 500),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'proposto' check (status in ('proposto', 'aprovado', 'descartado')),
  decided_at timestamptz,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists direction_refs_dir on public.direction_refs (direction, status, created_at desc);
alter table public.direction_refs enable row level security;
revoke all on public.direction_refs from anon, authenticated;
