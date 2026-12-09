-- Product Showcase nível 3 (dono, 09/12 (7)): link opcional do modelo 3D/CAD do fabricante. Só acrescenta (coluna nova).
alter table public.company_products add column if not exists cad_url text check (cad_url is null or (cad_url ~ '^https://' and char_length(cad_url) <= 500));
