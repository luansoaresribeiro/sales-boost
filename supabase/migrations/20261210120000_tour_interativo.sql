-- Tour interativo com 360 opcional (dono, 09/12; docs/TOUR-INTAKE.md §11). SÓ ACRESCENTA:
--  · tour_photos.role aceita também 'panorama' (foto 360 de verdade, 2:1) — a regra só fica mais larga, nada muda nos dados;
--  · tour_projects.share_token / published_at: link secreto do tour publicado (o cliente publica e despublica).
alter table public.tour_photos drop constraint if exists tour_photos_role_check;
alter table public.tour_photos add constraint tour_photos_role_check check (role in ('principal', 'extra', 'detalhe', 'entrada', 'ligacao', 'panorama'));
alter table public.tour_projects add column if not exists share_token text;
alter table public.tour_projects add column if not exists published_at timestamptz;
create unique index if not exists tour_projects_share_token on public.tour_projects (share_token) where share_token is not null;
