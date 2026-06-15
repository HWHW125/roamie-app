-- ROAMIE initial schema

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Roamie Traveler',
  avatar_path text,
  bio text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  city text not null check (char_length(city) between 1 and 120),
  country text not null default '',
  start_date date not null,
  end_date date not null,
  status text not null default 'draft' check (status in ('draft', 'ongoing', 'finished')),
  mood text,
  tags text[] not null default '{}',
  cover_style text not null default 'Postcard',
  cover_path text,
  distance_km numeric(10, 2) not null default 0 check (distance_km >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint trips_date_order check (end_date >= start_date)
);

create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  place_name text not null default '',
  note text not null default '',
  mood text,
  weather text,
  happened_at timestamptz not null default timezone('utc', now()),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  tags text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.moment_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  moment_id uuid not null references public.moments(id) on delete cascade,
  storage_path text not null unique,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists profiles_display_name_idx on public.profiles (display_name);
create index if not exists trips_user_id_status_idx on public.trips (user_id, status);
create index if not exists trips_user_id_dates_idx on public.trips (user_id, start_date desc);
create index if not exists moments_user_id_idx on public.moments (user_id);
create index if not exists moments_trip_id_happened_at_idx
  on public.moments (trip_id, happened_at);
create index if not exists moment_photos_moment_id_sort_order_idx
  on public.moment_photos (moment_id, sort_order);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trips_set_updated_at on public.trips;
create trigger trips_set_updated_at
before update on public.trips
for each row execute function public.set_updated_at();

drop trigger if exists moments_set_updated_at on public.moments;
create trigger moments_set_updated_at
before update on public.moments
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), 'Roamie Traveler')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.moments enable row level security;
alter table public.moment_photos enable row level security;

create policy "profiles_select_own"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "profiles_insert_own"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "profiles_update_own"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "trips_select_own"
on public.trips for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "trips_insert_own"
on public.trips for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "trips_update_own"
on public.trips for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "trips_delete_own"
on public.trips for delete
to authenticated
using ((select auth.uid()) = user_id);

create policy "moments_select_own"
on public.moments for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "moments_insert_own"
on public.moments for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.trips
    where trips.id = trip_id
      and trips.user_id = (select auth.uid())
  )
);

create policy "moments_update_own"
on public.moments for update
to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.trips
    where trips.id = trip_id
      and trips.user_id = (select auth.uid())
  )
);

create policy "moments_delete_own"
on public.moments for delete
to authenticated
using ((select auth.uid()) = user_id);

create policy "moment_photos_select_own"
on public.moment_photos for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "moment_photos_insert_own"
on public.moment_photos for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.moments
    where moments.id = moment_id
      and moments.user_id = (select auth.uid())
  )
);

create policy "moment_photos_update_own"
on public.moment_photos for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "moment_photos_delete_own"
on public.moment_photos for delete
to authenticated
using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'moment-photos',
  'moment-photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "moment_photos_storage_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'moment-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "moment_photos_storage_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'moment-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "moment_photos_storage_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'moment-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'moment-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "moment_photos_storage_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'moment-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "avatars_storage_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "avatars_storage_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "avatars_storage_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "avatars_storage_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
