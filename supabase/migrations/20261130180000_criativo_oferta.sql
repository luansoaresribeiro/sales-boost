-- Criativo de oferta (dono, 30/11 (8)). Só acrescenta:
-- 1) addon_purchases aceita os tipos novos de geração (criativo, reel, apresentação, avatar) — a regra só fica mais larga;
-- 2) tabela offer_creatives: cada criativo gerado (para o "1 por semana incluso" do assinante e o histórico de baixar);
-- 3) textos do setor do criativo na ficha (regra 6), em imoveis_rio e imoveis_us.

alter table public.addon_purchases drop constraint if exists addon_purchases_kind_check;
alter table public.addon_purchases add constraint addon_purchases_kind_check
  check (kind in ('tour', 'staging', 'creative', 'reel', 'presentation', 'avatar'));

create table if not exists public.offer_creatives (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  item_id uuid,
  format text not null check (format in ('feed', 'story')),
  url text not null,
  paid_with text not null check (paid_with in ('exempt', 'included', 'addon')),
  purchase_id uuid,
  fields jsonb not null default '{}'::jsonb,
  downloaded_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists offer_creatives_company_created on public.offer_creatives (company_id, created_at desc);

alter table public.offer_creatives enable row level security;
-- O dono da conta só LÊ os próprios criativos. Gravar é só pelo servidor (service role).
drop policy if exists offer_creatives_read_own on public.offer_creatives;
create policy offer_creatives_read_own on public.offer_creatives
  for select to authenticated
  using (company_id in (select id from public.companies where user_id = (select auth.uid())));

update public.vertical_playbooks
set config = jsonb_set(config, '{offer_creative}', '{
  "deal_field": "venda_ou_aluguel",
  "sale_values": ["venda", "sale", "for sale"],
  "rent_values": ["aluguel", "rent", "for rent"],
  "tag_sale": {"pt": "À venda", "en": "For sale"},
  "tag_rent": {"pt": "Para alugar", "en": "For rent"},
  "rent_suffix": {"pt": "/mês", "en": "/mo"},
  "cta": {"pt": "Agende sua visita", "en": "Book a visit"}
}'::jsonb, true)
where key in ('imoveis_rio', 'imoveis_us');

-- Desfazer:
-- update public.vertical_playbooks set config = config - 'offer_creative' where key in ('imoveis_rio', 'imoveis_us');
-- drop table if exists public.offer_creatives;
-- alter table public.addon_purchases drop constraint if exists addon_purchases_kind_check;
-- alter table public.addon_purchases add constraint addon_purchases_kind_check check (kind in ('tour', 'staging'));
