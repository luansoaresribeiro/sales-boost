-- Pedido de apresentação comercial em vídeo (dono, 06/12). SÓ ACRESCENTA: tabela nova + acesso de leitura da própria conta.
-- Nada existente é alterado nem apagado. Repetível (if not exists / drop policy if exists). Sem gatilho, sem cron, sem cobrança.
--
-- Estados: submitted (recebido) → approved → in_production → delivered; ou declined. Regras em
-- supabase/functions/_shared/presentationForm.ts. Gravar é só pelo servidor (função presentation-request).
create table if not exists public.presentation_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null,
  answers jsonb not null default '{}'::jsonb,
  status text not null default 'submitted' check (status in ('submitted', 'approved', 'in_production', 'delivered', 'declined')),
  video_url text,
  owner_note text,
  approved_at timestamptz,
  delivered_at timestamptz,
  declined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Um pedido aberto por empresa (repetir o envio não duplica).
create unique index if not exists presentation_requests_one_open on public.presentation_requests (company_id)
  where status in ('submitted', 'approved', 'in_production');
create index if not exists presentation_requests_status_created on public.presentation_requests (status, created_at desc);

alter table public.presentation_requests enable row level security;
-- A conta só LÊ os próprios pedidos. Sem política de escrita: inserir/alterar é só pelo servidor (service role).
drop policy if exists presentation_requests_read_own on public.presentation_requests;
create policy presentation_requests_read_own on public.presentation_requests
  for select to authenticated
  using (company_id in (select id from public.companies where user_id = (select auth.uid())));
revoke insert, update, delete on public.presentation_requests from anon, authenticated;
