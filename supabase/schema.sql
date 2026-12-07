-- ===========================================================================
-- Personal Space - database checks and the one migration this build needs
-- Run in: Supabase dashboard -> SQL Editor
-- Run section by section, top to bottom. Nothing here deletes content.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- SECTION A - READ ONLY. Run this first and look at the output.
-- ---------------------------------------------------------------------------

-- A1. Is RLS actually enabled on every table?
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('entries', 'attachments', 'admin_users');

-- A2. What policies exist today?
select tablename, policyname, cmd, roles, qual, withcheck
from pg_policies
where schemaname in ('public', 'storage')
order by tablename, policyname;

-- A3. What columns does entries actually have?
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'entries'
order by ordinal_position;


-- ---------------------------------------------------------------------------
-- SECTION B - MIGRATION. Adds the `kind` column the site uses to split
-- content into Projects / Thoughts / Puzzles. Safe to run more than once.
-- ---------------------------------------------------------------------------

alter table public.entries
  add column if not exists kind text;

update public.entries
set kind = 'project'
where kind is null;

alter table public.entries
  alter column kind set default 'project',
  alter column kind set not null;

alter table public.entries
  drop constraint if exists entries_kind_check;

alter table public.entries
  add constraint entries_kind_check
  check (kind in ('project', 'thought', 'puzzle'));

-- Make sure the timestamp columns the app writes to exist.
alter table public.entries
  add column if not exists updated_at timestamptz default now();

alter table public.entries
  add column if not exists published_at timestamptz;

-- Index the queries the public site runs.
create index if not exists entries_status_kind_published_idx
  on public.entries (status, kind, published_at desc);


-- ---------------------------------------------------------------------------
-- SECTION C - Make deleting an entry also delete its attachment rows.
-- The storage files themselves are removed by the app before the delete.
-- ---------------------------------------------------------------------------

do $$
declare
  fk_name text;
begin
  select tc.constraint_name
    into fk_name
  from information_schema.table_constraints tc
  join information_schema.key_column_usage kcu
    on tc.constraint_name = kcu.constraint_name
   and tc.table_schema = kcu.table_schema
  where tc.table_schema = 'public'
    and tc.table_name = 'attachments'
    and tc.constraint_type = 'FOREIGN KEY'
    and kcu.column_name = 'entry_id'
  limit 1;

  if fk_name is not null then
    execute format('alter table public.attachments drop constraint %I', fk_name);
  end if;
end $$;

alter table public.attachments
  add constraint attachments_entry_id_fkey
  foreign key (entry_id) references public.entries (id) on delete cascade;


-- ---------------------------------------------------------------------------
-- SECTION D - Only run these if Section A showed a policy is MISSING.
-- Re-running is safe: each policy is dropped before it is recreated.
-- ---------------------------------------------------------------------------

-- Entries: administrators read everything.
drop policy if exists "Admins can read all entries" on public.entries;
create policy "Admins can read all entries"
  on public.entries for select
  to authenticated
  using (public.is_admin());

-- Entries: administrators create.
drop policy if exists "Admins can create entries" on public.entries;
create policy "Admins can create entries"
  on public.entries for insert
  to authenticated
  with check (public.is_admin());

-- Entries: administrators update.
drop policy if exists "Admins can update entries" on public.entries;
create policy "Admins can update entries"
  on public.entries for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Entries: administrators delete.
drop policy if exists "Admins can delete entries" on public.entries;
create policy "Admins can delete entries"
  on public.entries for delete
  to authenticated
  using (public.is_admin());

-- Entries: visitors read published rows only.
drop policy if exists "Public can read published entries" on public.entries;
create policy "Public can read published entries"
  on public.entries for select
  to anon, authenticated
  using (status = 'published');

-- Attachments: administrators read everything.
drop policy if exists "Admins can read all attachments" on public.attachments;
create policy "Admins can read all attachments"
  on public.attachments for select
  to authenticated
  using (public.is_admin());

-- Attachments: administrators create.
drop policy if exists "Admins can create attachments" on public.attachments;
create policy "Admins can create attachments"
  on public.attachments for insert
  to authenticated
  with check (public.is_admin());

-- Attachments: administrators update.
drop policy if exists "Admins can update attachments" on public.attachments;
create policy "Admins can update attachments"
  on public.attachments for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Attachments: administrators delete.
drop policy if exists "Admins can delete attachments" on public.attachments;
create policy "Admins can delete attachments"
  on public.attachments for delete
  to authenticated
  using (public.is_admin());

-- Attachments: visitors read rows that belong to a published entry.
drop policy if exists "Public can read published attachments" on public.attachments;
create policy "Public can read published attachments"
  on public.attachments for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.entries e
      where e.id = attachments.entry_id
        and e.status = 'published'
    )
  );


-- ---------------------------------------------------------------------------
-- SECTION E - Verify after running B, C and D.
-- Expect: rowsecurity = true for all three tables, and one `kind` column.
-- ---------------------------------------------------------------------------
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('entries', 'attachments', 'admin_users');
