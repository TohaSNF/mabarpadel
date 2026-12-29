-- Jalankan script ini sekali di Supabase Dashboard -> SQL Editor

create table if not exists public.users (
  id text primary key,
  name text not null,
  phone text not null unique,
  gender text not null default 'M',
  role text not null default 'user',
  created_at timestamptz not null default now()
);

create table if not exists public.tournaments (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Enable RLS with open anon policies for demo / club app usage
alter table public.users enable row level security;
alter table public.tournaments enable row level security;

drop policy if exists "Allow all access to users" on public.users;
create policy "Allow all access to users"
  on public.users for all
  using (true)
  with check (true);

drop policy if exists "Allow all access to tournaments" on public.tournaments;
create policy "Allow all access to tournaments"
  on public.tournaments for all
  using (true)
  with check (true);

-- Seed default admin account
insert into public.users (id, name, phone, gender, role, created_at)
values ('u-admin', 'Admin MabarPadel', '081234567890', 'M', 'admin', now())
on conflict (id) do nothing;

-- Enable Realtime sync across devices
alter publication supabase_realtime add table public.users;
alter publication supabase_realtime add table public.tournaments;
