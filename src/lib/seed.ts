import type { AppState, BodyEntry, FeedPost, Friend, NutritionDay, Routine, Workout, WExercise, WSet, Notif } from './types';
import { DAY, dateKey, startOfDay, uid, unsplash } from './utils';

function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

type Lift = { id: string; start: number; end: number; sets: number; reps: [number, number]; step: number; warm?: boolean; rest: number };
const PUSH: Lift[] = [
  { id: 'bench-press_b', start: 70, end: 87.5, sets: 4, reps: [6, 8], step: 2.5, warm: true, rest: 150 },
  { id: 'overhead-press_b', start: 42.5, end: 52.5, sets: 3, reps: [6, 8], step: 2.5, rest: 120 },
  { id: 'incline-bench-press_d', start: 26, end: 32, sets: 3, reps: [8, 10], step: 2, rest: 90 },
  { id: 'lateral-raise_d', start: 10, end: 14, sets: 4, reps: [12, 15], step: 2, rest: 60 },
  { id: 'triceps-pushdown_c', start: 25, end: 35, sets: 3, reps: [10, 12], step: 2.5, rest: 60 },
];
const PULL: Lift[] = [
  { id: 'deadlift_b', start: 120, end: 152.5, sets: 3, reps: [5, 5], step: 5, warm: true, rest: 180 },
  { id: 'pull-up_w', start: 0, end: 0, sets: 3, reps: [6, 11], step: 1, rest: 120 },
  { id: 'bent-over-row_b', start: 60, end: 77.5, sets: 3, reps: [8, 10], step: 2.5, rest: 120 },
  { id: 'face-pull_c', start: 20, end: 27.5, sets: 3, reps: [15, 15], step: 2.5, rest: 60 },
  { id: 'biceps-curl_d', start: 12, end: 16, sets: 3, reps: [10, 12], step: 2, rest: 60 },
];
const LEGS: Lift[] = [
  { id: 'squat_b', start: 90, end: 117.5, sets: 4, reps: [5, 6], step: 2.5, warm: true, rest: 180 },
  { id: 'romanian-deadlift_b', start: 80, end: 102.5, sets: 3, reps: [8, 8], step: 2.5, rest: 120 },
  { id: 'leg-press_m', start: 160, end: 215, sets: 3, reps: [10, 12], step: 5, rest: 90 },
  { id: 'lying-leg-curl_m', start: 40, end: 52.5, sets: 3, reps: [10, 12], step: 2.5, rest: 60 },
  { id: 'standing-calf-raise_m', start: 60, end: 85, sets: 4, reps: [12, 15], step: 5, rest: 60 },
];

export const AVATARS = {
  me: unsplash('1500648767791-00dcc994a43e', 300),
  elin: unsplash('1494790108377-be9c29b29330', 300),
  oskar: unsplash('1507003211169-0a1dd7228f2d', 300),
  amira: unsplash('1438761681033-6461ffad8d80', 300),
  viktor: unsplash('1472099645785-5658abf4ff4e', 300),
  sara: unsplash('1544005313-94ddf0286df2', 300),
  johan: unsplash('1506794778202-cad84cf45f1d', 300),
};

function buildWorkout(r: () => number, type: 'push' | 'pull' | 'legs', date: number, progress: number): Workout {
  const lifts = type === 'push' ? PUSH : type === 'pull' ? PULL : LEGS;
  const start = date + (17 + Math.floor(r() * 2)) * 3600000 + Math.floor(r() * 50) * 60000;
  const exercises: WExercise[] = lifts.map((l) => {
    const sets: WSet[] = [];
    const noise = r() < 0.15 ? -l.step : 0;
    const w = l.start === 0 ? 0 : Math.max(l.step, Math.round((l.start + (l.end - l.start) * progress) / l.step) * l.step + noise);
    if (l.warm) {
      sets.push({ id: uid(), weight: Math.round((w * 0.5) / 2.5) * 2.5, reps: 8, type: 'warmup', done: true });
      sets.push({ id: uid(), weight: Math.round((w * 0.75) / 2.5) * 2.5, reps: 4, type: 'warmup', done: true });
    }
    for (let i = 0; i < l.sets; i++) {
      const baseReps = l.start === 0 ? Math.round(l.reps[0] + (l.reps[1] - l.reps[0]) * progress) : l.reps[1] - Math.floor(r() * (l.reps[1] - l.reps[0] + 1) * (i / l.sets + 0.3));
      const reps = Math.max(l.reps[0] - (l.start === 0 ? 1 : 0), baseReps - (i === l.sets - 1 && r() < 0.3 ? 1 : 0));
      sets.push({ id: uid(), weight: w, reps, rpe: Math.min(10, 7 + Math.round(r() * 4) / 2 + (i === l.sets - 1 ? 0.5 : 0)), type: 'working', done: true });
    }
    return { id: uid(), exerciseId: l.id, sets, restSec: l.rest };
  });
  const dur = (52 + Math.floor(r() * 25)) * 60000;
  return { id: uid(), name: type === 'push' ? 'Push' : type === 'pull' ? 'Pull' : 'Ben', startedAt: start, finishedAt: start + dur, exercises, routineId: 'r-' + type, shared: true };
}

export function createDemoState(): AppState {
  const r = rng(606);
  const today = startOfDay(Date.now());
  const begin = today - 84 * DAY;
  const workouts: Workout[] = [];
  const types: ('push' | 'pull' | 'legs')[] = ['push', 'pull', 'legs'];
  let ti = 0;
  for (let d = begin; d < today; d += DAY) {
    const dow = (new Date(d).getDay() + 6) % 7; // 0 = mån
    if (![0, 1, 3, 5].includes(dow)) continue;
    if (r() < 0.06 && today - d > 10 * DAY) continue; // missad dag ibland
    const progress = (d - begin) / (today - begin);
    workouts.push(buildWorkout(r, types[ti % 3], d, progress));
    ti++;
  }
  // se till att det senaste passet var igår så streaken lever
  const last = workouts[workouts.length - 1];
  if (last && today - startOfDay(last.startedAt) > DAY) {
    const progress = 1;
    workouts.push(buildWorkout(r, types[ti % 3], today - DAY, progress));
    ti++;
  }

  const body: BodyEntry[] = [];
  for (let i = 0; i <= 84; i += 3) {
    const d = begin + i * DAY;
    const p = i / 84;
    const e: BodyEntry = { id: uid(), date: dateKey(d), weight: Math.round((78.2 + 2.4 * p + (r() - 0.5) * 0.8) * 10) / 10 };
    if (i % 14 === 0) Object.assign(e, { bodyFat: Math.round((16.4 - 1.3 * p) * 10) / 10, chest: Math.round(101 + 3 * p), waist: Math.round((83 - 1 * p) * 10) / 10, arms: Math.round((36.5 + 1.6 * p) * 10) / 10, legs: Math.round((58 + 2 * p) * 10) / 10 });
    body.push(e);
  }

  const foods = [
    ['Havregrynsgröt med bär', 420, 16], ['Kvarg vanilj 500 g', 330, 55], ['Kycklingbröst, ris & broccoli', 640, 52], ['Proteinshake', 180, 30],
    ['Laxfilé med potatis', 690, 42], ['Ägg × 3 & knäckebröd', 380, 24], ['Köttfärssås & pasta', 780, 45], ['Banan', 105, 1], ['Keso 250 g', 200, 30],
  ] as const;
  const nutrition: Record<string, NutritionDay> = {};
  for (let i = 13; i >= 0; i--) {
    const d = today - i * DAY;
    const n = i === 0 ? 3 : 5 + Math.floor(r() * 2);
    const entries = Array.from({ length: n }, (_, k) => { const f = foods[Math.floor(r() * foods.length)]; return { id: uid(), name: f[0], kcal: f[1], protein: f[2], time: d + (8 + k * 3) * 3600000 }; });
    nutrition[dateKey(d)] = { date: dateKey(d), entries, supplements: { creatine: i === 0 ? false : r() > 0.08, vitd: r() > 0.3, omega3: r() > 0.4, magnesium: r() > 0.5 } };
  }

  const friends: Friend[] = [
    { id: 'elin', name: 'Elin Johansson', avatar: AVATARS.elin, city: 'Göteborg', following: true, followsYou: true, streak: 31, volumeWeek: 38450, workoutsWeek: 4, bio: 'Powerlifter · 120 kg marklyft-mål 🏋️‍♀️' },
    { id: 'oskar', name: 'Oskar Lindqvist', avatar: AVATARS.oskar, city: 'Malmö', following: true, followsYou: true, streak: 12, volumeWeek: 45210, workoutsWeek: 5, bio: 'PPL-nörd. Kaffe före knäböj.' },
    { id: 'amira', name: 'Amira Haddad', avatar: AVATARS.amira, city: 'Uppsala', following: false, followsYou: true, streak: 9, volumeWeek: 21780, workoutsWeek: 3, bio: 'Hybridträning – löpning & styrka' },
    { id: 'viktor', name: 'Viktor Berg', avatar: AVATARS.viktor, city: 'Stockholm', following: true, followsYou: false, streak: 4, volumeWeek: 29900, workoutsWeek: 3, bio: 'Tillbaka efter skada, en rep i taget.' },
    { id: 'sara', name: 'Sara Nilsson', avatar: AVATARS.sara, city: 'Västerås', following: false, followsYou: false, streak: 18, volumeWeek: 26400, workoutsWeek: 4, bio: 'Glutes & good vibes' },
    { id: 'johan', name: 'Johan Ek', avatar: AVATARS.johan, city: 'Umeå', following: false, followsYou: false, isPrivate: true, streak: 2, volumeWeek: 15200, workoutsWeek: 2, bio: 'Nybörjare – peppa mig!' },
  ];
  const h = 3600000;
  const now = Date.now();
  const feed: FeedPost[] = [
    { id: uid(), userId: 'oskar', title: 'Push – tung bänk 💥', date: now - 2 * h, durationMin: 68, volume: 11240, prs: 2, exercises: ['bench-press_b', 'overhead-press_b', 'incline-bench-press_d', 'lateral-raise_d'], likes: ['elin', 'amira'], comments: [{ id: uid(), userId: 'elin', text: 'Monster! 110 kg nästa vecka?', date: now - 1.5 * h }], image: unsplash('1583454110551-21f2fa2afe61') , caption: 'Bänk 110 kg kändes lätt idag 💪', visibility: 'public' },
    { id: uid(), userId: 'elin', title: 'Marklyft PR – 115 kg!', date: now - 20 * h, durationMin: 74, volume: 9870, prs: 1, exercises: ['deadlift_b', 'romanian-deadlift_b', 'hip-thrust_b', 'lying-leg-curl_m'], likes: ['oskar', 'amira', 'me'], comments: [{ id: uid(), userId: 'oskar', text: 'Grymt Elin!! 🔥', date: now - 19 * h }, { id: uid(), userId: 'me', text: 'Så starkt, snart 120!', date: now - 18 * h }], image: unsplash('1605296867304-46d5465a13f1') , caption: 'Äntligen 115! Nästa mål 120 🔥', visibility: 'friends' },
    { id: uid(), userId: 'amira', title: 'Helkropp + 5 km', date: now - 28 * h, durationMin: 82, volume: 6420, prs: 0, exercises: ['goblet-squat_k', 'push-up_w', 'one-arm-row_d', 'treadmill-run_m'], likes: ['elin'], comments: [] , caption: 'Styrka + löpning, bästa kombon', visibility: 'public', image: unsplash('1517836357463-d25dfeac3438') },
    { id: uid(), userId: 'oskar', title: 'Ben – knäböjsdag', date: now - 50 * h, durationMin: 71, volume: 14380, prs: 1, exercises: ['squat_b', 'leg-press_m', 'lying-leg-curl_m', 'standing-calf-raise_m'], likes: ['amira', 'me'], comments: [{ id: uid(), userId: 'amira', text: 'Hur många set körde du på benpressen?', date: now - 49 * h }, { id: uid(), userId: 'oskar', text: '4 × 12, sista till failure 😅', date: now - 48 * h }] , caption: 'Bendag = bästa dagen', visibility: 'friends', image: unsplash('1574680096145-d05b474e2155') },
    { id: uid(), userId: 'elin', title: 'Överkropp – volym', date: now - 74 * h, durationMin: 59, volume: 7650, prs: 0, exercises: ['bench-press_d', 'lat-pulldown_c', 'seated-cable-row_c', 'face-pull_c'], likes: ['oskar'], comments: [] , caption: 'Volymvecka, 4 set på allt', visibility: 'public', image: unsplash('1581009146145-b5ef050c2e1e') },
    { id: uid(), userId: 'amira', title: 'Pull & core', date: now - 98 * h, durationMin: 55, volume: 5980, prs: 1, exercises: ['pull-up_w', 'bent-over-row_d', 'hanging-leg-raise_w', 'plank_w'], likes: ['oskar', 'elin', 'me'], comments: [{ id: uid(), userId: 'elin', text: 'Första strikta pull-upen?! 👏', date: now - 96 * h }] , caption: 'Första strikta pull-upen! 🙌', visibility: 'public', image: unsplash('1598971639058-fab3c3109a00') },
    { id: uid(), userId: 'viktor', title: 'Rehab & överkropp', date: now - 30 * h, durationMin: 48, volume: 5240, prs: 0, exercises: ['bench-press_d', 'lat-pulldown_c', 'lateral-raise_d'], likes: ['elin'], comments: [] , caption: 'Lugnt och kontrollerat tillbaka', visibility: 'public', image: unsplash('1517963879433-6ad2b056d712') },
    { id: uid(), userId: 'sara', title: 'Säte & ben', date: now - 44 * h, durationMin: 63, volume: 8960, prs: 1, exercises: ['hip-thrust_b', 'romanian-deadlift_b', 'leg-press_m'], likes: ['amira', 'johan'], comments: [{ id: uid(), userId: 'amira', text: 'Snygg teknik! 🔥', date: now - 43 * h }] , caption: 'Hip thrust-dag 🍑', visibility: 'public', image: unsplash('1594737625785-a6cbdabd333c') },
    { id: uid(), userId: 'johan', title: 'Första helkroppspasset', date: now - 70 * h, durationMin: 42, volume: 3120, prs: 1, exercises: ['goblet-squat_k', 'push-up_w', 'lat-pulldown_c'], likes: [], comments: [] , caption: 'Dag 1 – kör!', visibility: 'public', image: unsplash('1534258936925-c58bed479fcb') },
  ];

  const routines: Routine[] = [
    { id: 'r-push', name: 'Push', folderId: 'f-ppl', createdAt: begin, items: PUSH.map((l) => ({ exerciseId: l.id, sets: l.sets, reps: l.reps[1], restSec: l.rest })) },
    { id: 'r-pull', name: 'Pull', folderId: 'f-ppl', createdAt: begin, items: PULL.map((l) => ({ exerciseId: l.id, sets: l.sets, reps: l.reps[1], restSec: l.rest })) },
    { id: 'r-legs', name: 'Ben', folderId: 'f-ppl', createdAt: begin, items: LEGS.map((l) => ({ exerciseId: l.id, sets: l.sets, reps: l.reps[1], restSec: l.rest })) },
    { id: uid(), name: 'Snabb överkropp (30 min)', folderId: 'f-mine', createdAt: begin + 20 * DAY, items: [
      { exerciseId: 'bench-press_d', sets: 3, reps: 10, restSec: 75 }, { exerciseId: 'lat-pulldown_c', sets: 3, reps: 10, restSec: 75 }, { exerciseId: 'lateral-raise_c', sets: 3, reps: 15, restSec: 45 }, { exerciseId: 'hammer-curl_d', sets: 2, reps: 12, restSec: 45 },
    ] },
  ];

  const notifications: Notif[] = [
    { id: uid(), kind: 'pr', title: 'Nytt PR i knäböj! 🎉', body: 'Du slog ditt rekord med en uppskattad 1RM på 136 kg.', date: now - 26 * h, read: false },
    { id: uid(), kind: 'social', title: 'Elin gillade ditt pass', body: '"Ben" – 14 320 kg total volym', date: now - 22 * h, read: false },
    { id: uid(), kind: 'supplement', title: 'Dags för kreatin 💊', body: 'Glöm inte dina 5 g idag.', date: now - 3 * h, read: false },
    { id: uid(), kind: 'streak', title: 'Du är på gång!', body: 'Håll streaken vid liv – nästa pass enligt plan är idag.', date: now - 48 * h, read: true },
    { id: uid(), kind: 'rest', title: 'Vilodag rekommenderas', body: 'Du har tränat tre dagar i rad. Återhämtning bygger muskler.', date: now - 5 * 24 * h, read: true },
  ];

  return {
    version: 1,
    profile: { name: 'Saymon', email: 'saymon@iron.app', avatar: AVATARS.me, height: 180, weight: body[body.length - 1].weight || 80, goal: 'muscle', level: 'intermediate', daysPerWeek: 4, equipment: ['full'], onboarded: true, birthYear: 1998 },
    settings: { unit: 'kg', lang: 'sv', theme: 'dark', defaultRest: 120, sound: true, vibration: true, notif: { workout: true, rest: true, streak: true, pr: true, supplement: true }, reminderTime: '17:00' },
    auth: { mode: 'guest' },
    pro: { active: false },
    workouts,
    active: null,
    routines,
    folders: [{ id: 'f-ppl', name: 'PPL – 4 dagar' }, { id: 'f-mine', name: 'Mina pass' }],
    customExercises: [],
    favorites: ['bench-press_b', 'squat_b', 'deadlift_b', 'pull-up_w'],
    body,
    photos: [],
    nutrition,
    friends,
    feed,
    notifications,
    syncQueue: [],
    challengesJoined: ['volume-50k'],
    exerciseRest: {},
    welcomeDismissed: false,
  };
}

export function createEmptyState(base?: AppState): AppState {
  const settings = base?.settings ?? {
    unit: 'kg' as const, lang: 'sv' as const, theme: 'dark' as const, defaultRest: 90,
    sound: true, vibration: true,
    notif: { workout: true, rest: true, streak: true, pr: true, supplement: true },
    reminderTime: '17:00',
  };
  return {
    version: 1,
    profile: {
      name: '', email: '', avatar: '', bio: '', city: '',
      height: 178, weight: 75, goal: 'muscle', level: 'intermediate',
      daysPerWeek: 4, equipment: ['b', 'd', 'c', 'm', 'w'],
      onboarded: false, birthYear: 1998, isPrivate: false,
    },
    settings,
    auth: { mode: 'guest' },
    pro: { active: false },
    workouts: [], active: null, routines: [], folders: [], customExercises: [], favorites: [],
    body: [], photos: [], nutrition: {},
    friends: [], feed: [], notifications: [], syncQueue: [], challengesJoined: [], exerciseRest: {},
    welcomeDismissed: true,
  };
}
