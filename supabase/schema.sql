-- First Light database schema. Run in Supabase SQL editor.
create extension if not exists pgcrypto;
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
create or replace function public.is_staff()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('reporter','editor','admin')
  );
$$;
grant execute on function public.is_staff() to authenticated;
create policy "articles readable" on public.articles for select
using (status='published' or public.is_staff());
create policy "staff create articles" on public.articles for insert
to authenticated with check (public.is_staff());
create policy "staff update articles" on public.articles for update
to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff delete articles" on public.articles for delete
to authenticated using (public.is_staff());
create policy "videos readable" on public.videos for select
using (status='published' or public.is_staff());
create policy "staff manage videos" on public.videos for all
to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "public submit opinions" on public.opinions for insert
to anon, authenticated with check (status='pending');
create policy "staff read opinions" on public.opinions for select
to authenticated using (public.is_staff());
create policy "staff moderate opinions" on public.opinions for update
to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff manage ad campaigns" on public.ad_campaigns for all
to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "read own profile" on public.profiles for select
to authenticated using (auth.uid()=id);
