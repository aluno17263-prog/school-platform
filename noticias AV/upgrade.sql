-- =========================================================
-- Upgrade de segurança — corre no Supabase > SQL Editor (não apaga dados)
-- =========================================================

-- 1) Notícias expiradas deixam de ser visíveis mesmo via API direta
drop policy if exists "ver_publicadas" on public.noticias;
create policy "ver_publicadas" on public.noticias
  for select using (estado = 'publicado' and (expira_em is null or expira_em > now()));

-- 2) Limites de tamanho (NOT VALID = não mexe nas linhas antigas)
alter table public.noticias drop constraint if exists noticias_tamanhos;
alter table public.noticias add constraint noticias_tamanhos
  check (char_length(titulo) <= 120 and char_length(corpo) <= 20000) not valid;
alter table public.sugestoes drop constraint if exists sugestoes_tamanho;
alter table public.sugestoes add constraint sugestoes_tamanho
  check (char_length(texto) <= 1000) not valid;

-- 3) Imagens só podem vir do nosso Storage (evita links externos/rastreio)
alter table public.noticias drop constraint if exists noticias_imagem_storage;
alter table public.noticias add constraint noticias_imagem_storage
  check (imagem_url is null or imagem_url like 'https://jgztvmerymispkksukll.supabase.co/storage/v1/object/public/noticias/%') not valid;

-- 4) Anti-spam: máx. 5 notícias pendentes por aluno e 5 sugestões por hora
create or replace function public.limitar_pendentes() returns trigger
language plpgsql security definer as $$
begin
  if new.tipo = 'aluno' and (select count(*) from public.noticias
      where autor_id = new.autor_id and estado = 'pendente') >= 5 then
    raise exception 'Já tens 5 notícias pendentes. Espera que sejam revistas.';
  end if;
  return new;
end $$;
drop trigger if exists trg_limitar_pendentes on public.noticias;
create trigger trg_limitar_pendentes before insert on public.noticias
  for each row execute function public.limitar_pendentes();

create or replace function public.limitar_sugestoes() returns trigger
language plpgsql security definer as $$
begin
  if (select count(*) from public.sugestoes
      where autor_id = new.autor_id and criado_em > now() - interval '1 hour') >= 5 then
    raise exception 'Enviaste muitas sugestões seguidas. Tenta daqui a uma hora.';
  end if;
  return new;
end $$;
drop trigger if exists trg_limitar_sugestoes on public.sugestoes;
create trigger trg_limitar_sugestoes before insert on public.sugestoes
  for each row execute function public.limitar_sugestoes();

-- 5) Descrição das imagens (acessibilidade e SEO)
alter table public.noticias add column if not exists imagem_alt text;
