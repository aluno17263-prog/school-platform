-- Cola isto no Supabase: SQL Editor -> New query -> Run

insert into storage.buckets (id, name, public)
values ('podcasts', 'podcasts', false)
on conflict (id) do update set public = false;

drop policy if exists "podcasts_ler_autenticados" on storage.objects;

create policy "podcasts_ler_autenticados"
on storage.objects for select to authenticated
using (bucket_id = 'podcasts');
