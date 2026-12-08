-- Tour virtual — coleta estruturada (dono, 08/12; docs/TOUR-INTAKE.md). SÓ ACRESCENTA: tabelas novas, nada existente muda.
-- O espaço continua sendo a linha de marketing_ai_knowledge (aba Espaços); as fotos continuam no bucket post-images e aqui
-- só guardamos a referência (sem duplicar arquivo). Ordem do tour e ligação física ficam em lugares separados.
-- Acesso só pelo servidor (função tour-intake, que confere a empresa): nenhuma tabela é aberta ao navegador.
create table if not exists public.tour_projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  item_id uuid not null references public.marketing_ai_knowledge(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'ready', 'paid', 'producing', 'review', 'delivered', 'canceled')),
  step text not null default 'visao',
  version int not null default 1,                -- sobe a cada gravação (autosave com conferência de versão)
  config_version int not null default 0,         -- versão travada no "Gerar tour" (o roteiro aponta para ela)
  overview jsonb not null default '{}'::jsonb,   -- visão geral do espaço (fatos do cliente)
  prefs jsonb not null default '{}'::jsonb,      -- preferências criativas (separadas dos fatos)
  floorplan_path text,                           -- planta opcional (referência no bucket)
  readiness jsonb,                               -- último resultado da validação (bloqueios, avisos, nota)
  photos_sig text,                               -- assinatura das fotos quando o roteiro foi travado
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (item_id)
);
create index if not exists tour_projects_company on public.tour_projects (company_id, updated_at desc);

create table if not exists public.tour_rooms (
  id uuid primary key,
  project_id uuid not null references public.tour_projects(id) on delete cascade,
  name text not null check (char_length(name) <= 60),
  category text not null default 'outro',
  floor int not null default 0,
  tour_order int,                                -- null = fora do tour
  included boolean not null default true,
  facts jsonb not null default '{}'::jsonb,      -- paredes, piso, janelas, portas, o que não pode mudar…
  direction jsonb not null default '{}'::jsonb,  -- movimento, destaque, entrada da câmera
  updated_at timestamptz not null default now()
);
create index if not exists tour_rooms_project on public.tour_rooms (project_id);

create table if not exists public.tour_connections (
  id uuid primary key,
  project_id uuid not null references public.tour_projects(id) on delete cascade,
  room_a uuid not null references public.tour_rooms(id) on delete cascade,
  room_b uuid not null references public.tour_rooms(id) on delete cascade,
  kind text not null default 'porta' check (kind in ('porta', 'aberta', 'corredor', 'escada', 'elevador', 'outro')),
  shown boolean not null default true,
  accessible boolean not null default true,
  source text not null default 'cliente' check (source in ('cliente', 'planta', 'ia')),
  confirmed boolean not null default true,
  check (room_a <> room_b)
);
create unique index if not exists tour_connections_pair on public.tour_connections (project_id, least(room_a, room_b), greatest(room_a, room_b));

create table if not exists public.tour_photos (
  id uuid primary key,
  project_id uuid not null references public.tour_projects(id) on delete cascade,
  room_id uuid references public.tour_rooms(id) on delete set null,
  storage_path text not null,
  url text not null check (url ~ '^https://'),
  role text not null default 'extra' check (role in ('principal', 'extra', 'detalhe', 'entrada', 'ligacao')),
  position int not null default 0,
  approved boolean not null default true,
  quality jsonb,                                 -- largura, altura, nitidez, luz, hash (medidos no navegador)
  created_at timestamptz not null default now()
);
create index if not exists tour_photos_project on public.tour_photos (project_id, position);

-- Roteiro cena a cena, por versão travada. A geração de cada cena tem situação, tentativas e resultado próprios:
-- uma cena que falha é refeita sozinha, sem refazer as que deram certo.
create table if not exists public.tour_scenes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.tour_projects(id) on delete cascade,
  config_version int not null,
  position int not null,
  kind text not null check (kind in ('ambiente', 'caminhada')),
  room_id uuid,
  to_room_id uuid,
  start_photo_url text not null check (start_photo_url ~ '^https://'),
  end_photo_url text check (end_photo_url is null or end_photo_url ~ '^https://'),
  seconds int not null check (seconds between 2 and 15),
  brief jsonb not null,                          -- prompt, restrições, fatos, inferido, faltando
  status text not null default 'planned' check (status in ('planned', 'queued', 'running', 'done', 'failed', 'canceled')),
  job_ref text,
  attempts int not null default 0,
  output_url text check (output_url is null or output_url ~ '^https://'),
  error text,
  cost_usd numeric(8,3) not null default 0,
  updated_at timestamptz not null default now(),
  unique (project_id, config_version, position)
);

alter table public.tour_projects enable row level security;
alter table public.tour_rooms enable row level security;
alter table public.tour_connections enable row level security;
alter table public.tour_photos enable row level security;
alter table public.tour_scenes enable row level security;
revoke all on public.tour_projects, public.tour_rooms, public.tour_connections, public.tour_photos, public.tour_scenes from anon, authenticated;

-- Gravação ATÔMICA do rascunho (autosave): confere a versão, troca ambientes, ligações e fotos numa transação só.
-- O rascunho já chega sanitizado pela função (sanitizeDraft). Devolve a nova versão, ou -1 se outra aba gravou antes.
create or replace function public.tour_save_draft(p_project uuid, p_version int, p_step text, d jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare v int;
begin
  update tour_projects set version = version + 1, step = coalesce(p_step, step), overview = coalesce(d->'overview', '{}'::jsonb),
    prefs = coalesce(d->'prefs', '{}'::jsonb), readiness = d->'readiness', updated_at = now(),
    status = case when status = 'ready' then 'draft' else status end
  where id = p_project and version = p_version and status in ('draft', 'ready')
  returning version into v;
  if v is null then return -1; end if;

  delete from tour_connections where project_id = p_project;
  delete from tour_photos where project_id = p_project;
  delete from tour_rooms where project_id = p_project and id not in (select (r->>'id')::uuid from jsonb_array_elements(coalesce(d->'rooms', '[]')) r);
  insert into tour_rooms (id, project_id, name, category, floor, tour_order, included, facts, direction, updated_at)
  select (r->>'id')::uuid, p_project, r->>'name', r->>'category', coalesce((r->>'floor')::numeric::int, 0), (r->>'order')::numeric::int,
         coalesce((r->>'included')::boolean, true), coalesce(r->'facts', '{}'), coalesce(r->'direction', '{}'), now()
  from jsonb_array_elements(coalesce(d->'rooms', '[]')) r
  on conflict (id) do update set name = excluded.name, category = excluded.category, floor = excluded.floor, tour_order = excluded.tour_order,
    included = excluded.included, facts = excluded.facts, direction = excluded.direction, updated_at = now()
  where tour_rooms.project_id = p_project;
  -- um id de ambiente que já pertence a outro tour nunca é aceito (nada cruza de uma empresa para outra)
  if exists (select 1 from jsonb_array_elements(coalesce(d->'rooms', '[]')) r
             where not exists (select 1 from tour_rooms t where t.id = (r->>'id')::uuid and t.project_id = p_project)) then
    raise exception 'tour_save_draft: ambiente de outro tour';
  end if;
  insert into tour_connections (id, project_id, room_a, room_b, kind, shown, accessible, source, confirmed)
  select (c->>'id')::uuid, p_project, (c->>'a')::uuid, (c->>'b')::uuid, c->>'kind', (c->>'shown')::boolean, (c->>'accessible')::boolean, c->>'source', (c->>'confirmed')::boolean
  from jsonb_array_elements(coalesce(d->'connections', '[]')) c;
  insert into tour_photos (id, project_id, room_id, storage_path, url, role, position, approved, quality)
  select (p->>'id')::uuid, p_project, nullif(p->>'room_id', '')::uuid, p->>'path', p->>'url', p->>'role', coalesce((p->>'position')::numeric::int, 0), coalesce((p->>'approved')::boolean, true), p->'quality'
  from jsonb_array_elements(coalesce(d->'photos', '[]')) p;
  return v;
end $$;
revoke all on function public.tour_save_draft(uuid, int, text, jsonb) from public, anon, authenticated;
