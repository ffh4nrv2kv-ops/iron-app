import { supabase, fetchCloudSocial, fetchSubscription, getSignedPhotoUrl } from './supabase';
import { getState, setState } from './store';
import { createEmptyState } from './seed';
import type {
  BodyEntry, Exercise, Folder, Notif, NotifKind, NutritionDay, Photo, Routine, Workout, WExercise,
} from './types';

let flushing = false;
let pulling = false;

/** Skickar offline-kön till Supabase när användaren är inloggad och online. */
export async function flushQueue(): Promise<{ ok: boolean; sent: number; reason?: string }> {
  const s = getState();
  if (!navigator.onLine) return { ok: false, sent: 0, reason: 'offline' };
  if (!supabase || s.auth.mode !== 'supabase') {
    setState((x) => ({ ...x, lastSync: Date.now() }));
    return { ok: true, sent: 0, reason: 'local' };
  }
  if (flushing) return { ok: false, sent: 0, reason: 'busy' };
  flushing = true;
  let sent = 0;
  try {
    const { data } = await supabase.auth.getUser();
    const userId = data.user?.id;
    if (!userId) return { ok: false, sent: 0, reason: 'auth' };

    for (const item of getState().syncQueue) {
      const payload = (item.payload || {}) as Record<string, unknown>;
      const row = { ...payload, user_id: userId };
      let res: { error: unknown };

      if (item.op === 'delete') {
        if (item.table === 'follows' && payload.following_id) {
          res = await supabase.from('follows').delete().eq('user_id', userId).eq('following_id', String(payload.following_id));
        } else if (item.table === 'likes' && payload.post_id) {
          res = await supabase.from('likes').delete().eq('user_id', userId).eq('post_id', String(payload.post_id));
        } else {
          res = await supabase.from(item.table).delete().eq('id', String(payload.id));
        }
      } else {
        if (item.table === 'profiles') {
          res = await supabase.from('profiles').upsert(row, { onConflict: 'user_id' });
        } else {
          res = await supabase.from(item.table).upsert(row);
        }
      }

      if (res.error) break;
      sent++;
      setState((x) => ({ ...x, syncQueue: x.syncQueue.filter((q) => q.id !== item.id) }));
    }

    setState((x) => ({ ...x, lastSync: Date.now() }));
    return { ok: true, sent };
  } finally {
    flushing = false;
  }
}

/** Hämtar användarens fullständiga data + sociala flödet + prenumeration från Supabase. */
export async function pullFromCloud(): Promise<{ ok: boolean; reason?: string }> {
  if (!navigator.onLine) return { ok: false, reason: 'offline' };
  if (!supabase) return { ok: false, reason: 'local' };
  if (pulling) return { ok: false, reason: 'busy' };
  pulling = true;
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return { ok: false, reason: 'auth' };
    const userId = user.id;

    // Skicka eventuella lokala köade ändringar först så vi inte skriver över dem
    if (getState().auth.mode === 'supabase' && getState().syncQueue.length > 0) {
      await flushQueue();
    }

    const [
      profileRes,
      foldersRes,
      routinesRes,
      customExRes,
      workoutsRes,
      bodyRes,
      photosRes,
      nutritionRes,
      supplementsRes,
      notifsRes,
      subInfo,
      socialInfo,
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('folders').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      supabase.from('routines').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      supabase.from('custom_exercises').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      supabase.from('workouts').select('*').eq('user_id', userId).order('started_at', { ascending: true }),
      supabase.from('body_entries').select('*').eq('user_id', userId).order('date', { ascending: true }),
      supabase.from('progress_photos').select('*').eq('user_id', userId).order('date', { ascending: true }),
      supabase.from('nutrition_logs').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      supabase.from('supplement_logs').select('*').eq('user_id', userId),
      supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
      fetchSubscription(userId),
      fetchCloudSocial(userId),
    ]);

    const prev = getState();
    const base = createEmptyState(prev);
    const pr = profileRes.data;

    const folders: Folder[] = (foldersRes.data || []).map((f) => ({ id: f.id, name: f.name }));
    const routines: Routine[] = (routinesRes.data || []).map((r) => ({
      id: r.id,
      name: r.name,
      folderId: r.folder_id ?? null,
      items: Array.isArray(r.items) ? r.items : [],
      note: r.note ?? undefined,
      createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
    }));
    const customExercises: Exercise[] = (customExRes.data || []).map((e) => ({
      id: e.id,
      sv: e.name_sv,
      en: e.name_en || e.name_sv,
      primary: e.primary_muscle,
      secondary: Array.isArray(e.secondary_muscles) ? e.secondary_muscles : [],
      equipment: e.equipment,
      pattern: e.pattern || 'push_h',
      custom: true,
    }));
    const workouts: Workout[] = (workoutsRes.data || []).map((w) => ({
      id: w.id,
      name: w.name,
      startedAt: new Date(w.started_at).getTime(),
      finishedAt: w.finished_at ? new Date(w.finished_at).getTime() : undefined,
      exercises: (Array.isArray(w.exercises) ? w.exercises : []) as WExercise[],
      shared: !!w.shared,
      visibility: w.visibility === 'friends' ? 'friends' : 'public',
      photoUrl: w.photo_url ?? undefined,
      caption: w.caption ?? undefined,
    }));
    const body: BodyEntry[] = (bodyRes.data || []).map((b) => ({
      id: b.id,
      date: b.date,
      weight: b.weight != null ? Number(b.weight) : undefined,
      bodyFat: b.body_fat != null ? Number(b.body_fat) : undefined,
      chest: b.chest != null ? Number(b.chest) : undefined,
      waist: b.waist != null ? Number(b.waist) : undefined,
      arms: b.arms != null ? Number(b.arms) : undefined,
      legs: b.legs != null ? Number(b.legs) : undefined,
    }));

    // Lös signerade URL:er för progressbilder i privat bucket
    const photos: Photo[] = (
      await Promise.all(
        (photosRes.data || []).map(async (p) => {
          const storagePath = p.storage_path as string;
          const signed = storagePath ? await getSignedPhotoUrl(storagePath) : null;
          const existingLocal = prev.photos.find((lp) => lp.id === p.id);
          const dataUrl = signed || existingLocal?.dataUrl || '';
          if (!dataUrl) return null;
          return {
            id: p.id as string,
            date: p.date as string,
            pose: (p.pose || 'front') as Photo['pose'],
            dataUrl,
            storagePath,
          } satisfies Photo;
        }),
      )
    ).filter((x): x is NonNullable<typeof x> => x !== null);

    const nutrition: Record<string, NutritionDay> = {};
    for (const n of nutritionRes.data || []) {
      const k = n.date as string;
      if (!nutrition[k]) nutrition[k] = { date: k, entries: [], supplements: {} };
      nutrition[k].entries.push({
        id: n.id,
        name: n.name,
        kcal: Number(n.kcal) || 0,
        protein: Number(n.protein) || 0,
        time: n.created_at ? new Date(n.created_at).getTime() : Date.now(),
      });
    }
    for (const sup of supplementsRes.data || []) {
      const k = sup.date as string;
      if (!nutrition[k]) nutrition[k] = { date: k, entries: [], supplements: {} };
      nutrition[k].supplements[sup.supplement] = !!sup.taken;
    }

    const notifications: Notif[] = (notifsRes.data || []).map((n) => ({
      id: String(n.id),
      kind: (n.kind || 'system') as NotifKind,
      title: n.title,
      body: n.body || '',
      date: n.created_at ? new Date(n.created_at).getTime() : Date.now(),
      read: !!n.read,
    }));

    const hasExistingData = Boolean(pr?.onboarded || workouts.length > 0 || routines.length > 0);
    const isPro = Boolean(subInfo?.active || pr?.is_pro);

    setState((cur) => ({
      ...base,
      auth: { mode: 'supabase', email: user.email, userId },
      profile: {
        ...base.profile,
        name: pr?.display_name || user.user_metadata?.full_name || '',
        username: pr?.username || undefined,
        email: user.email || '',
        avatar: pr?.avatar_url || user.user_metadata?.avatar_url || '',
        bio: pr?.bio || '',
        city: pr?.city || '',
        height: pr?.height_cm != null ? Number(pr.height_cm) : base.profile.height,
        weight: pr?.weight_kg != null ? Number(pr.weight_kg) : base.profile.weight,
        goal: pr?.goal || base.profile.goal,
        level: pr?.level || base.profile.level,
        daysPerWeek: pr?.days_per_week != null ? Number(pr.days_per_week) : base.profile.daysPerWeek,
        equipment: Array.isArray(pr?.equipment) && pr.equipment.length ? pr.equipment : base.profile.equipment,
        isPrivate: !!pr?.is_private,
        onboarded: hasExistingData,
        termsAcceptedAt: pr?.terms_accepted_at ? new Date(pr.terms_accepted_at).getTime() : undefined,
      },
      settings: {
        ...cur.settings,
        unit: pr?.unit === 'lbs' ? 'lbs' : pr?.unit === 'kg' ? 'kg' : cur.settings.unit,
        lang: pr?.lang === 'en' ? 'en' : pr?.lang === 'sv' ? 'sv' : cur.settings.lang,
      },
      pro: {
        active: isPro,
        plan: subInfo?.plan,
        status: subInfo?.status,
        trialEndsAt: subInfo?.trialEndsAt,
        currentPeriodEnd: subInfo?.currentPeriodEnd,
      },
      folders,
      routines,
      customExercises,
      workouts,
      active: cur.auth.mode === 'supabase' && cur.auth.userId === userId ? cur.active : null,
      favorites: cur.auth.mode === 'supabase' && cur.auth.userId === userId ? cur.favorites : [],
      body,
      photos,
      nutrition,
      friends: socialInfo.friends,
      feed: socialInfo.feed,
      notifications,
      syncQueue: cur.auth.mode === 'supabase' && cur.auth.userId === userId ? cur.syncQueue : [],
      welcomeDismissed: true,
      lastSync: Date.now(),
    }));

    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  } finally {
    pulling = false;
  }
}

export async function refreshSocial(): Promise<boolean> {
  const s = getState();
  if (!supabase || s.auth.mode !== 'supabase' || !s.auth.userId || !navigator.onLine) return false;
  try {
    const socialInfo = await fetchCloudSocial(s.auth.userId);
    setState((cur) => ({ ...cur, friends: socialInfo.friends, feed: socialInfo.feed, lastSync: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export async function refreshSubscription(): Promise<boolean> {
  const s = getState();
  if (!supabase || s.auth.mode !== 'supabase' || !s.auth.userId || !navigator.onLine) return false;
  try {
    const sub = await fetchSubscription(s.auth.userId);
    if (!sub) return false;
    setState((cur) => ({
      ...cur,
      pro: {
        ...cur.pro,
        active: sub.active,
        plan: sub.plan,
        status: sub.status,
        trialEndsAt: sub.trialEndsAt,
        currentPeriodEnd: sub.currentPeriodEnd,
      },
      lastSync: Date.now(),
    }));
    return sub.active;
  } catch {
    return false;
  }
}

export async function syncNow() {
  const res = await flushQueue();
  if (supabase && getState().auth.mode === 'supabase' && navigator.onLine) {
    await pullFromCloud();
  }
  return res;
}

export function startSyncLoop() {
  window.addEventListener('online', () => { syncNow(); });
  setInterval(() => { if (getState().syncQueue.length) flushQueue(); }, 60000);

  if (supabase) {
    // Kontrollera befintlig session vid appstart
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setState((x) => ({
          ...x,
          auth: { mode: 'supabase', email: data.session!.user.email, userId: data.session!.user.id },
        }));
        pullFromCloud();
      }
    });

    supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
        setState((x) => ({
          ...x,
          auth: { mode: 'supabase', email: session.user.email, userId: session.user.id },
          profile: { ...x.profile, email: session.user.email || x.profile.email },
        }));
        if (event === 'SIGNED_IN') {
          pullFromCloud();
        } else {
          flushQueue();
        }
      } else if (event === 'SIGNED_OUT') {
        const keep = getState().settings;
        setState({ ...createEmptyState(getState()), settings: keep });
      }
    });
  }
}
