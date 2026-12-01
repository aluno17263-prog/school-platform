-- =========================================================
-- Sugestões dos alunos para os admins
-- Corre isto no SQL Editor do Supabase (é uma ADIÇÃO ao que já tens,
-- não apagues nada do que já existe)
-- =========================================================

create table public.sugestoes (
  id uuid primary key default gen_random_uuid(),
  autor_id uuid not null references public.profiles(id) on delete cascade,
  texto text not null,
  lida boolean not null default false,
  criado_em timestamptz not null default now()
);

alter table public.sugestoes enable row level security;

-- aluno autenticado pode enviar sugestão
create policy "aluno_sugere" on public.sugestoes
  for insert with check (auth.uid() = autor_id);

-- autor vê as suas próprias sugestões
create policy "autor_ve_suas_sugestoes" on public.sugestoes
  for select using (auth.uid() = autor_id);

-- admin vê todas
create policy "admin_ve_sugestoes" on public.sugestoes
  for select using (public.is_admin());

-- só admin pode marcar como lida / apagar
create policy "admin_marca_lida" on public.sugestoes
  for update using (public.is_admin());

create policy "admin_apaga_sugestao" on public.sugestoes
  for delete using (public.is_admin());
