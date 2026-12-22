alter table public.newsletter_subscribers
  add column if not exists welcome_sent_at timestamptz;

comment on column public.newsletter_subscribers.welcome_sent_at is
  'When the single welcome email was accepted by the provider; null means delivery or recovery is still pending.';

-- Keep the table private: RLS enabled with no policies and service_role-only grants.
alter table public.newsletter_subscribers enable row level security;

revoke all on public.newsletter_subscribers from anon, authenticated;

grant usage on schema public to service_role;

grant select, insert, update, delete on public.newsletter_subscribers to service_role;
