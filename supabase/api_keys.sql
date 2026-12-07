-- Optional persistence for Admin Dashboard integration keys.
-- Run in the project SQL editor when ready.

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  key_value text not null unique,
  scope text not null check (scope in ('products:read', 'full:read')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  last_used_at timestamptz null
);

create index if not exists api_keys_is_active_idx on public.api_keys (is_active);
create index if not exists api_keys_key_value_idx on public.api_keys (key_value);

alter table public.api_keys enable row level security;

drop policy if exists "api_keys_select_anon" on public.api_keys;
create policy "api_keys_select_anon"
  on public.api_keys for select
  using (true);

drop policy if exists "api_keys_insert_anon" on public.api_keys;
create policy "api_keys_insert_anon"
  on public.api_keys for insert
  with check (true);

drop policy if exists "api_keys_update_anon" on public.api_keys;
create policy "api_keys_update_anon"
  on public.api_keys for update
  using (true)
  with check (true);

drop policy if exists "api_keys_delete_anon" on public.api_keys;
create policy "api_keys_delete_anon"
  on public.api_keys for delete
  using (true);
