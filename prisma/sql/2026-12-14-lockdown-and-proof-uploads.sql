-- Applied manually to the live Supabase database (Prisma does not manage RLS
-- or storage policies, and `prisma db push` leaves them untouched).

-- 1) Close the public data API.
-- Every app table was readable and writable with the public anon key (which
-- ships in the browser bundle). The app only talks to these tables through
-- Prisma as the `postgres` owner role, which bypasses RLS, so enabling RLS
-- with no policies blocks anon/authenticated API access without changing
-- anything for the app.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- 2) Let portal clients (not signed in) upload proof-of-payment screenshots.
-- Uploads are allowed only under payment-proofs/<sha256(portal token)>/...
-- for an active, unexpired OWNER link. The hash keeps the token itself out
-- of the public file URL. The helper lives in a schema the data API does
-- not expose.
create schema if not exists private;

create or replace function private.is_owner_portal_token_hash(h text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.access_tokens a
    where encode(sha256(convert_to(a.token, 'UTF8')), 'hex') = h
      and a."isActive"
      and a.type = 'OWNER'
      and (a."expiresAt" is null or a."expiresAt" > now())
  );
$$;

revoke all on function private.is_owner_portal_token_hash(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_owner_portal_token_hash(text) to anon, authenticated;

drop policy if exists "Portal clients upload payment proofs" on storage.objects;
create policy "Portal clients upload payment proofs"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'furniche-media'
    and (storage.foldername(name))[1] = 'payment-proofs'
    and private.is_owner_portal_token_hash((storage.foldername(name))[2])
  );
