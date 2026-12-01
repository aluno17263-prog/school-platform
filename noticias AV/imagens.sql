-- =========================================================
-- Fotos das notícias: corre este ficheiro inteiro no Supabase
-- Dashboard > SQL Editor > New query > colar > Run
-- =========================================================

-- Pasta (bucket) pública para as fotos, máx. 5 MB cada
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('noticias', 'noticias', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

-- Quem tem sessão iniciada só pode enviar para a sua própria pasta
create policy "upload_imagens_noticias" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'noticias'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Só admins podem apagar fotos
create policy "admin_apaga_imagens_noticias" on storage.objects
  for delete to authenticated
  using (bucket_id = 'noticias' and public.is_admin());
