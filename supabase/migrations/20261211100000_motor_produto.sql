-- Motor do vídeo do produto ligado ao Higgsfield (dono, 11/12 (20)). Só acrescenta: o estado do motor no pedido e a
-- autorização de gasto do dono (sem ela, nada é enviado ao Higgsfield). Nada existente é alterado.
alter table public.presentation_requests add column if not exists engine jsonb;
alter table public.presentation_requests add column if not exists engine_spend_ok boolean not null default false;
alter table public.presentation_requests add column if not exists engine_updated_at timestamptz;
