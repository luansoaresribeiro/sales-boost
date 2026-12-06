-- Linha de produção do vídeo de motion (dono, 07/12): o controle de como cada vídeo está sendo criado.
-- Só acrescenta; nenhum dado existente é alterado nem apagado:
--  · presentation_requests.production_step (opcional): o passo atual — storyboard · storyboard_review · production ·
--    quality · final_review. O cliente vê só o passo (os robozinhos seguem o passo real);
--  · tabela nova presentation_jobs: cada pedido feito ao Higgsfield (ou ao Claude) para um vídeo — passo, ferramenta,
--    cena, referência do job, créditos, situação, link do resultado. Só o servidor lê e grava (custos internos).
-- Repetível. Sem gatilho, sem cron.
alter table public.presentation_requests add column if not exists production_step text;
alter table public.presentation_requests drop constraint if exists presentation_requests_production_step_check;
alter table public.presentation_requests add constraint presentation_requests_production_step_check
  check (production_step is null or production_step in ('storyboard', 'storyboard_review', 'production', 'quality', 'final_review'));

create table if not exists public.presentation_jobs (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.presentation_requests(id) on delete cascade,
  step text not null check (step in ('storyboard', 'storyboard_review', 'production', 'quality', 'final_review')),
  tool text not null check (tool in ('higgsedit', 'image', 'video', 'katana', 'claude', 'other')),
  scene text,
  ref text,
  credits numeric(8,2) not null default 0 check (credits >= 0 and credits <= 1000),
  status text not null default 'running' check (status in ('running', 'ok', 'failed', 'redo')),
  url text check (url is null or url ~ '^https://'),
  note text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists presentation_jobs_request on public.presentation_jobs (request_id, created_at desc);
alter table public.presentation_jobs enable row level security;
revoke all on public.presentation_jobs from anon, authenticated;
