-- Vários vídeos por empresa (dono, 11/12 (23): "Vários vídeos ao mesmo tempo"). Troca só o índice: antes, 1 pedido aberto
-- por empresa (incluindo pago e em produção); agora, 1 RASCUNHO por vez — pagos, em produção e entregues convivem.
-- Nenhum dado é alterado. Para voltar: recriar o índice com a lista antiga de estados.
drop index if exists public.presentation_requests_one_open;
create unique index presentation_requests_one_open on public.presentation_requests (company_id) where status in ('started', 'briefing_done', 'submitted');
