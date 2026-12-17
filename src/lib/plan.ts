import type { AppState, Profile, Routine } from './types';
import { finished, startOfWeek, workoutVolume, DAY } from './utils';

export function targets(p: Profile) {
  const mult = { muscle: 35, fatloss: 26, strength: 33, fitness: 30 }[p.goal];
  const prot = { muscle: 2.0, fatloss: 2.2, strength: 1.8, fitness: 1.6 }[p.goal];
  return { kcal: Math.round((p.weight * mult) / 10) * 10, protein: Math.round(p.weight * prot) };
}

export const SUPPLEMENTS = [
  { id: 'creatine', sv: 'Kreatin', en: 'Creatine', dose: '5 g', emoji: '⚡' },
  { id: 'vitd', sv: 'D-vitamin', en: 'Vitamin D', dose: '50 µg', emoji: '☀️' },
  { id: 'omega3', sv: 'Omega-3', en: 'Omega-3', dose: '2 kapslar', emoji: '🐟' },
  { id: 'magnesium', sv: 'Magnesium', en: 'Magnesium', dose: '300 mg', emoji: '🌙' },
];

export function nextRoutine(s: AppState): Routine | null {
  if (!s.routines.length) return null;
  const fin = finished(s.workouts);
  const last = [...fin].reverse().find((w) => w.routineId && s.routines.some((r) => r.id === w.routineId));
  if (!last) return s.routines[0];
  const r = s.routines.find((x) => x.id === last.routineId)!;
  const group = s.routines.filter((x) => x.folderId === r.folderId);
  const i = group.findIndex((x) => x.id === r.id);
  return group[(i + 1) % group.length];
}

export function weekVolume(s: AppState, offsetWeeks = 0) {
  const start = startOfWeek(Date.now()) - offsetWeeks * 7 * DAY;
  return finished(s.workouts).filter((w) => w.startedAt >= start && w.startedAt < start + 7 * DAY).reduce((a, w) => a + workoutVolume(w), 0);
}
export function volumeTarget(s: AppState) {
  const prev = [1, 2, 3, 4].map((o) => weekVolume(s, o)).filter((v) => v > 0);
  if (!prev.length) return 15000;
  return Math.round((prev.reduce((a, b) => a + b, 0) / prev.length) * 1.05 / 500) * 500;
}
