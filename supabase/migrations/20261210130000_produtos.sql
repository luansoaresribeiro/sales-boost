-- Aba Produtos (dono, 09/12): o cliente cadastra o produto UMA vez (nome, descrição, especificações reais e fotos reais) e
-- escolhe na hora de gerar o Product Showcase. SÓ ACRESCENTA: tabela nova, acessada só pelo servidor (função `products`,
-- que confere a empresa). Fotos ficam no bucket post-images (referência, sem duplicar arquivo).
create table if not exists public.company_products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  summary text check (summary is null or char_length(summary) <= 300),
  specs text check (specs is null or char_length(specs) <= 400),
  photos jsonb not null default '[]'::jsonb,   -- [{url, path, role: frente|detalhe|uso|extra}]
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists company_products_company on public.company_products (company_id, updated_at desc);
alter table public.company_products enable row level security;
revoke all on public.company_products from anon, authenticated;
