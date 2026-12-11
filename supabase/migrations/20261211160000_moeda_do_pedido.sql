-- Moeda do pedido (dono, 11/12 (25)): o idioma escolhido na plataforma decide se o vídeo é cobrado em real ou dólar.
-- Só acrescenta: pedidos existentes ficam em 'brl' (todos foram em real).
alter table public.presentation_requests
  add column if not exists currency text not null default 'brl' check (currency in ('brl', 'usd'));
