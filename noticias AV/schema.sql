-- =========================================================
-- Alvaro Velho — Site de Notícias
-- Corre este ficheiro inteiro no Supabase: Dashboard > SQL Editor > New query
-- =========================================================

-- 1) Tabela de perfis (ligada a auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  tipo text not null default 'aluno' check (tipo in ('aluno','admin')),
  criado_em timestamptz not null default now()
);

-- 2) Tabela de notícias
create table public.noticias (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null references public.profiles(id) on delete cascade,
  titulo text not null,
  corpo text not null,
  imagem_url text,
  tipo text not null check (tipo in ('oficial','aluno')),
  estado text not null default 'pendente' check (estado in ('pendente','publicado','rejeitado')),
  motivo_rejeicao text,
  criado_em timestamptz not null default now(),
  publicado_em timestamptz
);

-- 3) DOMÍNIO PERMITIDO — muda aqui para o domínio real do email escolar
--    (ex: se os emails são nome@alvarovelho.edu.pt, mete 'alvarovelho.edu.pt')
create or replace function public.dominio_permitido()
returns text language sql immutable as $$ select 'alvarovelho.pt' $$;

-- 4) Trigger: ao criar conta, valida o domínio do email e cria o perfil
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  if right(new.email, length(public.dominio_permitido()) + 1) <> ('@' || public.dominio_permitido()) then
    raise exception 'Só emails @% podem registar-se.', public.dominio_permitido();
  end if;

  insert into public.profiles (id, nome, email, tipo)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email,'@',1)), new.email, 'aluno');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5) Função auxiliar: o utilizador atual é admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and tipo = 'admin'
  );
$$;

-- 6) RLS — ligar
alter table public.profiles enable row level security;
alter table public.noticias enable row level security;

-- profiles: cada um vê o seu; admins veem todos
create policy "ver_proprio_perfil" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

-- noticias: toda a gente (mesmo visitantes) vê publicadas
create policy "ver_publicadas" on public.noticias
  for select using (estado = 'publicado');

-- noticias: autor vê as suas próprias, mesmo pendentes/rejeitadas
create policy "autor_ve_as_suas" on public.noticias
  for select using (auth.uid() = autor_id);

-- noticias: admin vê tudo
create policy "admin_ve_tudo" on public.noticias
  for select using (public.is_admin());

-- noticias: aluno autenticado pode submeter (fica sempre pendente, tipo aluno)
create policy "aluno_submete" on public.noticias
  for insert with check (
    auth.uid() = autor_id and tipo = 'aluno' and estado = 'pendente'
  );

-- noticias: admin pode publicar notícias oficiais diretamente
create policy "admin_publica_oficial" on public.noticias
  for insert with check (
    public.is_admin() and tipo = 'oficial' and estado = 'publicado'
  );

-- noticias: só admin pode aprovar/rejeitar/editar
create policy "admin_atualiza" on public.noticias
  for update using (public.is_admin());

-- noticias: só admin pode apagar
create policy "admin_apaga" on public.noticias
  for delete using (public.is_admin());

-- =========================================================
-- Depois de criares a tua conta de admin (regista-te normalmente no site),
-- torna-te admin com isto (troca o email):
--
-- update public.profiles set tipo = 'admin' where email = 'teu-email@alvarovelho.pt';
-- =========================================================
