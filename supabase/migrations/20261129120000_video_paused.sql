-- Saldo do Higgsfield (dono, 29/11): interruptor que pausa tour e mobiliar quando o Higgsfield recusa por saldo.
-- Só acrescenta. Ligado pelo servidor (_shared/videoCredit.ts); vence sozinho em 6 h.
-- Desfazer: delete from feature_flags where key = 'video_paused';
insert into feature_flags (key, label, enabled) values ('video_paused', 'Tour e mobiliar pausados (Higgsfield sem saldo)', false) on conflict (key) do nothing;
