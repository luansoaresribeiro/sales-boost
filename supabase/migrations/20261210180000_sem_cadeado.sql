-- Sem cadeado de exclusão (dono, 09/12 (8): "Tirar o cadeado de todas", confirmado depois de ver a regra 2). Zera a trava
-- nas empresas que a tinham (Sales Boost e Liga dos Sonhos), só pela coluna, sem ler outros dados. A coluna fica (nada é
-- apagado); para desfazer: update public.companies set delete_protected = true where id in (...).
update public.companies set delete_protected = false where delete_protected = true;
