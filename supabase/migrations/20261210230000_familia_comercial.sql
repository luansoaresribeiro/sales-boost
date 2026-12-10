-- 10/12 (4): linha Comercial. Só amplia as famílias aceitas no Fluxo (testes e lições); nenhum dado muda.
alter table public.flow_tests drop constraint if exists flow_tests_family_check;
alter table public.flow_tests add constraint flow_tests_family_check check (family in ('apresentacao', 'showcase', 'tour', 'comercial'));
alter table public.flow_learnings drop constraint if exists flow_learnings_family_check;
alter table public.flow_learnings add constraint flow_learnings_family_check check (family in ('apresentacao', 'showcase', 'tour', 'comercial'));
