-- Presentation payloads are delivered only by the authenticated server route.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'private-presentations', 'private-presentations', false, 8388608,
  array['text/html', 'text/javascript', 'application/javascript', 'text/css',
        'application/json', 'model/gltf-binary', 'image/webp', 'text/plain']
)
on conflict (id) do nothing;

do $$
begin
  if exists (select 1 from storage.buckets where id = 'private-presentations' and public) then
    raise exception 'The private-presentations bucket must be private before this migration can proceed';
  end if;
end $$;

-- A restrictive policy also protects this bucket if another application policy
-- permits broader Storage access. The server service role bypasses RLS.
create policy "private_presentations_server_only"
on storage.objects as restrictive
for all to anon, authenticated
using (bucket_id <> 'private-presentations')
with check (bucket_id <> 'private-presentations');
