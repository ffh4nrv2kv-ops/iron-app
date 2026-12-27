-- IRON – Supabase schema med Row-Level Security på varje tabell
-- Kör i Supabase SQL Editor. Skapar tabeller, index, RLS-policies och storage-buckets.

create extension if not exists "pgcrypto";

-- ---------- Profiler ----------
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  bio text default '',
  city text default '',
  height_cm numeric,
  weight_kg numeric,
  goal text check (goal in ('strength','muscle','fatloss','fitness')),
  level text check (level in ('beginner','intermediate','advanced')),
  days_per_week int check (days_per_week between 1 and 7),
  equipment text[] default '{}',
  unit text default 'kg' check (unit in ('kg','lbs')),
  lang text default 'sv' check (lang in ('sv','en')),
  is_pro boolean not null default false,
  is_private boolean not null default false, -- privat konto: bara ömsesidiga vänner ser profil, pass och inlägg
  onboarded boolean not null default false,
  terms_accepted_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists profiles_display_name_lower_idx on public.profiles (lower(display_name));
create index if not exists profiles_username_lower_idx on public.profiles (lower(username));

-- Skydda is_pro mot direkt skrivning från klienter (endast service_role / webhook får ändra is_pro)
create or replace function public.protect_profile_is_pro()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated' then
    if tg_op = 'INSERT' then
      new.is_pro := false;
    elsif tg_op = 'UPDATE' then
      new.is_pro := old.is_pro;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_is_pro on public.profiles;
create trigger protect_profile_is_pro
  before insert or update on public.profiles
  for each row execute function public.protect_profile_is_pro();

-- ---------- Sociala relationer ----------
create table if not exists public.follows (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,      -- följaren
  following_id uuid not null references auth.users(id) on delete cascade, -- den som följs
  created_at timestamptz default now(),
  unique (user_id, following_id),
  check (user_id <> following_id)
);
create index if not exists follows_user_idx on public.follows(user_id);
create index if not exists follows_following_idx on public.follows(following_id);

-- Ömsesidiga vänner (som TikTok/Instagram): båda följer varandra.
-- WITH (security_invoker = true) så vyn alltid respekterar RLS för anropande användare.
create or replace view public.mutual_friends
with (security_invoker = true) as
  select a.user_id, a.following_id as friend_id
  from public.follows a
  join public.follows b on b.user_id = a.following_id and b.following_id = a.user_id;

-- Hjälpfunktioner (SECURITY INVOKER – respekterar RLS på public.follows)
create or replace function public.is_following(target uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1 from public.follows f
    where f.user_id = (select auth.uid()) and f.following_id = target
  );
$$;

create or replace function public.is_mutual(target uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1 from public.follows a
    where a.user_id = (select auth.uid()) and a.following_id = target
  ) and exists (
    select 1 from public.follows b
    where b.user_id = target and b.following_id = (select auth.uid())
  );
$$;

-- ---------- Träning ----------
create table if not exists public.folders (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);
create index if not exists folders_user_idx on public.folders(user_id);

create table if not exists public.routines (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  folder_id text references public.folders(id) on delete set null,
  name text not null,
  items jsonb not null default '[]',
  note text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists routines_user_idx on public.routines(user_id);

create table if not exists public.workouts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  started_at timestamptz not null,
  finished_at timestamptz,
  exercises jsonb not null default '[]',   -- [{exerciseId, sets:[{weight,reps,rpe,type}], note, restSec, supersetId}]
  shared boolean not null default true,
  visibility text not null default 'public' check (visibility in ('public', 'friends')),
  photo_url text,
  caption text,
  created_at timestamptz default now()
);
create index if not exists workouts_user_started_idx on public.workouts(user_id, started_at desc);
create index if not exists workouts_shared_started_idx on public.workouts(started_at desc) where shared = true;

create table if not exists public.custom_exercises (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name_sv text not null,
  name_en text,
  primary_muscle text not null,
  secondary_muscles text[] default '{}',
  equipment text not null,
  pattern text,
  created_at timestamptz default now()
);
create index if not exists custom_exercises_user_idx on public.custom_exercises(user_id);

-- ---------- Kropp ----------
create table if not exists public.body_entries (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  weight numeric, body_fat numeric, chest numeric, waist numeric, arms numeric, legs numeric,
  created_at timestamptz default now()
);
create index if not exists body_entries_user_date_idx on public.body_entries(user_id, date);

create table if not exists public.progress_photos (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  pose text check (pose in ('front','side','back')),
  storage_path text not null,
  created_at timestamptz default now()
);
create index if not exists progress_photos_user_date_idx on public.progress_photos(user_id, date);

-- ---------- Kost ----------
create table if not exists public.nutrition_logs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  name text not null,
  kcal int not null check (kcal >= 0),
  protein int not null check (protein >= 0),
  created_at timestamptz default now()
);
create index if not exists nutrition_user_date_idx on public.nutrition_logs(user_id, date);

create table if not exists public.supplement_logs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  supplement text not null,
  taken boolean not null default true
);
create index if not exists supplement_logs_user_date_idx on public.supplement_logs(user_id, date);

-- ---------- Socialt flöde ----------
create table if not exists public.likes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id text not null references public.workouts(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, post_id)
);
create index if not exists likes_post_idx on public.likes(post_id);

create table if not exists public.comments (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id text not null references public.workouts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz default now()
);
create index if not exists comments_post_idx on public.comments(post_id);

create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  read boolean not null default false,
  created_at timestamptz default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);

create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan text check (plan in ('monthly','yearly')),
  status text,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  updated_at timestamptz default now()
);
create index if not exists subscriptions_customer_idx on public.subscriptions(stripe_customer_id);

-- user_id fylls automatiskt från auth.uid() om klienten inte skickar det
create or replace function public.set_user_id()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.user_id is null then
    new.user_id := auth.uid();
  end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['folders','routines','workouts','custom_exercises','body_entries','progress_photos','nutrition_logs','supplement_logs','likes','comments','follows','notifications','profiles']
  loop
    execute format('drop trigger if exists set_user_id on public.%I', t);
    execute format('create trigger set_user_id before insert on public.%I for each row execute function public.set_user_id()', t);
  end loop;
end $$;

-- ---------- Row-Level Security ----------
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.folders enable row level security;
alter table public.routines enable row level security;
alter table public.workouts enable row level security;
alter table public.custom_exercises enable row level security;
alter table public.body_entries enable row level security;
alter table public.progress_photos enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.supplement_logs enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.subscriptions enable row level security;

-- Egen data: explicita SELECT / INSERT / UPDATE / DELETE policies TO authenticated
do $$
declare t text;
begin
  foreach t in array array['folders','routines','custom_exercises','body_entries','progress_photos','nutrition_logs','supplement_logs','notifications']
  loop
    execute format('drop policy if exists "own_all" on public.%I', t);
    execute format('drop policy if exists "own_select" on public.%I', t);
    execute format('drop policy if exists "own_insert" on public.%I', t);
    execute format('drop policy if exists "own_update" on public.%I', t);
    execute format('drop policy if exists "own_delete" on public.%I', t);

    execute format('create policy "own_select" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own_insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own_update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own_delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Profiler: alla inloggade kan läsa profilinfo (för sök & flöde), bara ägaren kan skapa/ändra/radera
drop policy if exists "profiles_read" on public.profiles;
drop policy if exists "profiles_write" on public.profiles;
drop policy if exists "profiles_insert" on public.profiles;
drop policy if exists "profiles_update" on public.profiles;
drop policy if exists "profiles_delete" on public.profiles;

create policy "profiles_read" on public.profiles
  for select to authenticated
  using (true);
create policy "profiles_insert" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "profiles_update" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "profiles_delete" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Följningar: se relationer som rör dig, skapa/ta bort dina egna
drop policy if exists "follows_read" on public.follows;
drop policy if exists "follows_write" on public.follows;
drop policy if exists "follows_delete" on public.follows;

create policy "follows_read" on public.follows
  for select to authenticated
  using ((select auth.uid()) = user_id or (select auth.uid()) = following_id);
create policy "follows_write" on public.follows
  for insert to authenticated
  with check ((select auth.uid()) = user_id and user_id <> following_id);
create policy "follows_delete" on public.follows
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Pass: ägaren har full åtkomst; ömsesidiga vänner ser alla delade pass; övriga ser publika pass från icke-privata konton
drop policy if exists "workouts_own" on public.workouts;
drop policy if exists "workouts_own_select" on public.workouts;
drop policy if exists "workouts_own_insert" on public.workouts;
drop policy if exists "workouts_own_update" on public.workouts;
drop policy if exists "workouts_own_delete" on public.workouts;
drop policy if exists "workouts_friends_read" on public.workouts;
drop policy if exists "workouts_select" on public.workouts;

create policy "workouts_select" on public.workouts
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (
      shared = true and (
        public.is_mutual(user_id)
        or (
          visibility = 'public'
          and not exists (
            select 1 from public.profiles pr
            where pr.user_id = workouts.user_id and pr.is_private = true
          )
        )
      )
    )
  );

create policy "workouts_own_insert" on public.workouts
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "workouts_own_update" on public.workouts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "workouts_own_delete" on public.workouts
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Likes & kommentarer: läs på pass du får se, skriv/radera endast egna
drop policy if exists "likes_read" on public.likes;
create policy "likes_read" on public.likes
  for select to authenticated
  using (
    exists (
      select 1 from public.workouts w
      where w.id = post_id
        and (
          w.user_id = (select auth.uid())
          or (
            w.shared = true and (
              public.is_mutual(w.user_id)
              or (
                w.visibility = 'public'
                and not exists (select 1 from public.profiles pr where pr.user_id = w.user_id and pr.is_private = true)
              )
            )
          )
        )
    )
  );
create policy "likes_write" on public.likes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "likes_delete" on public.likes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "comments_read" on public.comments;
drop policy if exists "comments_write" on public.comments;
drop policy if exists "comments_delete" on public.comments;

create policy "comments_read" on public.comments
  for select to authenticated
  using (
    exists (
      select 1 from public.workouts w
      where w.id = post_id
        and (
          w.user_id = (select auth.uid())
          or (
            w.shared = true and (
              public.is_mutual(w.user_id)
              or (
                w.visibility = 'public'
                and not exists (select 1 from public.profiles pr where pr.user_id = w.user_id and pr.is_private = true)
              )
            )
          )
        )
    )
  );
create policy "comments_write" on public.comments
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "comments_delete" on public.comments
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Prenumerationer: endast ägaren kan läsa (skrivs enbart av Stripe-webhook med service_role)
drop policy if exists "subscriptions_read" on public.subscriptions;
create policy "subscriptions_read" on public.subscriptions
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- ---------- Realtime för socialt flöde ----------
do $$
begin
  alter publication supabase_realtime add table public.workouts, public.likes, public.comments;
exception when duplicate_object then
  null;
end $$;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('progress-photos', 'progress-photos', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('workout-photos', 'workout-photos', true) on conflict (id) do nothing;

-- Avatars: publik läsning, ägaren har INSERT + SELECT + UPDATE + DELETE (krävs för upsert)
drop policy if exists "avatars_read" on storage.objects;
drop policy if exists "avatars_write" on storage.objects;
drop policy if exists "avatars_insert" on storage.objects;
drop policy if exists "avatars_update" on storage.objects;
drop policy if exists "avatars_delete" on storage.objects;

create policy "avatars_read" on storage.objects
  for select to authenticated, anon
  using (bucket_id = 'avatars');
create policy "avatars_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Progress-photos: helt privat – bara ägaren har SELECT + INSERT + UPDATE + DELETE
drop policy if exists "photos_own" on storage.objects;
drop policy if exists "progress_photos_select" on storage.objects;
drop policy if exists "progress_photos_insert" on storage.objects;
drop policy if exists "progress_photos_update" on storage.objects;
drop policy if exists "progress_photos_delete" on storage.objects;

create policy "progress_photos_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "progress_photos_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "progress_photos_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "progress_photos_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Workout-photos: publik läsning för flödet, ägaren har INSERT + UPDATE + DELETE (inkl. upsert)
drop policy if exists "workout_photos_select" on storage.objects;
drop policy if exists "workout_photos_insert" on storage.objects;
drop policy if exists "workout_photos_update" on storage.objects;
drop policy if exists "workout_photos_delete" on storage.objects;

create policy "workout_photos_select" on storage.objects
  for select to authenticated, anon
  using (bucket_id = 'workout-photos');
create policy "workout_photos_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'workout-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "workout_photos_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'workout-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'workout-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "workout_photos_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'workout-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Ny användare -> skapa profil automatiskt
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Säkerhet: handle_new_user är SECURITY DEFINER och ska bara köras av triggern, inte via REST RPC.
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;

-- Prestanda: täckande index för främmande nycklar som saknade index.
create index if not exists comments_user_id_idx on public.comments(user_id);
create index if not exists routines_folder_id_idx on public.routines(folder_id);
