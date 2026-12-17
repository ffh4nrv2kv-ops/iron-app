import type { Equip, Goal, Level, Pattern, RoutineItem, Muscle } from '../lib/types';
import { EXERCISES } from './exercises';

export interface ProgramDay { sv: string; en: string; items: RoutineItem[] }
export interface Program {
  id: string; sv: string; en: string; descSv: string; descEn: string; days: number; level: Level; goal: Goal;
  image: string; home?: boolean; weeks: number; days_: ProgramDay[];
}

const it = (exerciseId: string, sets: number, reps: number, restSec = 120): RoutineItem => ({ exerciseId, sets, reps, restSec });

export const PROGRAMS: Program[] = [
  {
    id: 'ppl', sv: 'Push / Pull / Ben', en: 'Push / Pull / Legs', days: 6, level: 'intermediate', goal: 'muscle', weeks: 12,
    image: '1534438327276-14e5300c3a48',
    descSv: 'Klassisk split för muskelbygge. Varje muskelgrupp tränas två gånger i veckan med hög volym.',
    descEn: 'Classic hypertrophy split. Each muscle is trained twice a week with high volume.',
    days_: [
      { sv: 'Push', en: 'Push', items: [it('bench-press_b', 4, 6, 150), it('overhead-press_b', 3, 8), it('incline-bench-press_d', 3, 10, 90), it('lateral-raise_d', 4, 12, 60), it('triceps-pushdown_c', 3, 12, 60)] },
      { sv: 'Pull', en: 'Pull', items: [it('deadlift_b', 3, 5, 180), it('pull-up_w', 3, 8), it('bent-over-row_b', 3, 8), it('face-pull_c', 3, 15, 60), it('biceps-curl_d', 3, 12, 60)] },
      { sv: 'Ben', en: 'Legs', items: [it('squat_b', 4, 6, 180), it('romanian-deadlift_b', 3, 8, 120), it('leg-press_m', 3, 12, 90), it('lying-leg-curl_m', 3, 12, 60), it('standing-calf-raise_m', 4, 12, 60)] },
    ],
  },
  {
    id: 'upper-lower', sv: 'Över / Under', en: 'Upper / Lower', days: 4, level: 'intermediate', goal: 'strength', weeks: 10,
    image: '1517836357463-d25dfeac3438',
    descSv: 'Fyra pass i veckan som balanserar styrka och muskelmassa. Perfekt bredvid jobb och vardag.',
    descEn: 'Four sessions a week balancing strength and size. Perfect alongside work and life.',
    days_: [
      { sv: 'Överkropp A', en: 'Upper A', items: [it('bench-press_b', 4, 5, 150), it('bent-over-row_b', 4, 6), it('overhead-press_d', 3, 10, 90), it('lat-pulldown_c', 3, 10, 90), it('biceps-curl_e', 2, 12, 60), it('skullcrusher_e', 2, 12, 60)] },
      { sv: 'Underkropp A', en: 'Lower A', items: [it('squat_b', 4, 5, 180), it('romanian-deadlift_b', 3, 8), it('walking-lunge_d', 3, 10, 90), it('seated-leg-curl_m', 3, 12, 60), it('standing-calf-raise_m', 4, 12, 60)] },
      { sv: 'Överkropp B', en: 'Upper B', items: [it('overhead-press_b', 4, 6, 150), it('pull-up_w', 4, 8), it('incline-bench-press_d', 3, 10, 90), it('seated-cable-row_c', 3, 10, 90), it('lateral-raise_d', 3, 15, 60)] },
      { sv: 'Underkropp B', en: 'Lower B', items: [it('deadlift_b', 3, 5, 180), it('front-squat_b', 3, 8), it('hip-thrust_b', 3, 10, 90), it('leg-extension_m', 3, 12, 60), it('hanging-leg-raise_w', 3, 12, 60)] },
    ],
  },
  {
    id: 'fullbody', sv: 'Helkropp 3×', en: 'Full Body 3×', days: 3, level: 'beginner', goal: 'fitness', weeks: 8,
    image: '1571019614242-c5c5dee9f50b',
    descSv: 'Tre effektiva helkroppspass i veckan. Det bästa sättet att komma igång och bygga en stabil grund.',
    descEn: 'Three efficient full-body sessions a week. The best way to start and build a solid base.',
    days_: [
      { sv: 'Helkropp A', en: 'Full Body A', items: [it('squat_b', 3, 8), it('bench-press_b', 3, 8), it('seated-cable-row_c', 3, 10, 90), it('plank_w', 3, 45, 60)] },
      { sv: 'Helkropp B', en: 'Full Body B', items: [it('romanian-deadlift_b', 3, 8), it('overhead-press_d', 3, 10), it('lat-pulldown_c', 3, 10, 90), it('walking-lunge_d', 2, 12, 90)] },
      { sv: 'Helkropp C', en: 'Full Body C', items: [it('leg-press_m', 3, 10), it('incline-bench-press_d', 3, 10), it('one-arm-row_d', 3, 10, 90), it('crunch_c', 3, 15, 60)] },
    ],
  },
  {
    id: '531', sv: '5/3/1 (Wendler)', en: '5/3/1 (Wendler)', days: 4, level: 'advanced', goal: 'strength', weeks: 4,
    image: '1541534741688-6078c6bfb5c5',
    descSv: 'Beprövad styrkemetod med fyra baslyft och procentbaserade toppset. Långsam, stadig progression.',
    descEn: 'Proven strength method around four main lifts with percentage-based top sets. Slow, steady progress.',
    days_: [
      { sv: 'Press-dag', en: 'Press day', items: [it('overhead-press_b', 3, 5, 180), it('chin-up_w', 5, 10, 90), it('triceps-dip_w', 5, 10, 90)] },
      { sv: 'Marklyft-dag', en: 'Deadlift day', items: [it('deadlift_b', 3, 5, 180), it('good-morning_b', 5, 10, 90), it('hanging-leg-raise_w', 5, 12, 60)] },
      { sv: 'Bänk-dag', en: 'Bench day', items: [it('bench-press_b', 3, 5, 180), it('bent-over-row_d', 5, 10, 90), it('face-pull_c', 5, 15, 60)] },
      { sv: 'Knäböj-dag', en: 'Squat day', items: [it('squat_b', 3, 5, 180), it('leg-press_m', 5, 10, 90), it('lying-leg-curl_m', 5, 10, 60)] },
    ],
  },
  {
    id: 'starting-strength', sv: 'Starting Strength', en: 'Starting Strength', days: 3, level: 'beginner', goal: 'strength', weeks: 12,
    image: '1574680096145-d05b474e2155',
    descSv: 'Mark Rippetoes nybörjarprogram. Öka vikten varje pass i knäböj, press och marklyft.',
    descEn: "Mark Rippetoe's novice program. Add weight every session to squat, press and deadlift.",
    days_: [
      { sv: 'Pass A', en: 'Workout A', items: [it('squat_b', 3, 5, 180), it('overhead-press_b', 3, 5, 180), it('deadlift_b', 1, 5, 180)] },
      { sv: 'Pass B', en: 'Workout B', items: [it('squat_b', 3, 5, 180), it('bench-press_b', 3, 5, 180), it('power-clean_b', 5, 3, 120)] },
    ],
  },
  {
    id: 'home', sv: 'Hemmaträning', en: 'Home Workouts', days: 3, level: 'beginner', goal: 'fatloss', weeks: 6, home: true,
    image: '1599058917212-d750089bc07e',
    descSv: 'Ingen gymkort? Inga problem. Effektiva pass med kroppsvikt, hantlar och gummiband.',
    descEn: 'No gym? No problem. Effective sessions with bodyweight, dumbbells and bands.',
    days_: [
      { sv: 'Hemma – Överkropp', en: 'Home – Upper', items: [it('push-up_w', 4, 15, 60), it('one-arm-row_d', 4, 12, 60), it('pike-push-up_w', 3, 10, 60), it('band-pull-apart_r', 3, 20, 45), it('bench-dip_w', 3, 15, 45)] },
      { sv: 'Hemma – Underkropp', en: 'Home – Lower', items: [it('goblet-squat_d', 4, 15, 60), it('bulgarian-split-squat_w', 3, 12, 60), it('glute-bridge_w', 3, 20, 45), it('single-leg-romanian-deadlift_d', 3, 12, 60), it('standing-calf-raise_w', 3, 20, 45)] },
      { sv: 'Hemma – Kondition & bål', en: 'Home – Conditioning & core', items: [it('burpee_w', 4, 12, 45), it('mountain-climber_w', 4, 30, 30), it('jump-squat_w', 3, 15, 45), it('plank_w', 3, 60, 30), it('russian-twist_w', 3, 30, 30)] },
    ],
  },
];

/* ---------- Smart program generator ---------- */
export interface GenInput { goal: Goal; level: Level; days: number; equipment: string[] }

type Slot = { m: Muscle; p?: Pattern[] };
const allowed = (equipment: string[]): Equip[] => (equipment.includes('full') ? ['b', 'd', 'c', 'm', 's', 'k', 'w', 'r', 'e'] : ([...new Set([...equipment, 'w'])] as Equip[]));

function pick(slot: Slot, eq: Equip[], used: Set<string>): string | null {
  const order: Equip[] = ['b', 'd', 'm', 'c', 'k', 'e', 's', 'r', 'w'];
  const cands = EXERCISES.filter((e) => e.primary === slot.m && eq.includes(e.equipment) && (!slot.p || slot.p.includes(e.pattern)) && !used.has(e.id.split('_')[0]));
  cands.sort((a, b) => order.indexOf(a.equipment) - order.indexOf(b.equipment) || ROWPRIORITY(a.id) - ROWPRIORITY(b.id));
  const c = cands[Math.floor(Math.random() * Math.min(2, cands.length))];
  if (!c) return null;
  used.add(c.id.split('_')[0]);
  return c.id;
}
const FAV = ['bench-press', 'squat', 'deadlift', 'overhead-press', 'pull-up', 'bent-over-row', 'romanian-deadlift', 'lat-pulldown', 'incline-bench-press', 'lateral-raise', 'leg-press', 'hip-thrust', 'goblet-squat', 'push-up', 'one-arm-row', 'biceps-curl', 'triceps-pushdown', 'lying-leg-curl', 'standing-calf-raise', 'plank_w', 'hanging-leg-raise_w', 'face-pull', 'walking-lunge', 'bulgarian-split-squat'];
function ROWPRIORITY(id: string) { const i = FAV.indexOf(id.split('_')[0]); return i < 0 ? 99 : i; }

const TEMPLATES: Record<string, { sv: string; en: string; slots: Slot[] }> = {
  full: { sv: 'Helkropp', en: 'Full Body', slots: [{ m: 'quads', p: ['squat'] }, { m: 'chest', p: ['push_h'] }, { m: 'lats', p: ['pull_v', 'pull_h'] }, { m: 'hamstrings', p: ['hinge'] }, { m: 'shoulders', p: ['push_v'] }, { m: 'abs' }] },
  upper: { sv: 'Överkropp', en: 'Upper', slots: [{ m: 'chest', p: ['push_h'] }, { m: 'upperback', p: ['pull_h'] }, { m: 'shoulders', p: ['push_v'] }, { m: 'lats', p: ['pull_v'] }, { m: 'biceps' }, { m: 'triceps' }] },
  lower: { sv: 'Underkropp', en: 'Lower', slots: [{ m: 'quads', p: ['squat'] }, { m: 'hamstrings', p: ['hinge'] }, { m: 'quads', p: ['lunge'] }, { m: 'glutes', p: ['glute'] }, { m: 'calves' }, { m: 'abs' }] },
  push: { sv: 'Push', en: 'Push', slots: [{ m: 'chest', p: ['push_h'] }, { m: 'shoulders', p: ['push_v'] }, { m: 'chest', p: ['push_h', 'fly'] }, { m: 'shoulders', p: ['raise'] }, { m: 'triceps' }] },
  pull: { sv: 'Pull', en: 'Pull', slots: [{ m: 'lats', p: ['pull_v'] }, { m: 'upperback', p: ['pull_h'] }, { m: 'lats', p: ['pull_h', 'pull_v'] }, { m: 'shoulders', p: ['pull_h', 'raise'] }, { m: 'biceps' }] },
  legs: { sv: 'Ben', en: 'Legs', slots: [{ m: 'quads', p: ['squat'] }, { m: 'hamstrings', p: ['hinge'] }, { m: 'quads', p: ['squat', 'lunge', 'leg_ext'] }, { m: 'hamstrings', p: ['leg_curl', 'hinge'] }, { m: 'calves' }] },
};

export function generateProgram(input: GenInput): ProgramDay[] {
  const eq = allowed(input.equipment);
  const split: string[][] = {
    2: [['full'], ['full']], 3: [['full'], ['full'], ['full']], 4: [['upper'], ['lower'], ['upper'], ['lower']],
    5: [['push'], ['pull'], ['legs'], ['upper'], ['lower']], 6: [['push'], ['pull'], ['legs'], ['push'], ['pull'], ['legs']],
  }[Math.min(6, Math.max(2, input.days))] as string[][];
  const scheme = {
    strength: { main: [5, 5], acc: [3, 8], rest: [180, 90] },
    muscle: { main: [4, 8], acc: [3, 12], rest: [120, 75] },
    fatloss: { main: [3, 12], acc: [3, 15], rest: [75, 45] },
    fitness: { main: [3, 10], acc: [3, 12], rest: [90, 60] },
  }[input.goal];
  const lvl = input.level === 'beginner' ? -1 : input.level === 'advanced' ? 1 : 0;
  const counts: Record<string, number> = {};
  return split.map(([key], di) => {
    const tpl = TEMPLATES[key];
    counts[key] = (counts[key] || 0) + 1;
    const used = new Set<string>();
    if (counts[key] > 1) used.add('__b');
    const slots = input.level === 'beginner' ? tpl.slots.slice(0, 5) : tpl.slots;
    const items: RoutineItem[] = [];
    slots.forEach((slot, i) => {
      // second occurrence of a day type gets variations
      const id = pick(slot, counts[key] > 1 ? eq.filter((e) => e !== 'b' || i > 1) : eq, used) || pick({ m: slot.m }, eq, used);
      if (!id) return;
      const main = i < 2;
      const [s, r] = main ? scheme.main : scheme.acc;
      items.push({ exerciseId: id, sets: Math.max(2, s + lvl), reps: r, restSec: main ? scheme.rest[0] : scheme.rest[1] });
    });
    const suffix = counts[key] > 1 ? ' B' : split.filter((x) => x[0] === key).length > 1 ? ' A' : '';
    return { sv: tpl.sv + suffix, en: tpl.en + suffix, items, _i: di } as ProgramDay;
  });
}
