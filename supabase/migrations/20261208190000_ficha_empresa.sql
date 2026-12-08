-- Formulário único da empresa (dono, 07/12 (3)): a ficha da empresa (o que faz, objetivos, público, diferenciais, marca)
-- fica guardada na empresa e é reaproveitada em todo pedido novo (vídeo, tour…). Só acrescenta colunas opcionais.
-- Repetível. Sem gatilho, sem cron.
alter table public.companies
  add column if not exists brief jsonb,
  add column if not exists brief_updated_at timestamptz;
