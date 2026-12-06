-- Motions na biblioteca + storyboard dentro do pedido (dono, 07/12):
--  · motion_library passa a aceitar kind 'motion' (animação pronta por estilo, montada no Higgsedit). Os tipos antigos
--    continuam aceitos (nada é apagado);
--  · presentation_requests ganha o storyboard do pedido (storyboard jsonb, storyboard_status proposed|approved|changes,
--    storyboard_note) — o dono aprova na linha de produção. Só o dono vê (a função tira do retorno ao cliente).
-- Só acrescenta (a lista de tipos aceitos AUMENTA; nenhuma linha é alterada). Repetível. Sem gatilho, sem cron.
alter table public.motion_library drop constraint if exists motion_library_kind_check;
alter table public.motion_library add constraint motion_library_kind_check check (kind in ('style', 'storyboard', 'element', 'motion'));

alter table public.presentation_requests
  add column if not exists storyboard jsonb,
  add column if not exists storyboard_status text,
  add column if not exists storyboard_note text;
alter table public.presentation_requests drop constraint if exists presentation_requests_storyboard_status_check;
alter table public.presentation_requests add constraint presentation_requests_storyboard_status_check
  check (storyboard_status is null or storyboard_status in ('proposed', 'approved', 'changes'));
