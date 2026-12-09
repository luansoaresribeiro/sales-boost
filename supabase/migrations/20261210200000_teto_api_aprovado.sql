-- Tetos da API do Higgsfield aprovados pelo dono (09/12): US$ 15 por dia e US$ 40 acumulados (benchmark F1.5 + primeiros
-- testes). É teto, não meta; nenhuma ultrapassagem automática (reserve_budget recusa).
update public.api_budget set daily_cap_usd = 15, total_cap_usd = 40, updated_at = now() where provider = 'higgsfield_api';
