-- Estratégia por imóvel (PR 1 da frente "Do imóvel à oportunidade", dono 02/12). SÓ ACRESCENTA: tabela nova, função de
-- promoção atômica e a regra do setor na ficha (config.property_strategy). Nada é alterado nem apagado.
--
-- Uma estratégia por versão. Estados: draft (gravada, ainda não valendo) → current (a que vale; no máximo 1 por imóvel) →
-- superseded (substituída por outra). failed = a geração falhou (fica para diagnóstico, nunca é mostrada como válida).
create table if not exists public.property_strategies (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  item_id uuid not null references public.marketing_ai_knowledge(id) on delete cascade,
  version integer not null check (version >= 1),
  status text not null default 'draft' check (status in ('draft', 'current', 'superseded', 'failed')),
  input_sig text not null,
  lang text not null default 'pt' check (lang in ('pt', 'en')),
  angle text,
  angle_label text,
  audience text[] not null default '{}',
  why text,
  hook text,
  facts jsonb not null default '[]'::jsonb,     -- [{text, origin: campo:<k> | marca:<texto> | sinal:<url>, label}]
  missing jsonb not null default '[]'::jsonb,   -- [{field, label}] o que o cliente precisa preencher
  pieces text[] not null default '{}',          -- peças sugeridas (creative | carousel | tour | staging)
  source text not null default 'ia' check (source in ('ia', 'fatos')),  -- 'fatos' = sem IA (pausada, falhou ou não passou na trava)
  removed jsonb not null default '[]'::jsonb,   -- frases cortadas pela trava (diagnóstico)
  client_edit jsonb,                            -- correção do cliente {angle?, why?, hook?}: vale por cima do texto gerado
  edited_at timestamptz,
  model text,
  cost_usd numeric(10, 5),
  error text,
  created_at timestamptz not null default now(),
  unique (item_id, version)
);
create unique index if not exists property_strategies_one_current on public.property_strategies (item_id) where status = 'current';
create index if not exists property_strategies_company_created on public.property_strategies (company_id, created_at desc);

alter table public.property_strategies enable row level security;
-- O dono da conta só LÊ as estratégias dos próprios imóveis. Gravar é só pelo servidor (service role).
drop policy if exists property_strategies_read_own on public.property_strategies;
create policy property_strategies_read_own on public.property_strategies
  for select to authenticated
  using (company_id in (select id from public.companies where user_id = (select auth.uid())));

-- Promove um rascunho a "current" e marca a anterior como "superseded" NA MESMA TRANSAÇÃO (duas gerações ao mesmo tempo
-- nunca deixam dois "current": o índice único recusa a segunda). A edição do cliente na versão anterior é levada junto
-- se o ângulo continua o mesmo (a correção dele não se perde quando o imóvel muda).
create or replace function public.promote_property_strategy(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item uuid;
  v_angle text;
  v_prev record;
begin
  select item_id, angle into v_item, v_angle from property_strategies where id = p_id and status = 'draft' for update;
  if v_item is null then raise exception 'estrategia_nao_e_rascunho'; end if;
  select id, client_edit, edited_at, angle into v_prev from property_strategies where item_id = v_item and status = 'current' for update;
  if v_prev.id is not null then
    update property_strategies set status = 'superseded' where id = v_prev.id;
    if v_prev.client_edit is not null and (v_prev.client_edit ? 'angle' or v_prev.angle is not distinct from v_angle) then
      update property_strategies set client_edit = v_prev.client_edit, edited_at = v_prev.edited_at where id = p_id;
    end if;
  end if;
  update property_strategies set status = 'current' where id = p_id;
end;
$$;
revoke all on function public.promote_property_strategy(uuid) from public, anon, authenticated;
grant execute on function public.promote_property_strategy(uuid) to service_role;

-- Ficha (regra 6): o que a estratégia pede quando falta e as peças por ângulo. O teto da conta grátis NÃO entra aqui:
-- é decisão do dono ainda pendente (proposta: 10 imóveis). Mesma regra no Rio e nos EUA (os EUA ainda não têm ângulos: usam as peças padrão).
update public.vertical_playbooks
set config = jsonb_set(config, '{property_strategy}', '{
  "required": ["tipo", "bairro", "venda_ou_aluguel", "preco", "quartos", "m2"],
  "pieces": {
    "vista": ["creative", "tour"],
    "localizacao": ["carousel", "creative"],
    "rotina": ["tour", "staging", "carousel"],
    "espaco": ["tour", "staging", "creative"],
    "detalhe": ["carousel", "creative"],
    "investimento": ["creative", "carousel"]
  },
  "default_pieces": ["creative", "carousel"],
  "tour_min_photos": 5,
  "hidden_fields": ["descricao", "video_tour"]
}'::jsonb, true)
where key in ('imoveis_rio', 'imoveis_us');
