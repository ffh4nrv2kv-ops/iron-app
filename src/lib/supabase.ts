import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { FeedPost, Friend, WExercise } from './types';
import { startOfWeek, workoutVolume } from './utils';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Supabase client – null when no keys are configured (the app then runs fully local/offline in demo mode). */
export const supabase: SupabaseClient | null = url && key
  ? createClient(url, key, { auth: { persistSession: true, detectSessionInUrl: true } })
  : null;
export const hasSupabase = !!supabase;

export async function sendMagicLink(email: string) {
  if (!supabase) return { error: null, demo: true };
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL },
  });
  return { error: error?.message ?? null, demo: false };
}

export async function signInWithGoogle() {
  if (!supabase) return { error: null, demo: true };
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + import.meta.env.BASE_URL },
  });
  return { error: error?.message ?? null, demo: false };
}

export async function signOut() {
  if (supabase) await supabase.auth.signOut();
}

export async function uploadToStorage(
  bucket: 'avatars' | 'progress-photos' | 'workout-photos',
  path: string,
  dataUrl: string,
): Promise<{ path: string; publicUrl?: string } | null> {
  if (!supabase) return null;
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, blob, { upsert: true, contentType: blob.type || 'image/jpeg' });
    if (error || !data) return null;
    if (bucket === 'avatars' || bucket === 'workout-photos') {
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(data.path);
      return { path: data.path, publicUrl: pub.publicUrl };
    }
    return { path: data.path };
  } catch {
    return null;
  }
}

export async function getSignedPhotoUrl(storagePath: string, expiresIn = 3600): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from('progress-photos').createSignedUrl(storagePath, expiresIn);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function deleteFromStorage(bucket: 'avatars' | 'progress-photos' | 'workout-photos', path: string) {
  if (!supabase || !path) return;
  await supabase.storage.from(bucket).remove([path]).catch(() => {});
}

export async function callDeleteAccount(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase är inte konfigurerat' };
  const { data, error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) return { ok: false, error: error.message };
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    return { ok: false, error: String(data.error) };
  }
  return { ok: true };
}

export async function fetchSubscription(userId: string) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('subscriptions')
    .select('plan, status, trial_ends_at, current_period_end, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  const active = data.status === 'active' || data.status === 'trialing';
  return {
    active,
    plan: (data.plan === 'yearly' ? 'yearly' : data.plan === 'monthly' ? 'monthly' : undefined) as 'monthly' | 'yearly' | undefined,
    status: data.status as string | undefined,
    trialEndsAt: data.trial_ends_at ? new Date(data.trial_ends_at).getTime() : undefined,
    currentPeriodEnd: data.current_period_end ? new Date(data.current_period_end).getTime() : undefined,
  };
}

type DbProfile = {
  user_id: string;
  username?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  city?: string | null;
  is_private?: boolean | null;
};

type DbWorkout = {
  id: string;
  user_id: string;
  name: string;
  started_at: string;
  finished_at?: string | null;
  exercises?: WExercise[] | null;
  shared?: boolean | null;
  visibility?: 'public' | 'friends' | null;
  photo_url?: string | null;
  caption?: string | null;
};

export async function searchCloudProfiles(query: string, currentUserId: string): Promise<Friend[]> {
  if (!supabase) return [];
  const q = query.trim();
  let req = supabase
    .from('profiles')
    .select('user_id, username, display_name, avatar_url, bio, city, is_private')
    .neq('user_id', currentUserId)
    .limit(25);
  if (q) {
    const safe = q.replace(/[%_,]/g, '');
    req = req.or(`display_name.ilike.%${safe}%,username.ilike.%${safe}%`);
  }
  const { data, error } = await req;
  if (error || !data) return [];
  return (data as DbProfile[]).map((p) => ({
    id: p.user_id,
    name: p.display_name || p.username || 'IRON-användare',
    username: p.username || undefined,
    avatar: p.avatar_url || '',
    city: p.city || '',
    bio: p.bio || '',
    isPrivate: !!p.is_private,
    following: false,
    followsYou: false,
    streak: 0,
    volumeWeek: 0,
    workoutsWeek: 0,
  }));
}

export async function fetchCloudSocial(userId: string): Promise<{ friends: Friend[]; feed: FeedPost[] }> {
  if (!supabase) return { friends: [], feed: [] };

  const [followsRes, workoutsRes] = await Promise.all([
    supabase.from('follows').select('user_id, following_id').or(`user_id.eq.${userId},following_id.eq.${userId}`),
    supabase
      .from('workouts')
      .select('id, user_id, name, started_at, finished_at, exercises, shared, visibility, photo_url, caption')
      .eq('shared', true)
      .order('started_at', { ascending: false })
      .limit(80),
  ]);

  const follows = followsRes.data || [];
  const workouts = (workoutsRes.data || []) as DbWorkout[];

  const followingSet = new Set<string>();
  const followerSet = new Set<string>();
  for (const f of follows) {
    if (f.user_id === userId) followingSet.add(f.following_id);
    if (f.following_id === userId) followerSet.add(f.user_id);
  }

  const relatedIds = new Set<string>([
    ...followingSet,
    ...followerSet,
    ...workouts.map((w) => w.user_id).filter((id) => id !== userId),
  ]);

  const postIds = workouts.map((w) => w.id);

  const [profilesRes, suggestedRes, likesRes, commentsRes] = await Promise.all([
    relatedIds.size
      ? supabase
          .from('profiles')
          .select('user_id, username, display_name, avatar_url, bio, city, is_private')
          .in('user_id', Array.from(relatedIds))
      : Promise.resolve({ data: [] as DbProfile[] }),
    supabase
      .from('profiles')
      .select('user_id, username, display_name, avatar_url, bio, city, is_private')
      .neq('user_id', userId)
      .limit(20),
    postIds.length
      ? supabase.from('likes').select('post_id, user_id').in('post_id', postIds)
      : Promise.resolve({ data: [] as { post_id: string; user_id: string }[] }),
    postIds.length
      ? supabase
          .from('comments')
          .select('id, post_id, user_id, body, created_at')
          .in('post_id', postIds)
          .order('created_at', { ascending: true })
      : Promise.resolve({ data: [] as { id: string; post_id: string; user_id: string; body: string; created_at: string }[] }),
  ]);

  const profileMap = new Map<string, DbProfile>();
  for (const p of [...((profilesRes.data || []) as DbProfile[]), ...((suggestedRes.data || []) as DbProfile[])]) {
    if (p.user_id !== userId) profileMap.set(p.user_id, p);
  }

  const weekStart = startOfWeek(Date.now());
  const weekStats = new Map<string, { vol: number; count: number }>();
  for (const w of workouts) {
    const startedAt = new Date(w.started_at).getTime();
    if (startedAt >= weekStart) {
      const cur = weekStats.get(w.user_id) || { vol: 0, count: 0 };
      const exs = Array.isArray(w.exercises) ? w.exercises : [];
      cur.vol += Math.round(workoutVolume({ id: w.id, name: w.name, startedAt, exercises: exs }));
      cur.count += 1;
      weekStats.set(w.user_id, cur);
    }
  }

  const friends: Friend[] = Array.from(profileMap.values()).map((p) => {
    const st = weekStats.get(p.user_id) || { vol: 0, count: 0 };
    return {
      id: p.user_id,
      name: p.display_name || p.username || 'IRON-användare',
      username: p.username || undefined,
      avatar: p.avatar_url || '',
      city: p.city || '',
      bio: p.bio || '',
      isPrivate: !!p.is_private,
      following: followingSet.has(p.user_id),
      followsYou: followerSet.has(p.user_id),
      streak: st.count,
      volumeWeek: st.vol,
      workoutsWeek: st.count,
    };
  });

  const likesByPost = new Map<string, string[]>();
  for (const l of (likesRes.data || []) as { post_id: string; user_id: string }[]) {
    const arr = likesByPost.get(l.post_id) || [];
    arr.push(l.user_id === userId ? 'me' : l.user_id);
    likesByPost.set(l.post_id, arr);
  }

  const commentsByPost = new Map<string, { id: string; userId: string; text: string; date: number }[]>();
  for (const c of (commentsRes.data || []) as { id: string; post_id: string; user_id: string; body: string; created_at: string }[]) {
    const arr = commentsByPost.get(c.post_id) || [];
    arr.push({
      id: c.id,
      userId: c.user_id === userId ? 'me' : c.user_id,
      text: c.body,
      date: new Date(c.created_at).getTime(),
    });
    commentsByPost.set(c.post_id, arr);
  }

  const feed: FeedPost[] = workouts.map((w) => {
    const startedAt = new Date(w.started_at).getTime();
    const finishedAt = w.finished_at ? new Date(w.finished_at).getTime() : startedAt;
    const exs = Array.isArray(w.exercises) ? w.exercises : [];
    return {
      id: w.id,
      userId: w.user_id === userId ? 'me' : w.user_id,
      title: w.name,
      date: finishedAt,
      durationMin: Math.max(0, Math.round((finishedAt - startedAt) / 60000)),
      volume: Math.round(workoutVolume({ id: w.id, name: w.name, startedAt, finishedAt, exercises: exs })),
      prs: 0,
      exercises: exs.map((e) => e.exerciseId),
      workoutExercises: exs,
      likes: likesByPost.get(w.id) || [],
      comments: commentsByPost.get(w.id) || [],
      image: w.photo_url || undefined,
      caption: w.caption || undefined,
      visibility: w.visibility === 'friends' ? 'friends' : 'public',
      workoutId: w.id,
    };
  });

  return { friends, feed };
}
