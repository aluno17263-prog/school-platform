-- =========================================================
-- Prazo de validade das notícias (90 dias)
-- Corre isto no SQL Editor do Supabase (é uma ADIÇÃO, não apaga nada)
-- =========================================================

-- Nova coluna com a data em que a notícia deixa de aparecer no site
alter table public.noticias add column expira_em timestamptz;

-- Dá 90 dias de validade às notícias já publicadas que ainda não têm prazo
update public.noticias
set expira_em = publicado_em + interval '90 days'
where estado = 'publicado' and expira_em is null and publicado_em is not null;
