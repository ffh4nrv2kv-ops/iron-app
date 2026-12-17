import { motion } from 'framer-motion';
import { CalendarDays, ChevronRight, Clock, Dumbbell, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Empty, Header } from '../components/ui';
import { allPRs, finished, fmtDate, fmtMin, fmtVol, workoutSets, workoutVolume } from '../lib/utils';

export default function History() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const fin = useMemo(() => [...finished(s.workouts)].reverse(), [s.workouts]);
  const prCount = useMemo(() => { const m = new Map<string, number>(); allPRs(s.workouts).forEach((p) => m.set(p.workoutId, (m.get(p.workoutId) || 0) + 1)); return m; }, [s.workouts]);
  const groups = useMemo(() => {
    const g: { key: string; items: typeof fin }[] = [];
    fin.forEach((w) => { const key = fmtDate(w.startedAt, lang, { month: 'long', year: 'numeric' }); const last = g[g.length - 1]; if (last && last.key === key) last.items.push(w); else g.push({ key, items: [w] }); });
    return g;
  }, [fin, lang]);
  return (
    <div>
      <Header title={t('Historik', 'History')} subtitle={`${fin.length} ${t('pass', 'workouts')}`} onBack={() => back('/progress')} />
      {fin.length === 0 && <Empty icon={<CalendarDays size={26} />} title={t('Ingen historik än', 'No history yet')} body={t('Dina avslutade pass hamnar här.', 'Your finished workouts show up here.')} action={<Button onClick={() => nav('/routines')}>{t('Starta ett pass', 'Start a workout')}</Button>} />}
      {groups.map((g) => (
        <section key={g.key} className="mt-5">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted capitalize">{g.key} · {g.items.length}</h2>
          <div className="space-y-2.5">
            {g.items.map((w, i) => (
              <motion.button key={w.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.02 }} onClick={() => nav('/history/' + w.id)} className="w-full glass rounded-3xl p-4 flex items-center gap-3 text-left">
                <div className="h-12 w-12 rounded-2xl bg-fg/[0.06] grid place-items-center text-center shrink-0">
                  <div><p className="text-lg font-black leading-none tabular-nums">{new Date(w.startedAt).getDate()}</p><p className="text-[10px] uppercase font-bold text-muted">{fmtDate(w.startedAt, lang, { weekday: 'short' })}</p></div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate">{w.name} {prCount.get(w.id) ? <span className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-amber-400/15 text-amber-500 px-1.5 text-[11px] font-bold align-middle"><Trophy size={11} />{prCount.get(w.id)}</span> : null}</p>
                  <p className="text-xs text-muted flex items-center gap-2.5"><span className="inline-flex items-center gap-1"><Clock size={12} />{fmtMin((w.finishedAt || 0) - w.startedAt)}</span><span className="inline-flex items-center gap-1"><Dumbbell size={12} />{fmtVol(workoutVolume(w), s.settings.unit)}</span><span>{workoutSets(w)} set</span></p>
                </div>
                <ChevronRight size={18} className="text-muted" />
              </motion.button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
