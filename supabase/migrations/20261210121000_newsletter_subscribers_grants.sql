-- The site talks to this table with the secret key (`sb_secret_...`, the old
-- `service_role`) from the server only. Some projects no longer grant `public`
-- tables to that role by default, so the grant is explicit here instead of
-- relying on the project's default privileges.
--
-- `grant` is idempotent: re-running it is a no-op.
--
-- RLS stays enabled with zero policies, and `anon`/`authenticated` stay revoked
-- from the previous migration. The service role bypasses RLS, which is exactly
-- why the table must never be reachable with the publishable key.

grant usage on schema public to service_role;

grant select, insert, update, delete on public.newsletter_subscribers to service_role;

-- Verification after applying:
--   select grantee, privilege_type
--     from information_schema.role_table_grants
--    where table_name = 'newsletter_subscribers'
--    order by grantee, privilege_type;
-- Expected: only `postgres` and `service_role` appear. No `anon`, no `authenticated`.
