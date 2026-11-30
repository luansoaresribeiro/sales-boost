-- XP de vídeo (dono, 30/11 (7)): baixar um vídeo pronto vale XP (o vídeo gerado conta direto da tabela do vídeo).
-- Só acrescenta a regra; o servidor confere que o vídeo é da conta e está pronto (business-progress, record_event).
insert into progress_gp_rules (event_type, gp, label, category, active) values
  ('video_downloaded', 20, 'Vídeo baixado', 'video', true)
on conflict (event_type) do nothing;

-- Desfazer: delete from progress_gp_rules where event_type = 'video_downloaded';
