import { getState, setState, enqueue } from './store';
import type {
  AppState, Exercise, FoodEntry, Friend, Notif, NotifKind, Routine, RoutineItem,
  WExercise, WSet, Workout, BodyEntry, Photo, Settings, Profile,
} from './types';
import { uid, prsInWorkout, finished, getExercise, lastPerformance, workoutVolume, dateKey, startOfWeek, DAY, e1rm } from './utils';
import { createDemoState, createEmptyState } from './seed';
import { callDeleteAccount, deleteFromStorage, signOut, supabase, uploadToStorage } from './supabase';
import { flushQueue } from './sync';
import type { ProgramDay } from '../data/programs';

const mut = (fn: (s: AppState) => AppState) => setState(fn);
const wRow = (w: Workout) => ({
  id: w.id,
  name: w.name,
  started_at: new Date(w.startedAt).toISOString(),
  finished_at: w.finishedAt ? new Date(w.finishedAt).toISOString() : null,
  exercises: w.exercises,
  shared: !!w.shared,
  visibility: w.visibility || 'public',
  photo_url: w.photoUrl ?? null,
  caption: w.caption ?? null,
});

/* ---------------- Live workout ---------------- */
function prefillSets(exId: string, count: number, reps: number): WSet[] {
  const last = lastPerformance(getState().workouts, exId);
  const work = last?.sets.filter((s) => s.type !== 'warmup') || [];
  return Array.from({ length: Math.max(1, count) }, (_, i) => {
    const ref = work[i] || work[work.length - 1];
    return { id: uid(), weight: ref ? ref.weight : 0, reps: ref ? ref.reps : reps, type: 'working' as const, done: false };
  });
}

export function startWorkout(routine?: Routine | null, name?: string) {
  const s = getState();
  const exercises: WExercise[] = (routine?.items || []).map((it) => ({
    id: uid(), exerciseId: it.exerciseId, sets: prefillSets(it.exerciseId, it.sets, it.reps), restSec: s.exerciseRest[it.exerciseId] || it.restSec || s.settings.defaultRest,
  }));
  const h = new Date().getHours();
  const fallback = s.settings.lang === 'sv' ? (h < 11 ? 'Morgonpass' : h < 17 ? 'Lunchpass' : 'Kvällspass') : h < 11 ? 'Morning workout' : h < 17 ? 'Midday workout' : 'Evening workout';
  const w: Workout = {
    id: uid(),
    name: routine?.name || name || fallback,
    startedAt: Date.now(),
    exercises,
    routineId: routine?.id,
    shared: true,
    visibility: s.profile.isPrivate ? 'friends' : 'public',
  };
  mut((x) => ({ ...x, active: w }));
}

export function updateActive(fn: (w: Workout) => Workout) {
  mut((s) => (s.active ? { ...s, active: fn(s.active) } : s));
}
const mapEx = (exId: string, fn: (e: WExercise) => WExercise) => updateActive((w) => ({ ...w, exercises: w.exercises.map((e) => (e.id === exId ? fn(e) : e)) }));

export function addExercises(ids: string[]) {
  const s = getState();
  updateActive((w) => ({ ...w, exercises: [...w.exercises, ...ids.map((id) => ({ id: uid(), exerciseId: id, sets: prefillSets(id, 3, 10), restSec: s.exerciseRest[id] || s.settings.defaultRest }))] }));
}
export const removeExercise = (id: string) => updateActive((w) => ({ ...w, exercises: w.exercises.filter((e) => e.id !== id) }));
export function moveExercise(id: string, dir: -1 | 1) {
  updateActive((w) => {
    const i = w.exercises.findIndex((e) => e.id === id); const j = i + dir;
    if (i < 0 || j < 0 || j >= w.exercises.length) return w;
    const arr = [...w.exercises]; [arr[i], arr[j]] = [arr[j], arr[i]];
    return { ...w, exercises: arr };
  });
}
export function toggleSuperset(id: string) {
  updateActive((w) => {
    const i = w.exercises.findIndex((e) => e.id === id);
    const cur = w.exercises[i], next = w.exercises[i + 1];
    if (!cur) return w;
    const arr = [...w.exercises];
    if (cur.supersetId) {
      const sid = cur.supersetId;
      return { ...w, exercises: arr.map((e) => (e.supersetId === sid ? { ...e, supersetId: undefined } : e)) };
    }
    if (!next) return w;
    const sid = next.supersetId || uid();
    arr[i] = { ...cur, supersetId: sid }; arr[i + 1] = { ...next, supersetId: sid };
    return { ...w, exercises: arr };
  });
}
export const setExerciseNote = (id: string, note: string) => mapEx(id, (e) => ({ ...e, note }));
export function setExerciseRest(id: string, restSec: number) {
  const ex = getState().active?.exercises.find((e) => e.id === id);
  mapEx(id, (e) => ({ ...e, restSec }));
  if (ex) mut((s) => ({ ...s, exerciseRest: { ...s.exerciseRest, [ex.exerciseId]: restSec } }));
}
export function addSet(exId: string) {
  mapEx(exId, (e) => {
    const last = e.sets[e.sets.length - 1];
    return { ...e, sets: [...e.sets, { id: uid(), weight: last?.weight || 0, reps: last?.reps || 10, rpe: undefined, type: 'working', done: false }] };
  });
}
export const updateSet = (exId: string, setId: string, patch: Partial<WSet>) => mapEx(exId, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) }));
export const removeSet = (exId: string, setId: string) => mapEx(exId, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) }));

export function completeSet(exId: string, setId: string): boolean {
  const w = getState().active;
  const ex = w?.exercises.find((e) => e.id === exId);
  const set = ex?.sets.find((s) => s.id === setId);
  if (!w || !ex || !set) return false;
  const done = !set.done;
  updateSet(exId, setId, { done });
  if (done) {
    let rest = ex.restSec;
    if (ex.supersetId) {
      const group = w.exercises.filter((e) => e.supersetId === ex.supersetId);
      if (group[group.length - 1].id !== ex.id) rest = 0;
    }
    if (set.type === 'warmup') rest = Math.min(rest, 60);
    if (rest > 0) startRest(rest);
    const prior = finished(getState().workouts);
    const hist = prior.flatMap((p) => p.exercises.filter((e) => e.exerciseId === ex.exerciseId).flatMap((e) => e.sets.filter((s) => s.done && s.type !== 'warmup')));
    if (hist.length && set.type !== 'warmup' && set.weight > 0) {
      const best = Math.max(...hist.map((s) => e1rm(s.weight, s.reps)));
      return e1rm(set.weight, set.reps) > best + 0.01;
    }
  }
  return false;
}

export const startRest = (sec: number) => updateActive((w) => ({ ...w, restEndsAt: Date.now() + sec * 1000, restTotal: sec }));
export const adjustRest = (delta: number) => updateActive((w) => (w.restEndsAt ? { ...w, restEndsAt: Math.max(Date.now() + 1000, w.restEndsAt + delta * 1000), restTotal: Math.max(5, (w.restTotal || 0) + delta) } : w));
export const skipRest = () => updateActive((w) => ({ ...w, restEndsAt: undefined, restTotal: undefined }));
export const renameActive = (name: string) => updateActive((w) => ({ ...w, name }));
export const setActiveShared = (shared: boolean) => updateActive((w) => ({ ...w, shared }));

export function discardWorkout() { mut((s) => ({ ...s, active: null })); }

export function finishWorkout(): string | null {
  const s = getState();
  const w = s.active;
  if (!w) return null;
  const visibility: 'public' | 'friends' = w.visibility || (s.profile.isPrivate ? 'friends' : 'public');
  const cleaned: Workout = {
    ...w, finishedAt: Date.now(), restEndsAt: undefined, restTotal: undefined, visibility,
    exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) })).filter((e) => e.sets.length),
  };
  const prs = prsInWorkout(finished(s.workouts), cleaned);
  const vol = workoutVolume(cleaned);
  const notifs: Notif[] = [];
  if (prs.length && s.settings.notif.pr) {
    const ex = getExercise(prs[0].exerciseId, s.customExercises);
    notifs.push(mkNotif('pr', s.settings.lang === 'sv' ? `${prs.length} nya PR! 🎉` : `${prs.length} new PRs! 🎉`, s.settings.lang === 'sv' ? `Bland annat i ${ex?.sv}. Snyggt jobbat!` : `Including ${ex?.en}. Great job!`));
  }
  const post = cleaned.shared
    ? [{
        id: cleaned.id,
        userId: 'me',
        title: cleaned.name,
        date: cleaned.finishedAt!,
        durationMin: Math.round((cleaned.finishedAt! - cleaned.startedAt) / 60000),
        volume: Math.round(vol),
        prs: prs.length,
        exercises: cleaned.exercises.map((e) => e.exerciseId),
        workoutExercises: cleaned.exercises,
        likes: [],
        comments: [],
        visibility,
        workoutId: cleaned.id,
      }]
    : [];
  mut((x) => ({ ...x, active: null, workouts: [...x.workouts, cleaned], feed: [...post, ...x.feed], notifications: [...notifs, ...x.notifications] }));
  enqueue('workouts', 'upsert', wRow(cleaned));
  flushQueue();
  notifs.forEach(osNotify);
  return cleaned.id;
}

export function deleteWorkout(id: string) {
  mut((s) => ({ ...s, workouts: s.workouts.filter((w) => w.id !== id), feed: s.feed.filter((p) => p.id !== id && p.id !== 'p-' + id) }));
  enqueue('workouts', 'delete', { id });
  flushQueue();
}

/* ---------------- Routines & folders ---------------- */
export function saveRoutine(r: Routine) {
  mut((s) => ({ ...s, routines: s.routines.some((x) => x.id === r.id) ? s.routines.map((x) => (x.id === r.id ? r : x)) : [...s.routines, r] }));
  enqueue('routines', 'upsert', { id: r.id, name: r.name, folder_id: r.folderId, items: r.items, note: r.note ?? null });
  flushQueue();
}
export function deleteRoutine(id: string) {
  mut((s) => ({ ...s, routines: s.routines.filter((r) => r.id !== id) }));
  enqueue('routines', 'delete', { id });
  flushQueue();
}
export function duplicateRoutine(id: string) {
  const r = getState().routines.find((x) => x.id === id);
  if (r) saveRoutine({ ...r, id: uid(), name: r.name + (getState().settings.lang === 'sv' ? ' (kopia)' : ' (copy)'), createdAt: Date.now() });
}
export function addFolder(name: string) {
  const f = { id: uid(), name };
  mut((s) => ({ ...s, folders: [...s.folders, f] }));
  enqueue('folders', 'upsert', f);
  flushQueue();
  return f.id;
}
export function renameFolder(id: string, name: string) {
  mut((s) => ({ ...s, folders: s.folders.map((f) => (f.id === id ? { ...f, name } : f)) }));
  enqueue('folders', 'upsert', { id, name });
  flushQueue();
}
export function deleteFolder(id: string) {
  mut((s) => ({ ...s, folders: s.folders.filter((f) => f.id !== id), routines: s.routines.map((r) => (r.folderId === id ? { ...r, folderId: null } : r)) }));
  enqueue('folders', 'delete', { id });
  flushQueue();
}
export function saveProgram(name: string, days: ProgramDay[], lang: 'sv' | 'en') {
  const fid = addFolder(name);
  days.forEach((d, i) => saveRoutine({ id: uid(), name: lang === 'sv' ? d.sv : d.en, folderId: fid, items: d.items.map((x: RoutineItem) => ({ ...x })), createdAt: Date.now() + i }));
  return fid;
}

/* ---------------- Exercises ---------------- */
export function toggleFavorite(id: string) { mut((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] })); }
export function addCustomExercise(e: Omit<Exercise, 'id' | 'custom'>) {
  const ex: Exercise = { ...e, id: 'custom-' + uid(), custom: true };
  mut((s) => ({ ...s, customExercises: [...s.customExercises, ex] }));
  enqueue('custom_exercises', 'upsert', { id: ex.id, name_sv: ex.sv, name_en: ex.en, primary_muscle: ex.primary, secondary_muscles: ex.secondary, equipment: ex.equipment, pattern: ex.pattern });
  flushQueue();
  return ex.id;
}
export function deleteCustomExercise(id: string) {
  mut((s) => ({ ...s, customExercises: s.customExercises.filter((e) => e.id !== id), favorites: s.favorites.filter((f) => f !== id) }));
  enqueue('custom_exercises', 'delete', { id });
  flushQueue();
}

/* ---------------- Body ---------------- */
export function addBodyEntry(e: Omit<BodyEntry, 'id'>) {
  const entry = { ...e, id: uid() };
  mut((s) => ({ ...s, body: [...s.body, entry].sort((a, b) => a.date.localeCompare(b.date)), profile: e.weight ? { ...s.profile, weight: e.weight } : s.profile }));
  enqueue('body_entries', 'upsert', { id: entry.id, date: entry.date, weight: entry.weight ?? null, body_fat: entry.bodyFat ?? null, chest: entry.chest ?? null, waist: entry.waist ?? null, arms: entry.arms ?? null, legs: entry.legs ?? null });
  flushQueue();
}
export function deleteBodyEntry(id: string) {
  mut((s) => ({ ...s, body: s.body.filter((b) => b.id !== id) }));
  enqueue('body_entries', 'delete', { id });
  flushQueue();
}
export async function addPhoto(p: Omit<Photo, 'id'>) {
  const st = getState();
  const id = uid();
  let storagePath = `${id}.jpg`;
  if (supabase && st.auth.mode === 'supabase' && st.auth.userId && navigator.onLine) {
    const uploaded = await uploadToStorage('progress-photos', `${st.auth.userId}/${id}.jpg`, p.dataUrl);
    if (uploaded?.path) storagePath = uploaded.path;
  }
  const ph: Photo = { ...p, id, storagePath };
  mut((s) => ({ ...s, photos: [...s.photos, ph] }));
  enqueue('progress_photos', 'upsert', { id: ph.id, date: ph.date, pose: ph.pose, storage_path: storagePath });
  flushQueue();
}
export function deletePhoto(id: string) {
  const existing = getState().photos.find((p) => p.id === id);
  mut((s) => ({ ...s, photos: s.photos.filter((p) => p.id !== id) }));
  if (existing?.storagePath) deleteFromStorage('progress-photos', existing.storagePath);
  enqueue('progress_photos', 'delete', { id });
  flushQueue();
}

/* ---------------- Nutrition ---------------- */
const day = (s: AppState, key: string) => s.nutrition[key] || { date: key, entries: [], supplements: {} };
export function addFood(f: Omit<FoodEntry, 'id' | 'time'>, key = dateKey()) {
  const entry = { ...f, id: uid(), time: Date.now() };
  mut((s) => ({ ...s, nutrition: { ...s.nutrition, [key]: { ...day(s, key), entries: [...day(s, key).entries, entry] } } }));
  enqueue('nutrition_logs', 'upsert', { id: entry.id, date: key, name: entry.name, kcal: entry.kcal, protein: entry.protein });
  flushQueue();
}
export function removeFood(id: string, key = dateKey()) {
  mut((s) => ({ ...s, nutrition: { ...s.nutrition, [key]: { ...day(s, key), entries: day(s, key).entries.filter((e) => e.id !== id) } } }));
  enqueue('nutrition_logs', 'delete', { id });
  flushQueue();
}
export function toggleSupplement(sid: string, key = dateKey()) {
  mut((s) => { const d = day(s, key); return { ...s, nutrition: { ...s.nutrition, [key]: { ...d, supplements: { ...d.supplements, [sid]: !d.supplements[sid] } } } }; });
  const d = getState().nutrition[key];
  enqueue('supplement_logs', 'upsert', { id: `${key}-${sid}`, date: key, supplement: sid, taken: !!d?.supplements[sid] });
  flushQueue();
}

/* ---------------- Social ---------------- */
export function toggleLike(postId: string) {
  const already = getState().feed.find((p) => p.id === postId)?.likes.includes('me');
  mut((s) => ({
    ...s,
    feed: s.feed.map((p) => (p.id === postId ? { ...p, likes: already ? p.likes.filter((l) => l !== 'me') : [...p.likes, 'me'] } : p)),
  }));
  const uidMe = getState().auth.userId || 'me';
  if (already) {
    enqueue('likes', 'delete', { id: `${postId}-${uidMe}`, post_id: postId });
  } else {
    enqueue('likes', 'upsert', { id: `${postId}-${uidMe}`, post_id: postId });
  }
  flushQueue();
}
export function addComment(postId: string, text: string) {
  const c = { id: uid(), userId: 'me', text, date: Date.now() };
  mut((s) => ({ ...s, feed: s.feed.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, c] } : p)) }));
  enqueue('comments', 'upsert', { id: c.id, post_id: postId, body: text });
  flushQueue();
}
export function deleteComment(postId: string, id: string) {
  mut((s) => ({ ...s, feed: s.feed.map((p) => (p.id === postId ? { ...p, comments: p.comments.filter((c) => c.id !== id) } : p)) }));
  enqueue('comments', 'delete', { id });
  flushQueue();
}
export function upsertFriend(friend: Friend) {
  mut((s) => {
    const exists = s.friends.find((f) => f.id === friend.id);
    if (exists) return s;
    return { ...s, friends: [...s.friends, friend] };
  });
}
export function toggleFollow(id: string) {
  const existing = getState().friends.find((f) => f.id === id);
  const wasFollowing = !!existing?.following;
  mut((s) => ({ ...s, friends: s.friends.map((f) => (f.id === id ? { ...f, following: !wasFollowing } : f)) }));
  const uidMe = getState().auth.userId || 'me';
  if (wasFollowing) {
    enqueue('follows', 'delete', { id: `${uidMe}-${id}`, following_id: id });
  } else {
    enqueue('follows', 'upsert', { id: `${uidMe}-${id}`, following_id: id });
  }
  flushQueue();
}
export function toggleChallenge(id: string) { mut((s) => ({ ...s, challengesJoined: s.challengesJoined.includes(id) ? s.challengesJoined.filter((c) => c !== id) : [...s.challengesJoined, id] })); }

/* ---------------- Notifications ---------------- */
export function mkNotif(kind: NotifKind, title: string, body: string): Notif { return { id: uid(), kind, title, body, date: Date.now(), read: false }; }
export function pushNotif(kind: NotifKind, title: string, body: string, os = true) {
  const n = mkNotif(kind, title, body);
  mut((s) => ({ ...s, notifications: [n, ...s.notifications].slice(0, 100) }));
  if (os) osNotify(n);
}
export function osNotify(n: Notif) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      if (navigator.serviceWorker?.controller) navigator.serviceWorker.controller.postMessage({ type: 'notify', title: n.title, body: n.body });
      else new Notification(n.title, { body: n.body, icon: import.meta.env.BASE_URL + 'icons/icon-192.png' });
    }
  } catch { /* ignore */ }
}
export const markAllRead = () => mut((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
export const markRead = (id: string) => mut((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
export const deleteNotif = (id: string) => mut((s) => ({ ...s, notifications: s.notifications.filter((n) => n.id !== id) }));
export const clearNotifs = () => mut((s) => ({ ...s, notifications: [] }));

/** Smarta påminnelser som genereras när appen öppnas (max en gång per typ och dag). */
export function runReminders() {
  const s = getState();
  const today = dateKey();
  const sv = s.settings.lang === 'sv';
  const flagKey = 'iron:rem:' + today;
  const done: string[] = JSON.parse(localStorage.getItem(flagKey) || '[]');
  const fire = (k: string, kind: NotifKind, t: string, b: string) => { if (done.includes(k)) return; done.push(k); pushNotif(kind, t, b); };
  const [hh, mm] = s.settings.reminderTime.split(':').map(Number);
  const now = new Date();
  const after = now.getHours() * 60 + now.getMinutes() >= hh * 60 + mm;
  const fin = finished(s.workouts);
  const last = fin[fin.length - 1];
  const daysSince = last ? Math.floor((Date.now() - last.startedAt) / DAY) : 99;
  if (s.settings.notif.supplement && after && !s.nutrition[today]?.supplements.creatine) fire('creatine', 'supplement', sv ? 'Dags för kreatin 💊' : 'Time for creatine 💊', sv ? 'Ta dina 5 g – bocka av i Kost.' : 'Take your 5 g – check it off in Nutrition.');
  if (s.settings.notif.streak && daysSince === 2) fire('streak', 'streak', sv ? 'Rädda din streak 🔥' : 'Save your streak 🔥', sv ? 'Två dagar sedan senaste passet – ett kort pass idag håller streaken vid liv.' : "Two days since your last workout – a short session today keeps it alive.");
  const weekCount = fin.filter((w) => w.startedAt >= startOfWeek(Date.now())).length;
  if (s.settings.notif.workout && after && daysSince >= 1 && weekCount < s.profile.daysPerWeek) fire('workout', 'workout', sv ? 'Dags att träna 💪' : 'Time to train 💪', sv ? `${weekCount}/${s.profile.daysPerWeek} pass klara den här veckan.` : `${weekCount}/${s.profile.daysPerWeek} workouts done this week.`);
  const last3 = fin.slice(-3).map((w) => dateKey(w.startedAt));
  const consecutive = last3.length === 3 && new Set(last3).size === 3 && (new Date(last3[2]).getTime() - new Date(last3[0]).getTime()) / DAY === 2;
  if (s.settings.notif.rest && consecutive && daysSince === 0) fire('rest', 'rest', sv ? 'Vilodag imorgon? 😴' : 'Rest day tomorrow? 😴', sv ? 'Tre dagar i rad – återhämtning bygger muskler.' : 'Three days in a row – recovery builds muscle.');
  localStorage.setItem(flagKey, JSON.stringify(done));
}

/* ---------------- Settings, profile, account ---------------- */
export const updateSettings = (p: Partial<Settings>) => {
  mut((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  if (p.unit || p.lang) {
    enqueue('profiles', 'upsert', { ...(p.unit ? { unit: p.unit } : {}), ...(p.lang ? { lang: p.lang } : {}) });
    flushQueue();
  }
};
export function updateProfile(p: Partial<Profile>) {
  mut((s) => ({ ...s, profile: { ...s.profile, ...p } }));
  const pr = getState().profile;
  enqueue('profiles', 'upsert', {
    display_name: pr.name,
    username: pr.username || null,
    avatar_url: pr.avatar || null,
    bio: pr.bio ?? '',
    city: pr.city ?? '',
    height_cm: pr.height,
    weight_kg: pr.weight,
    goal: pr.goal,
    level: pr.level,
    days_per_week: pr.daysPerWeek,
    equipment: pr.equipment,
    onboarded: pr.onboarded,
    is_private: !!pr.isPrivate,
    terms_accepted_at: pr.termsAcceptedAt ? new Date(pr.termsAcceptedAt).toISOString() : null,
  });
  flushQueue();
}
export function activatePro(plan: 'monthly' | 'yearly') {
  mut((s) => ({ ...s, pro: { active: true, plan, since: Date.now(), trialEndsAt: Date.now() + 7 * DAY } }));
  pushNotif('system', s().settings.lang === 'sv' ? 'Välkommen till IRON Pro ⚡' : 'Welcome to IRON Pro ⚡', s().settings.lang === 'sv' ? 'Din 7 dagars gratis provperiod har startat.' : 'Your 7-day free trial has started.', false);
}
const s = getState;
export const cancelPro = () => mut((x) => ({ ...x, pro: { active: false } }));

export function deleteAccount(reseed: boolean) {
  const keep = getState().settings;
  Object.keys(localStorage).filter((k) => k.startsWith('iron:')).forEach((k) => localStorage.removeItem(k));
  const demo = createDemoState();
  setState(reseed ? { ...demo, auth: { mode: 'demo' }, settings: keep } : { ...createEmptyState(demo), settings: keep });
}

export async function deleteAccountCloud(): Promise<{ ok: boolean; error?: string }> {
  const st = getState();
  if (supabase && st.auth.mode === 'supabase') {
    const res = await callDeleteAccount();
    if (!res.ok) return res;
    await signOut();
  }
  const keep = st.settings;
  Object.keys(localStorage).filter((k) => k.startsWith('iron:')).forEach((k) => localStorage.removeItem(k));
  setState({ ...createEmptyState(st), settings: keep });
  return { ok: true };
}

export function enterDemoMode() {
  const keep = getState().settings;
  setState({ ...createDemoState(), auth: { mode: 'demo' }, settings: keep, welcomeDismissed: true });
}

export function signInLocal(email: string, mode: 'demo' | 'supabase' = 'demo') {
  mut((x) => ({ ...x, auth: { mode, email }, profile: { ...x.profile, email } }));
}
export function signOutLocal() { mut((x) => ({ ...x, auth: { mode: 'guest' } })); }

export function exportCSV(): string {
  const st = getState();
  const rows = [['datum', 'pass', 'övning', 'set', 'typ', 'vikt_kg', 'reps', 'rpe']];
  finished(st.workouts).forEach((w) => w.exercises.forEach((e) => e.sets.forEach((x, i) => {
    const ex = getExercise(e.exerciseId, st.customExercises);
    rows.push([new Date(w.startedAt).toISOString().slice(0, 16).replace('T', ' '), w.name, ex?.sv || e.exerciseId, String(i + 1), x.type, String(x.weight), String(x.reps), x.rpe ? String(x.rpe) : '']);
  })));
  return '\uFEFF' + rows.map((r) => r.map((c) => (/[",;\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(',')).join('\n');
}

/* ---------------- Flöde ---------------- */
export async function addFeedPost(p: {
  title: string; durationMin: number; volume: number; prs: number; exercises: string[];
  image?: string; caption?: string; visibility: 'public' | 'friends'; workoutId?: string;
}) {
  const st = getState();
  const postId = p.workoutId || uid();
  let photoUrl = p.image;

  if (supabase && st.auth.mode === 'supabase' && st.auth.userId && p.image?.startsWith('data:') && navigator.onLine) {
    const uploaded = await uploadToStorage('workout-photos', `${st.auth.userId}/${postId}.jpg`, p.image);
    if (uploaded?.publicUrl) photoUrl = uploaded.publicUrl;
  }

  const linkedWorkout = p.workoutId ? st.workouts.find((w) => w.id === p.workoutId) : undefined;
  const post = {
    id: postId,
    userId: 'me',
    date: Date.now(),
    likes: [] as string[],
    comments: [],
    ...p,
    image: photoUrl,
    workoutExercises: linkedWorkout?.exercises,
  };

  mut((cur) => ({
    ...cur,
    feed: [post, ...cur.feed.filter((x) => x.id !== postId)],
    workouts: linkedWorkout
      ? cur.workouts.map((w) => (w.id === linkedWorkout.id ? { ...w, shared: true, visibility: p.visibility, photoUrl, caption: p.caption } : w))
      : cur.workouts,
  }));

  const startedAt = linkedWorkout ? linkedWorkout.startedAt : Date.now() - p.durationMin * 60000;
  const finishedAt = linkedWorkout?.finishedAt ?? Date.now();
  enqueue('workouts', 'upsert', {
    id: postId,
    name: p.title,
    started_at: new Date(startedAt).toISOString(),
    finished_at: new Date(finishedAt).toISOString(),
    exercises: linkedWorkout?.exercises ?? [],
    shared: true,
    visibility: p.visibility,
    photo_url: photoUrl ?? null,
    caption: p.caption ?? null,
  });
  flushQueue();
}

export function setAccountPrivate(isPrivate: boolean) {
  mut((s) => ({ ...s, profile: { ...s.profile, isPrivate } }));
  enqueue('profiles', 'upsert', { is_private: isPrivate });
  flushQueue();
}
