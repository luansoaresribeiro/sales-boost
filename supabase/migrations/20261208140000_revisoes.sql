-- Revisões (dono, 07/12 (2)): 1 rodada incluída (texto, cor, troca de imagem) em até 2 dias úteis; roteiro novo = pedido
-- novo. Só acrescenta colunas opcionais; o pedido continua "Entregue" (a lista de etapas não muda):
--  · revision_requested_at / revision_text / revision_due_at / revision_delivered_at — a rodada pedida pelo cliente;
--  · pending_video_path / pending_video_bytes / pending_video_meta — o arquivo novo enquanto o dono não entrega a revisão
--    (o cliente continua vendo o vídeo anterior). Repetível. Sem gatilho, sem cron.
alter table public.presentation_requests
  add column if not exists revision_requested_at timestamptz,
  add column if not exists revision_text text,
  add column if not exists revision_due_at timestamptz,
  add column if not exists revision_delivered_at timestamptz,
  add column if not exists pending_video_path text,
  add column if not exists pending_video_bytes bigint,
  add column if not exists pending_video_meta jsonb;
