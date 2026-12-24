-- First Light database schema and Auth authorization.
-- Run once in the Supabase SQL Editor on the First Light project.
create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'reader' check (role in ('reader','reporter','editor','admin')),
  created_at timestamptz not null default now()
);
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_hi text, summary_en text, summary_hi text,
  body_en text, body_hi text, slug text not null unique,
  category text, state text, district text, author_name text,
  source_name text, source_url text unique,
  status text not null default 'draft' check(status in ('draft','review','published','archived')),
  is_featured boolean not null default false,
  published_at timestamptz, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.opinions (
  id uuid primary key default gen_random_uuid(),
  display_name text not null, topic text, body text not null,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title_en text not null, title_hi text, description text,
  video_url text not null, source_name text, verification_notes text,
  status text not null default 'draft' check(status in ('draft','review','published','archived')),
  state text, district text, created_at timestamptz not null default now()
);
create table if not exists public.ad_campaigns (
  id uuid primary key default gen_random_uuid(),
  advertiser text not null, placement text not null,
  creative_url text, target_url text, starts_at timestamptz, ends_at timestamptz,
  status text not null default 'draft' check(status in ('draft','active','paused','ended'))
);

create index if not exists articles_status_date_idx on public.articles(status,published_at desc);
create index if not exists articles_location_idx on public.articles(state,district,status);
create index if not exists opinions_moderation_idx on public.opinions(status,created_at desc);

alter table public.profiles enable row level security;
alter table public.articles enable row level security;
alter table public.opinions enable row level security;
alter table public.videos enable row level security;
alter table public.ad_campaigns enable row level security;

-- This function lives outside exposed schemas. It checks the server-controlled
-- profiles.role column, never user-editable auth user_metadata.
create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('reporter','editor','admin')
  );
$$;
revoke all on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;

-- Every new Auth user receives the least-privileged reader role.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name',''), 'reader')
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

drop policy if exists "articles readable" on public.articles;
drop policy if exists "staff create articles" on public.articles;
drop policy if exists "staff update articles" on public.articles;
drop policy if exists "staff delete articles" on public.articles;
create policy "published articles or staff can read" on public.articles for select
  using (status = 'published' or (select private.is_staff()));
create policy "staff create articles" on public.articles for insert
  to authenticated with check ((select private.is_staff()));
create policy "staff update articles" on public.articles for update
  to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff delete articles" on public.articles for delete
  to authenticated using ((select private.is_staff()));

drop policy if exists "videos readable" on public.videos;
drop policy if exists "staff manage videos" on public.videos;
create policy "published videos or staff can read" on public.videos for select
  using (status = 'published' or (select private.is_staff()));
create policy "staff insert videos" on public.videos for insert
  to authenticated with check ((select private.is_staff()));
create policy "staff update videos" on public.videos for update
  to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff delete videos" on public.videos for delete
  to authenticated using ((select private.is_staff()));

drop policy if exists "public submit opinions" on public.opinions;
drop policy if exists "staff read opinions" on public.opinions;
drop policy if exists "staff moderate opinions" on public.opinions;
create policy "public submit opinions" on public.opinions for insert
  to anon, authenticated with check (status = 'pending');
create policy "staff read opinions" on public.opinions for select
  to authenticated using ((select private.is_staff()));
create policy "staff moderate opinions" on public.opinions for update
  to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));

drop policy if exists "staff manage ad campaigns" on public.ad_campaigns;
create policy "staff read ad campaigns" on public.ad_campaigns for select
  to authenticated using ((select private.is_staff()));
create policy "staff insert ad campaigns" on public.ad_campaigns for insert
  to authenticated with check ((select private.is_staff()));
create policy "staff update ad campaigns" on public.ad_campaigns for update
  to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "staff delete ad campaigns" on public.ad_campaigns for delete
  to authenticated using ((select private.is_staff()));

drop policy if exists "read own profile" on public.profiles;
create policy "users read own profile" on public.profiles for select
  to authenticated using (auth.uid() = id);
create policy "staff read profiles" on public.profiles for select
  to authenticated using ((select private.is_staff()));
