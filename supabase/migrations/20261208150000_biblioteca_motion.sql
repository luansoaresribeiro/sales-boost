-- Biblioteca do motion (dono, 07/12): o ativo que se paga uma vez e barateia cada vídeo. Três tipos de item:
--  · style       — estilo do catálogo: ficha (técnica, ritmo, transições, paleta, para quem), referência, modelo Higgsedit, prévia;
--  · storyboard  — storyboard cena a cena (proposto → aprovado pelo dono), reaproveitável por tipo de vídeo;
--  · element     — elemento visual (ilustração, ícone, fundo, animação) com estilo, link e onde já foi usado.
-- Só acrescenta (tabela nova). Nada é apagado: item fora de uso fica "arquivado". Só o servidor lê e grava (RLS sem
-- políticas, igual a presentation_events). Repetível. Sem gatilho, sem cron.
create table if not exists public.motion_library (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('style', 'storyboard', 'element')),
  name text not null check (char_length(name) between 2 and 120),
  style_key text check (style_key is null or style_key in ('tipografia-cinetica', '2d-flat', 'premium-minimalista')),
  video_type text check (video_type is null or video_type in ('produto', 'oferta', 'convite', 'empresa', 'comercial', 'pitch')),
  status text not null default 'draft' check (status in ('draft', 'proposed', 'approved', 'archived')),
  data jsonb not null default '{}'::jsonb,
  media_url text check (media_url is null or media_url ~ '^https://'),
  preview_url text check (preview_url is null or preview_url ~ '^https://'),
  tags text[] not null default '{}',
  credits numeric(8,2) not null default 0 check (credits >= 0),
  request_id uuid references public.presentation_requests(id) on delete set null,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists motion_library_kind on public.motion_library (kind, status, updated_at desc);
alter table public.motion_library enable row level security;
revoke all on public.motion_library from anon, authenticated;
