import { EXERCISES, EXERCISE_MAP } from '../src/data/exercises';
import { PROGRAMS, generateProgram } from '../src/data/programs';
import { createDemoState } from '../src/lib/seed';
import { allPRs, streakDays } from '../src/lib/utils';

let bad: string[] = [];
const ids = new Set<string>();
EXERCISES.forEach((e) => { if (ids.has(e.id)) bad.push('dup ' + e.id); ids.add(e.id); });
PROGRAMS.forEach((p) => p.days_.forEach((d) => d.items.forEach((i) => { if (!EXERCISE_MAP[i.exerciseId]) bad.push(p.id + ': ' + i.exerciseId); })));
const s = createDemoState();
s.routines.forEach((r) => r.items.forEach((i) => { if (!EXERCISE_MAP[i.exerciseId]) bad.push('routine ' + i.exerciseId); }));
s.feed.forEach((p) => p.exercises.forEach((id) => { if (!EXERCISE_MAP[id]) bad.push('feed ' + id); }));
s.workouts.forEach((w) => w.exercises.forEach((e) => { if (!EXERCISE_MAP[e.exerciseId]) bad.push('wk ' + e.exerciseId); }));
for (const goal of ['strength', 'muscle', 'fatloss', 'fitness'] as const) for (const days of [2, 3, 4, 5, 6]) for (const eq of [['full'], ['d'], ['w'], ['d', 'r']]) {
  const g = generateProgram({ goal, level: 'beginner', days, equipment: eq });
  g.forEach((d) => { if (d.items.length < 3) bad.push('gen thin ' + goal + days + eq + d.sv + d.items.length); });
}
console.log('exercises', EXERCISES.length, 'workouts', s.workouts.length, 'prs', allPRs(s.workouts).length, 'streak', streakDays(s.workouts));
console.log('bad', bad.length, bad.slice(0, 20));
console.log(JSON.stringify(generateProgram({ goal: 'muscle', level: 'intermediate', days: 4, equipment: ['d', 'r'] }).map((d) => [d.sv, d.items.map((i) => i.exerciseId)])));
