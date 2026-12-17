import { Repeat, Trash2, Trophy, Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Card, Confirm, Empty, Header, Stat, toast } from '../components/ui';
import { finished, fmtDate, fmtMin, fmtVol, fmtW, getExercise, prsInWorkout, workoutSets, workoutVolume, cn } from '../lib/utils';
import * as A from '../lib/actions';
import { CalendarDays } from 'lucide-react';

export default function WorkoutDetail({ id }: { id: string }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const w = s.workouts.find((x) => x.id === id);
  const [del, setDel] = useState(false);
  const prs = useMemo(() => (w ? prsInWorkout(finished(s.workouts).filter((x) => x.startedAt < w.startedAt), w) : []), [s.workouts, w]);
  if (!w) return <><Header title={t('Pass', 'Workout')} onBack={() => back('/history')} /><Empty icon={<CalendarDays size={26} />} title={t('Passet finns inte', 'Workout not found')} body="" /></>;
  const repeat = () => {
    if (s.active) { toast(t('Avsluta pågående pass först', 'Finish your active workout first'), 'info'); nav('/workout'); return; }
    A.startWorkout({ id: w.routineId || '', name: w.name, folderId: null, createdAt: Date.now(), items: w.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.filter((x) => x.type !== 'warmup').length || 1, reps: e.sets[e.sets.length - 1]?.reps || 10, restSec: e.restSec })) });
    nav('/workout');
  };
  return (
    <div>
      <Header title={w.name} subtitle={fmtDate(w.startedAt, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} onBack={() => back('/history')} />
      <div className="grid grid-cols-4 gap-2">
        <Stat label={t('Tid', 'Time')} value={<span className="text-base">{fmtMin((w.finishedAt || 0) - w.startedAt)}</span>} />
        <Stat label={t('Volym', 'Vol.')} value={<span className="text-base">{fmtVol(workoutVolume(w), unit)}</span>} />
        <Stat label="Set" value={<span className="text-base">{workoutSets(w)}</span>} />
        <Stat label="PR" value={<span className={cn('text-base', prs.length > 0 && 'text-accent')}>{prs.length}</span>} />
      </div>
      <div className="mt-4 space-y-3">
        {w.exercises.map((e) => {
          const ex = getExercise(e.exerciseId, s.customExercises);
          const isPR = prs.some((p) => p.exerciseId === e.exerciseId);
          let n = 0;
          return (
            <Card key={e.id}>
              <button className="text-left font-extrabold text-accent flex items-center gap-2" onClick={() => nav('/exercise/' + e.exerciseId)}>{exName(ex, lang)} {isPR && <Trophy size={15} className="text-amber-400" />}</button>
              {e.note && <p className="mt-1 text-sm text-muted italic">"{e.note}"</p>}
              <div className="mt-2 space-y-1">
                {e.sets.map((x) => (
                  <div key={x.id} className="flex items-center text-sm py-1">
                    <span className={cn('w-8 font-bold', x.type === 'warmup' ? 'text-amber-400' : x.type === 'drop' ? 'text-sky-400' : x.type === 'failure' ? 'text-red-500' : 'text-muted')}>{x.type === 'working' ? ++n : x.type === 'warmup' ? 'U' : x.type === 'drop' ? 'D' : 'F'}</span>
                    <span className="flex-1 font-semibold tabular-nums">{x.weight ? fmtW(x.weight, unit) : t('Kroppsvikt', 'Bodyweight')} × {x.reps}</span>
                    {x.rpe && <span className="text-muted text-xs">RPE {String(x.rpe).replace('.', ',')}</span>}
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button icon={<Repeat size={18} />} onClick={repeat}>{t('Kör igen', 'Repeat')}</Button>
        <Button variant="secondary" icon={<Share2 size={18} />} onClick={() => nav('/finish/' + w.id)}>{t('Sammanfattning', 'Summary')}</Button>
      </div>
      <Button className="mt-2" variant="danger" block icon={<Trash2 size={18} />} onClick={() => setDel(true)}>{t('Ta bort pass', 'Delete workout')}</Button>
      <Confirm open={del} onClose={() => setDel(false)} danger title={t('Ta bort passet?', 'Delete workout?')} body={t('Det går inte att ångra.', 'This cannot be undone.')} confirm={t('Ta bort', 'Delete')} cancel={t('Avbryt', 'Cancel')} onConfirm={() => { A.deleteWorkout(w.id); toast(t('Pass borttaget', 'Workout deleted'), 'info'); back('/history'); }} />
    </div>
  );
}
