-- Entrega do vídeo pronto pelo painel do dono (dono, 07/12): o dono envia o arquivo ORIGINAL, assiste, aprova e entrega;
-- o cliente baixa o mesmo arquivo, sem recompressão. Só acrescenta:
--  · bucket PRIVADO `entregas` (mp4/mov, até 50 MB). Sem política de acesso: só o servidor (service role) cria links
--    temporários de envio e de download — ninguém de fora lista nem abre os arquivos;
--  · colunas opcionais em presentation_requests: video_path (caminho no cofre), video_bytes, video_meta (largura, altura,
--    duração). video_url continua para o plano B (link externo).
-- Repetível. Sem gatilho, sem cron. DESFAZER: apagar as colunas; delete from storage.buckets where id='entregas' (vazio).
insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values ('entregas', 'entregas', false, array['video/mp4', 'video/quicktime'], 52428800)
on conflict (id) do nothing;

alter table public.presentation_requests
  add column if not exists video_path text,
  add column if not exists video_bytes bigint,
  add column if not exists video_meta jsonb;
