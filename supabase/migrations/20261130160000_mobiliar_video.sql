-- Vídeo "vazio → mobiliado" (dono, 30/11): depois que a foto mobiliada passa na conferência de arquitetura, sai um
-- vídeo curto que começa na foto REAL do cômodo vazio e termina na foto mobiliada aprovada (primeiro e último quadro
-- conferidos — a IA não tem espaço para inventar o cômodo). Só acrescenta colunas.
alter table public.virtual_staging
  add column if not exists video_job_ref text,
  add column if not exists video_status text check (video_status in ('processing', 'completed', 'failed')),
  add column if not exists video_url text,
  add column if not exists video_cost_usd numeric;

-- Desfazer:
-- alter table public.virtual_staging drop column if exists video_job_ref, drop column if exists video_status,
--   drop column if exists video_url, drop column if exists video_cost_usd;
