-- IRON – Supabase schema med Row-Level Security på varje tabell
-- Kör i Supabase SQL Editor. Skapar tabeller, index, RLS-policies och storage-buckets.

create extension if not exists "pgcrypto";

-- ---------- Profiler ----------
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  height_cm numeric,
  weight_kg numeric,
  goal text check (goal in ('strength','muscle','fatloss','fitness')),
  level text check (level in ('beginner','intermediate','advanced')),
  days_per_week int check (days_per_week between 1 and 7),
  equipment text[] default '{}',
  unit text default 'kg' check (unit in ('kg','lbs')),
  lang text default 'sv' check (lang in ('sv','en')),
  is_pro boolean default false,
  is_private boolean not null default false, -- privat konto: bara ömsesidiga vänner ser profil, pass och inlägg
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---------- Sociala relationer ----------
create table if not exists public.follows (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,      -- följaren
  following_id uuid not null references auth.users(id) on delete cascade, -- den som följs
  created_at timestamptz default now(),
  unique (user_id, following_id)
);
create index if not exists follows_following_idx on public.follows(following_id);

-- Ömsesidiga vänner (som TikTok/Instagram): båda följer varandra.
-- following  = jag följer dem, follows_you = de följer mig.
-- Vänner först när following och follows_you båda är sanna.
create or replace view public.mutual_friends as
  select a.user_id, a.following_id as friend_id
  from public.follows a
  join public.follows b on b.user_id = a.following_id and b.following_id = a.user_id;

-- Hjälpfunktion: följer auth.uid() användaren?
create or replace function public.is_following(target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.follows f where f.user_id = auth.uid() and f.following_id = target);
$$;

-- ---------- Träning ----------
create table if not exists public.folders (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);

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

create table if not exists public.workouts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  started_at timestamptz not null,
  finished_at timestamptz,
  exercises jsonb not null default '[]',   -- [{exerciseId, sets:[{weight,reps,rpe,type}], note, restSec, supersetId}]
  shared boolean default true,
  created_at timestamptz default now()
);
create index if not exists workouts_user_started_idx on public.workouts(user_id, started_at desc);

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

-- ---------- Socialt flöde ----------
create table if not exists public.likes (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id text not null references public.workouts(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, post_id)
);

create table if not exists public.comments (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id text not null references public.workouts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  read boolean default false,
  created_at timestamptz default now()
);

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

-- user_id fylls automatiskt från auth.uid() om klienten inte skickar det
create or replace function public.set_user_id() returns trigger language plpgsql as $$
begin
  if new.user_id is null then new.user_id := auth.uid(); end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['folders','routines','workouts','custom_exercises','body_entries','progress_photos','nutrition_logs','supplement_logs','likes','comments','follows','profiles']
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

-- Egen data: full åtkomst endast för ägaren
do $$
declare t text;
begin
  foreach t in array array['folders','routines','custom_exercises','body_entries','progress_photos','nutrition_logs','supplement_logs']
  loop
    execute format('drop policy if exists "own_all" on public.%I', t);
    execute format('create policy "own_all" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- Profiler: alla inloggade kan läsa namn/avatar (för flöde & topplistor), bara ägaren kan ändra
drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles_write" on public.profiles;
create policy "profiles_write" on public.profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Följningar: se relationer som rör dig, skapa/ta bort dina egna
drop policy if exists "follows_read" on public.follows;
create policy "follows_read" on public.follows for select using (auth.uid() = user_id or auth.uid() = following_id);
drop policy if exists "follows_write" on public.follows;
create policy "follows_write" on public.follows for insert with check (auth.uid() = user_id);
drop policy if exists "follows_delete" on public.follows;
create policy "follows_delete" on public.follows for delete using (auth.uid() = user_id);

-- Pass: ägaren har full åtkomst; vänner (som du följer) kan läsa delade pass
drop policy if exists "workouts_own" on public.workouts;
create policy "workouts_own" on public.workouts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "workouts_friends_read" on public.workouts;
create policy "workouts_friends_read" on public.workouts for select using (shared and public.is_following(user_id));

-- Likes & kommentarer: läs på pass du får se, skriv/radera endast egna
drop policy if exists "likes_read" on public.likes;
create policy "likes_read" on public.likes for select using (
  exists (select 1 from public.workouts w where w.id = post_id and (w.user_id = auth.uid() or (w.shared and public.is_following(w.user_id))))
);
drop policy if exists "likes_write" on public.likes;
create policy "likes_write" on public.likes for insert with check (auth.uid() = user_id);
drop policy if exists "likes_delete" on public.likes;
create policy "likes_delete" on public.likes for delete using (auth.uid() = user_id);

drop policy if exists "comments_read" on public.comments;
create policy "comments_read" on public.comments for select using (
  exists (select 1 from public.workouts w where w.id = post_id and (w.user_id = auth.uid() or (w.shared and public.is_following(w.user_id))))
);
drop policy if exists "comments_write" on public.comments;
create policy "comments_write" on public.comments for insert with check (auth.uid() = user_id);
drop policy if exists "comments_delete" on public.comments;
create policy "comments_delete" on public.comments for delete using (auth.uid() = user_id);

-- Notiser & prenumerationer: bara ägaren (prenumerationer skrivs av Stripe-webhook med service role)
drop policy if exists "notifications_own" on public.notifications;
create policy "notifications_own" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "subscriptions_read" on public.subscriptions;
create policy "subscriptions_read" on public.subscriptions for select using (auth.uid() = user_id);

-- ---------- Realtime för socialt flöde ----------
alter publication supabase_realtime add table public.workouts, public.likes, public.comments;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('progress-photos', 'progress-photos', false) on conflict (id) do nothing;

drop policy if exists "avatars_read" on storage.objects;
create policy "avatars_read" on storage.objects for select using (bucket_id = 'avatars');
drop policy if exists "avatars_write" on storage.objects;
create policy "avatars_write" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "photos_own" on storage.objects;
create policy "photos_own" on storage.objects for all to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Ny användare -> skapa profil automatiskt
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, display_name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), new.raw_user_meta_data->>'avatar_url')
  on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Flöde: synlighet och bild per inlägg ----------
-- Delade pass fungerar som inlägg i flödet.
alter table public.workouts add column if not exists visibility text not null default 'public' check (visibility in ('public', 'friends'));
alter table public.workouts add column if not exists photo_url text;
alter table public.workouts add column if not exists caption text;

-- Sant om båda följer varandra.
create or replace function public.is_mutual(target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.follows a where a.user_id = auth.uid() and a.following_id = target)
     and exists (select 1 from public.follows b where b.user_id = target and b.following_id = auth.uid());
$$;

-- Läs delade pass/inlägg:
--  ömsesidiga vänner ser alla delade inlägg,
--  andra ser bara publika inlägg från konton som inte är privata.
drop policy if exists "workouts_friends_read" on public.workouts;
create policy "workouts_friends_read" on public.workouts for select using (
  shared and (
    public.is_mutual(user_id)
    or (
      visibility = 'public'
      and not exists (select 1 from public.profiles pr where pr.user_id = workouts.user_id and pr.is_private)
    )
  )
);
