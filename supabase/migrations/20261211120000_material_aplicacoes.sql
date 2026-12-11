-- Material ≠ peça pronta (dono, 11/12 (21): "uma pedra não é uma bancada"). Só acrescenta: tipo do item, dados do material
-- (família, acabamento, espessura, lote) e os ambientes onde pode ser aplicado; e a ficha "materiais" (dados do setor, não
-- código: famílias, acabamentos e aplicações com rótulos — as chaves das aplicações são as do motor).
alter table public.company_products add column if not exists kind text not null default 'peca' check (kind in ('peca', 'material'));
alter table public.company_products add column if not exists material jsonb;
alter table public.company_products add column if not exists applications text[] not null default '{}';

insert into public.vertical_playbooks (key, name, version, enabled, config) values ('materiais', 'Materiais e ambientes de aplicação', 1, true, jsonb_build_object(
  'materials', jsonb_build_object(
    'families', jsonb_build_array(
      jsonb_build_object('key', 'quartzito', 'pt', 'Quartzito', 'en', 'Quartzite'),
      jsonb_build_object('key', 'marmore', 'pt', 'Mármore', 'en', 'Marble'),
      jsonb_build_object('key', 'granito', 'pt', 'Granito', 'en', 'Granite'),
      jsonb_build_object('key', 'quartzo', 'pt', 'Quartzo industrializado', 'en', 'Engineered quartz'),
      jsonb_build_object('key', 'porcelanato', 'pt', 'Porcelanato', 'en', 'Porcelain'),
      jsonb_build_object('key', 'ultracompacto', 'pt', 'Superfície ultracompacta', 'en', 'Sintered stone'),
      jsonb_build_object('key', 'travertino', 'pt', 'Travertino', 'en', 'Travertine'),
      jsonb_build_object('key', 'madeira', 'pt', 'Madeira', 'en', 'Wood'),
      jsonb_build_object('key', 'outro', 'pt', 'Outro', 'en', 'Other')),
    'finishes', jsonb_build_array(
      jsonb_build_object('key', 'polido', 'pt', 'Polido', 'en', 'Polished'),
      jsonb_build_object('key', 'levigado', 'pt', 'Levigado (honed)', 'en', 'Honed'),
      jsonb_build_object('key', 'leather', 'pt', 'Leather (escovado)', 'en', 'Leathered'),
      jsonb_build_object('key', 'flameado', 'pt', 'Flameado', 'en', 'Flamed'),
      jsonb_build_object('key', 'acetinado', 'pt', 'Acetinado', 'en', 'Satin'),
      jsonb_build_object('key', 'natural', 'pt', 'Natural', 'en', 'Natural')),
    'applications', jsonb_build_array(
      jsonb_build_object('key', 'cozinha', 'pt', 'Bancada de cozinha', 'en', 'Kitchen countertops'),
      jsonb_build_object('key', 'banheiro', 'pt', 'Bancada de banheiro', 'en', 'Bathroom vanities'),
      jsonb_build_object('key', 'backsplash', 'pt', 'Parede / backsplash', 'en', 'Backsplashes'),
      jsonb_build_object('key', 'mesa', 'pt', 'Mesas e móveis', 'en', 'Tables and furniture'),
      jsonb_build_object('key', 'lareira', 'pt', 'Lareira', 'en', 'Fireplaces'),
      jsonb_build_object('key', 'externa', 'pt', 'Cozinha externa / área gourmet', 'en', 'Outdoor kitchens'),
      jsonb_build_object('key', 'piso', 'pt', 'Piso', 'en', 'Flooring'),
      jsonb_build_object('key', 'escada', 'pt', 'Escada', 'en', 'Stairs')))))
on conflict (key) do nothing;
