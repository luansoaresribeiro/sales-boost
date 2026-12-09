-- Checagem criativa com nota (dono, 09/12 (7)): cada teste guarda a nota de 1 a 5 nos 8 critérios. Só acrescenta (coluna
-- nova, nada é alterado nos dados existentes).
alter table public.flow_tests add column if not exists scores jsonb;
