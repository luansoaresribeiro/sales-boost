-- Vídeo final marcado pelo agente (dono, 07/12): o agente de produção marca qual pedido ao Higgsfield é o vídeo pronto
-- (is_final); o "Aprovar e entregar" do dono copia esse resultado para o cofre e entrega num clique. Só acrescenta.
-- Um único vídeo final por pedido. Repetível. Sem gatilho, sem cron.
alter table public.presentation_jobs add column if not exists is_final boolean not null default false;
create unique index if not exists presentation_jobs_one_final on public.presentation_jobs (request_id) where is_final;
