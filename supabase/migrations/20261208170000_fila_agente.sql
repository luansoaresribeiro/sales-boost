-- Fila do agente de produção (dono, 07/12): "quando eu clico em produção, já comece a produzir no Higgsfield". Aprovar o
-- storyboard coloca o pedido na fila; o agente (Claude com o Higgsfield) produz, registra cada pedido em
-- presentation_jobs, roda o controle de qualidade e deixa o vídeo pronto para o dono aprovar. Só acrescenta colunas:
--  · agent_status: queued (na fila) · running (produzindo) · blocked (parou: motivo em agent_note) · done (vídeo pronto);
--  · agent_note, agent_updated_at. Repetível. Sem gatilho, sem cron (o disparo do agente é configurado à parte).
alter table public.presentation_requests
  add column if not exists agent_status text,
  add column if not exists agent_note text,
  add column if not exists agent_updated_at timestamptz;
alter table public.presentation_requests drop constraint if exists presentation_requests_agent_status_check;
alter table public.presentation_requests add constraint presentation_requests_agent_status_check
  check (agent_status is null or agent_status in ('queued', 'running', 'blocked', 'done'));
create index if not exists presentation_requests_agent_queue on public.presentation_requests (agent_updated_at) where agent_status in ('queued', 'running');
