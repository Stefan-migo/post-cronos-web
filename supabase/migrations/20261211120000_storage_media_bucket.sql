-- Public bucket for editorial media (photos of the rooms, team portraits, process
-- gallery, newsletter covers).
--
-- Why Supabase Storage instead of Cloudflare R2: R2 requires a payment method
-- just to activate the service, and the account holder is Post-Cronos, not the
-- developer. Supabase is already the project's database, so this adds no new
-- vendor and no new credentials.
--
-- Access model:
--   - `public = true` means files are readable through
--     /storage/v1/object/public/media/<path> without authentication. That is the
--     point: they are published images on a public site.
--   - Writes are NOT public. `storage.objects` has RLS enabled with no policies,
--     so only the secret key (which bypasses RLS) can insert, update or delete.
--     The CMS holds that key; the website only reads.
--   - `file_size_limit` and `allowed_mime_types` are enforced by the storage
--     layer itself, so a bad upload is rejected before it becomes a broken page.
--
-- The bucket is created idempotently, so re-running the migration is a no-op.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  10485760, -- 10 MB per file
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public base URL for this bucket (copy into MEDIA_PUBLIC_BASE_URL):
--   https://<project-ref>.supabase.co/storage/v1/object/public/media
--
-- Verification after applying:
--   select id, public, file_size_limit, allowed_mime_types
--     from storage.buckets where id = 'media';
--   select count(*) from pg_policies
--    where schemaname = 'storage' and tablename = 'objects';
-- Expected: the bucket exists and is public; the policy count is whatever the
-- project already had (this migration adds none).
