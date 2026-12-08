-- Produção do tour em partes (dono, 08/12 (3); docs/TOUR-INTAKE.md §5). SÓ ACRESCENTA colunas; nada existente muda.
--  · tour_scenes.part: a parte do vídeo (passou de 1 min → partes de até ~50 s);
--  · tour_projects.budget_usd: teto de gasto deste tour, definido pelo dono ao mandar produzir;
--  · tour_projects.redo_usd: o que já foi gasto em cenas refeitas (a tentativa anterior some do trecho);
--  · tour_projects.parts: [{part, label, video_tour_id}] — cada parte é uma linha em video_tours (motor que já existe);
--  · tour_projects.is_test: produção de teste pedida pelo dono (conta de teste, antes de haver pagamento).
alter table public.tour_scenes add column if not exists part int not null default 1;
alter table public.tour_projects add column if not exists budget_usd numeric(8,2);
alter table public.tour_projects add column if not exists redo_usd numeric(8,2) not null default 0;
alter table public.tour_projects add column if not exists parts jsonb not null default '[]'::jsonb;
alter table public.tour_projects add column if not exists is_test boolean not null default false;
alter table public.tour_projects add column if not exists producing_at timestamptz;
