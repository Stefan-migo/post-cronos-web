create table if not exists public.newsletter_subscribers (
  email text primary key,
  status text not null check (status in ('pending', 'confirmed', 'unsubscribed', 'bounced', 'complained')),
  consent_text text not null,
  consent_version text not null,
  requested_at timestamptz not null,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  bounced_at timestamptz,
  source text not null,
  updated_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

-- No policies: only the service role (which bypasses RLS) may read or write, so a leaked anon key cannot enumerate subscribers.
revoke all on public.newsletter_subscribers from anon, authenticated;

comment on table public.newsletter_subscribers is
  'Newsletter subscriber consent and delivery state; operational data, not editorial content.';

-- No status index: subscriber queries are keyed by email; scheduled bounce sweeps are not yet an established workload that justifies one.

-- Verify RLS is enabled and there are zero policies:
-- select c.relrowsecurity as rls_enabled,
--        (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = 'newsletter_subscribers') as policy_count
-- from pg_class c join pg_namespace n on n.oid = c.relnamespace
-- where n.nspname = 'public' and c.relname = 'newsletter_subscribers';
-- Verify row count:
-- select count(*) as subscriber_count from public.newsletter_subscribers;
