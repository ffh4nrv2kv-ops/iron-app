import type { Exercise, Unit, WSet, Workout, Muscle } from './types';
import { EXERCISE_MAP } from '../data/exercises';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const DAY = 86400000;

export const LB = 2.20462;
export const toUnit = (kg: number, unit: Unit) => (unit === 'kg' ? kg : kg * LB);
export const fromUnit = (v: number, unit: Unit) => (unit === 'kg' ? v : v / LB);
export const roundTo = (v: number, step: number) => Math.round(v / step) * step;
export function fmtNum(v: number, decimals = 1) {
  const r = Math.round(v * 10 ** decimals) / 10 ** decimals;
  return r.toLocaleString('sv-SE', { maximumFractionDigits: decimals });
}
export const dispW = (kg: number, unit: Unit) => {
  const v = toUnit(kg, unit);
  return unit === 'kg' ? Math.round(v * 4) / 4 : Math.round(v);
};
export const fmtW = (kg: number, unit: Unit, withUnit = true) => `${fmtNum(dispW(kg, unit), 2)}${withUnit ? ' ' + unit : ''}`;
export function fmtBig(v: number) {
  if (v >= 1_000_000) return fmtNum(v / 1_000_000, 2) + ' M';
  return Math.round(v).toLocaleString('sv-SE');
}
export const fmtVol = (kg: number, unit: Unit) => `${fmtBig(toUnit(kg, unit))} ${unit}`;

export const e1rm = (w: number, r: number) => (r <= 0 || w <= 0 ? 0 : r === 1 ? w : w * (1 + r / 30));
export const brzycki = (w: number, r: number) => (r >= 37 ? 0 : (w * 36) / (37 - r));

export const dateKey = (d: number | Date = Date.now()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const startOfDay = (d: number) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
export const startOfWeek = (d: number) => {
  const x = new Date(startOfDay(d));
  const day = (x.getDay() + 6) % 7;
  return x.getTime() - day * DAY;
};
export const startOfMonth = (d: number) => { const x = new Date(d); return new Date(x.getFullYear(), x.getMonth(), 1).getTime(); };

export function fmtDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}
export const fmtMin = (ms: number) => {
  const sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 60) return `${sec} s`;
  const m = Math.round(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
};
/** Versal endast på första bokstaven – svenska veckodagar och månader skrivs annars med gemener. */
export const capFirst = (s: string) => (s ? s.charAt(0).toLocaleUpperCase('sv-SE') + s.slice(1) : s);
export const fmtTimer = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`;

export function fmtDate(ts: number | string, lang: 'sv' | 'en', opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  const d = typeof ts === 'string' ? new Date(ts + 'T12:00:00') : new Date(ts);
  return d.toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB', opts);
}
export function relTime(ts: number, lang: 'sv' | 'en') {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return lang === 'sv' ? 'nyss' : 'just now';
  if (m < 60) return lang === 'sv' ? `${m} min sedan` : `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return lang === 'sv' ? `${h} h sedan` : `${h} h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return lang === 'sv' ? 'igår' : 'yesterday';
  if (d < 7) return lang === 'sv' ? `${d} dagar sedan` : `${d} days ago`;
  return fmtDate(ts, lang);
}

export const isCounted = (s: WSet) => s.done && s.type !== 'warmup';
export const setVolume = (s: WSet) => (isCounted(s) ? s.weight * s.reps : 0);
export const workoutVolume = (w: Workout) => w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + setVolume(s), 0), 0);
export const workoutSets = (w: Workout) => w.exercises.reduce((a, e) => a + e.sets.filter(isCounted).length, 0);
export const finished = (ws: Workout[]) => ws.filter((w) => w.finishedAt).sort((a, b) => a.startedAt - b.startedAt);

export function getExercise(id: string, custom: Exercise[] = []): Exercise | undefined {
  return EXERCISE_MAP[id] || custom.find((c) => c.id === id);
}

export function workoutMuscles(w: Workout, custom: Exercise[] = []): Muscle[] {
  const set = new Set<Muscle>();
  w.exercises.forEach((e) => { const ex = getExercise(e.exerciseId, custom); if (ex && e.sets.some((s) => s.done)) set.add(ex.primary); });
  return [...set];
}

export function muscleLoad(ws: Workout[], since: number, custom: Exercise[] = []) {
  const load: Partial<Record<Muscle, number>> = {};
  ws.filter((w) => w.finishedAt && w.startedAt >= since).forEach((w) =>
    w.exercises.forEach((e) => {
      const ex = getExercise(e.exerciseId, custom);
      if (!ex) return;
      const n = e.sets.filter(isCounted).length;
      load[ex.primary] = (load[ex.primary] || 0) + n;
      ex.secondary.forEach((m) => (load[m] = (load[m] || 0) + n * 0.5));
    })
  );
  return load;
}

export interface HistPoint { date: number; e1rm: number; maxWeight: number; volume: number; bestSet: { w: number; r: number } }
export function exerciseHistory(ws: Workout[], exId: string): HistPoint[] {
  return finished(ws)
    .map((w) => {
      const sets = w.exercises.filter((e) => e.exerciseId === exId).flatMap((e) => e.sets.filter(isCounted));
      if (!sets.length) return null;
      let best = { w: 0, r: 0 }, be = 0, mw = 0, vol = 0;
      sets.forEach((s) => {
        const v = e1rm(s.weight, s.reps);
        if (v > be || (v === be && s.reps > best.r)) { be = v; best = { w: s.weight, r: s.reps }; }
        mw = Math.max(mw, s.weight);
        vol += s.weight * s.reps;
      });
      return { date: w.startedAt, e1rm: Math.round(be * 10) / 10, maxWeight: mw, volume: vol, bestSet: best };
    })
    .filter(Boolean) as HistPoint[];
}

export function lastPerformance(ws: Workout[], exId: string, excludeId?: string) {
  const list = finished(ws).filter((w) => w.id !== excludeId);
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i].exercises.find((x) => x.exerciseId === exId && x.sets.some((s) => s.done));
    if (e) return { date: list[i].startedAt, sets: e.sets.filter((s) => s.done) };
  }
  return null;
}

export type PRKind = 'e1rm' | 'weight' | 'reps';
export interface PREvent { exerciseId: string; kind: PRKind; value: number; prev: number; date: number; workoutId: string; set: { w: number; r: number } }

export function prsInWorkout(prior: Workout[], w: Workout): PREvent[] {
  const out: PREvent[] = [];
  const byEx = new Map<string, WSet[]>();
  w.exercises.forEach((e) => byEx.set(e.exerciseId, [...(byEx.get(e.exerciseId) || []), ...e.sets.filter(isCounted)]));
  byEx.forEach((sets, exId) => {
    if (!sets.length) return;
    const hist = prior.flatMap((p) => p.exercises.filter((e) => e.exerciseId === exId).flatMap((e) => e.sets.filter(isCounted)));
    if (!hist.length) return;
    const prevE = Math.max(...hist.map((s) => e1rm(s.weight, s.reps)));
    const prevW = Math.max(...hist.map((s) => s.weight));
    const bodyweight = prevW === 0;
    let bestE = 0, bestW = 0, bestSetE = { w: 0, r: 0 }, bestSetW = { w: 0, r: 0 }, bestR = 0;
    sets.forEach((s) => {
      const v = e1rm(s.weight, s.reps);
      if (v > bestE) { bestE = v; bestSetE = { w: s.weight, r: s.reps }; }
      if (s.weight > bestW) { bestW = s.weight; bestSetW = { w: s.weight, r: s.reps }; }
      bestR = Math.max(bestR, s.reps);
    });
    if (bodyweight) {
      const prevR = Math.max(...hist.map((s) => s.reps));
      if (bestR > prevR) out.push({ exerciseId: exId, kind: 'reps', value: bestR, prev: prevR, date: w.startedAt, workoutId: w.id, set: { w: 0, r: bestR } });
      return;
    }
    if (bestW > prevW) out.push({ exerciseId: exId, kind: 'weight', value: bestW, prev: prevW, date: w.startedAt, workoutId: w.id, set: bestSetW });
    else if (bestE > prevE + 0.01) out.push({ exerciseId: exId, kind: 'e1rm', value: Math.round(bestE * 10) / 10, prev: Math.round(prevE * 10) / 10, date: w.startedAt, workoutId: w.id, set: bestSetE });
  });
  return out;
}

export function allPRs(ws: Workout[]): PREvent[] {
  const list = finished(ws);
  const out: PREvent[] = [];
  for (let i = 1; i < list.length; i++) out.push(...prsInWorkout(list.slice(0, i), list[i]));
  return out.sort((a, b) => b.date - a.date);
}

export function streakDays(ws: Workout[]) {
  const days = [...new Set(finished(ws).map((w) => startOfDay(w.startedAt)))].sort((a, b) => b - a);
  if (!days.length) return 0;
  const today = startOfDay(Date.now());
  if ((today - days[0]) / DAY > 2) return 0;
  let first = days[0];
  for (let i = 1; i < days.length; i++) {
    if ((days[i - 1] - days[i]) / DAY > 3) break;
    first = days[i];
  }
  return Math.round((today - first) / DAY) + 1;
}

export function suggestNext(last: { sets: WSet[] } | null, pattern: string, unit: Unit) {
  if (!last) return null;
  const work = last.sets.filter((s) => s.type !== 'warmup');
  if (!work.length) return null;
  const top = work.reduce((a, b) => (e1rm(b.weight, b.reps) > e1rm(a.weight, a.reps) ? b : a));
  if (top.weight === 0) return { weight: 0, reps: top.reps + 1 };
  const lower = ['squat', 'hinge', 'lunge', 'glute'].includes(pattern);
  const allHit = work.every((s) => s.reps >= top.reps) && (top.rpe ?? 8) <= 8.5;
  const inc = unit === 'kg' ? (lower ? 5 : 2.5) : fromUnit(lower ? 10 : 5, 'lbs');
  if (allHit && top.reps >= 6) return { weight: top.weight + inc, reps: Math.max(5, top.reps - 1) };
  return { weight: top.weight, reps: top.reps + 1 };
}

export function downloadFile(name: string, content: string | Blob, type = 'text/plain') {
  const blob = typeof content === 'string' ? new Blob([content], { type }) : content;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function compressImage(file: File, max = 900, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img'));
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const unsplash = (id: string, w = 800) => `https://images.unsplash.com/photo-${id}?w=${w}&q=70&auto=format&fit=crop`;
