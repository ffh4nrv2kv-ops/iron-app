import { motion } from 'framer-motion';
import { Trophy, ChevronDown, Scale, History as HistoryIcon, ChevronRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { useApp } from '../lib/store';
import { useT, exName, muscleName } from '../lib/i18n';
import { nav, useRoute } from '../lib/router';
import { Button, Card, Chip, Empty, Header, ProLock, Section, Segmented, Stat } from '../components/ui';
import { MuscleMap } from '../components/MuscleMap';
import { ExercisePicker } from '../components/ExercisePicker';
import { allPRs, cn, DAY, exerciseHistory, finished, fmtDate, fmtMin, fmtNum, fmtVol, fmtW, getExercise, muscleLoad, startOfDay, startOfMonth, startOfWeek, toUnit, workoutSets, workoutVolume, fmtBig } from '../lib/utils';
import type { Muscle } from '../lib/types';
import { MUSCLES } from '../data/exercises';

const tooltipStyle = { background: 'rgb(var(--card))', border: '1px solid rgb(var(--fg) / 0.1)', borderRadius: 14, color: 'rgb(var(--fg))' };

export default function Progress() {
  const s = useApp();
  const t = useT();
  const { query } = useRoute();
  const [tab, setTab] = useState<'overview' | 'prs' | 'muscles'>((query.get('tab') as 'prs') || 'overview');
  const qTab = query.get('tab');
  useEffect(() => { if (qTab === 'overview' || qTab === 'prs' || qTab === 'muscles') setTab(qTab); }, [qTab]);
  return (
    <div>
      <Header title={t('Framsteg', 'Progress')} right={<>
        <button onClick={() => nav('/history')} className="h-11 px-3 rounded-2xl bg-fg/[0.06] text-sm font-semibold inline-flex items-center gap-1.5"><HistoryIcon size={16} />{t('Historik', 'History')}</button>
        <button onClick={() => nav('/body')} className="h-11 w-11 rounded-2xl bg-fg/[0.06] grid place-items-center" aria-label={t('Kropp', 'Body')}><Scale size={18} /></button>
      </>} />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'overview', label: t('Översikt', 'Overview') }, { value: 'prs', label: t('Rekord', 'Records') }, { value: 'muscles', label: t('Muskler', 'Muscles') }]} />
      {s.workouts.length === 0 ? (
        <Empty icon={<Trophy size={26} />} title={t('Inga pass än', 'No workouts yet')} body={t('Logga ditt första pass så börjar vi rita dina framsteg.', 'Log your first workout and we start charting your progress.')} action={<Button onClick={() => nav('/routines')}>{t('Kom igång', 'Get started')}</Button>} />
      ) : tab === 'overview' ? <Overview /> : tab === 'prs' ? <PRBoard /> : <Muscles />}
    </div>
  );
}

function Overview() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const fin = useMemo(() => finished(s.workouts), [s.workouts]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    fin.forEach((w) => w.exercises.forEach((e) => m.set(e.exerciseId, (m.get(e.exerciseId) || 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [fin]);
  const [exId, setExId] = useState(counts[0] || 'bench-press_b');
  const [metric, setMetric] = useState<'e1rm' | 'maxWeight' | 'volume'>('e1rm');
  const [picker, setPicker] = useState(false);
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const hist = useMemo(() => exerciseHistory(s.workouts, exId), [s.workouts, exId]);
  const data = hist.map((h) => ({ d: fmtDate(h.date, lang), v: metric === 'volume' ? Math.round(toUnit(h.volume, unit)) : Math.round(toUnit(h[metric], unit) * 10) / 10 }));
  const first = data[0]?.v || 0, last = data[data.length - 1]?.v || 0;
  const change = first ? ((last - first) / first) * 100 : 0;

  // Rapporter
  const now = Date.now();
  const pStart = period === 'week' ? startOfWeek(now) : startOfMonth(now);
  const prevStart = period === 'week' ? pStart - 7 * DAY : startOfMonth(pStart - DAY);
  const inRange = (a: number, b: number) => fin.filter((w) => w.startedAt >= a && w.startedAt < b);
  const cur = inRange(pStart, now + DAY), prev = inRange(prevStart, pStart);
  const sum = (ws: typeof fin) => ({ n: ws.length, vol: ws.reduce((a, w) => a + workoutVolume(w), 0), sets: ws.reduce((a, w) => a + workoutSets(w), 0), dur: ws.reduce((a, w) => a + ((w.finishedAt || 0) - w.startedAt), 0) });
  const c = sum(cur), p = sum(prev);
  const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : 0);
  const prsInPeriod = allPRs(s.workouts).filter((x) => x.date >= pStart).length;

  const weekly = Array.from({ length: 12 }, (_, i) => {
    const st = startOfWeek(now) - (11 - i) * 7 * DAY;
    const ws = inRange(st, st + 7 * DAY);
    return { d: fmtDate(st, lang), v: Math.round(toUnit(ws.reduce((a, w) => a + workoutVolume(w), 0), unit)), cur: i === 11 };
  });

  return (
    <>
      <Section title={t('Övningsutveckling', 'Exercise progress')}>
        <button onClick={() => setPicker(true)} className="w-full flex items-center gap-2 h-12 px-4 rounded-2xl bg-fg/[0.06] font-semibold text-left">
          <Search size={16} className="text-muted" /><span className="flex-1 truncate">{exName(getExercise(exId, s.customExercises), lang)}</span><ChevronDown size={18} />
        </button>
        <div className="mt-2 -mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar">
          {counts.slice(0, 8).map((id) => <Chip key={id} active={id === exId} onClick={() => setExId(id)}>{exName(getExercise(id, s.customExercises), lang).replace(/ \(.*\)/, '')}</Chip>)}
        </div>
        <Segmented className="mt-3" value={metric} onChange={setMetric} options={[{ value: 'e1rm', label: t('Uppsk. 1RM', 'Est. 1RM') }, { value: 'maxWeight', label: t('Max vikt', 'Max weight') }, { value: 'volume', label: t('Volym', 'Volume') }]} />
        <Card className="mt-3 !p-4">
          {data.length ? <>
            <div className="flex items-end justify-between">
              <div><p className="text-4xl font-black tabular-nums">{fmtNum(last, 1)}<span className="text-base text-muted"> {unit}</span></p><p className="text-xs text-muted">{t('Senaste', 'Latest')}</p></div>
              <span className={cn('rounded-full px-2.5 py-1 text-sm font-bold', change >= 0 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-red-500/15 text-red-500')}>{change >= 0 ? '▲' : '▼'} {fmtNum(Math.abs(change), 1)} %</span>
            </div>
            <div className="h-56 mt-3 -ml-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ right: 8, top: 6 }}>
                  <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF5A1F" stopOpacity={0.5} /><stop offset="100%" stopColor="#FF5A1F" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="rgb(var(--fg) / 0.06)" />
                  <XAxis dataKey="d" tickLine={false} axisLine={false} minTickGap={28} />
                  <YAxis tickLine={false} axisLine={false} domain={['auto', 'auto']} width={44} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(vv) => { const v = Number(vv); return [`${fmtNum(v, 1)} ${unit}`, ''] as [string, string]; }} />
                  <Area type="monotone" dataKey="v" stroke="#FF5A1F" strokeWidth={3} fill="url(#pg)" activeDot={{ r: 6, fill: '#FF5A1F', stroke: '#fff', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </> : <p className="text-sm text-muted py-6 text-center">{t('Ingen data för övningen ännu.', 'No data for this exercise yet.')}</p>}
        </Card>
      </Section>

      <Section title={t('Träningskalender', 'Training calendar')}><CalendarHeatmap /></Section>

      <Section title={t('Rapport', 'Report')} action={<Segmented className="w-44" value={period} onChange={setPeriod} options={[{ value: 'week', label: t('Vecka', 'Week') }, { value: 'month', label: t('Månad', 'Month') }]} />}>
        <div className="grid grid-cols-2 gap-2">
          <Stat label={t('Pass', 'Workouts')} value={c.n} sub={<Delta v={delta(c.n, p.n)} t={t} />} />
          <Stat label={t('Volym', 'Volume')} value={fmtVol(c.vol, unit)} sub={<Delta v={delta(c.vol, p.vol)} t={t} />} />
          <Stat label="Set" value={c.sets} sub={<Delta v={delta(c.sets, p.sets)} t={t} />} />
          <Stat label={t('Tid', 'Time')} value={fmtMin(c.dur)} sub={<span>{prsInPeriod} PR</span>} />
        </div>
        <Card className="mt-3 !p-4">
          <p className="text-sm font-bold">{t('Veckovolym – 12 veckor', 'Weekly volume – 12 weeks')}</p>
          <div className="h-44 mt-2 -ml-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly}>
                <XAxis dataKey="d" tickLine={false} axisLine={false} minTickGap={20} />
                <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => fmtBig(v)} />
                <Tooltip cursor={{ fill: 'rgb(var(--fg) / 0.05)' }} contentStyle={tooltipStyle} formatter={(vv) => { const v = Number(vv); return [`${v.toLocaleString('sv-SE')} ${unit}`, t('Volym', 'Volume')] as [string, string]; }} />
                <Bar dataKey="v" radius={[8, 8, 4, 4]}>{weekly.map((w, i) => <Cell key={i} fill={w.cur ? '#FF5A1F' : 'rgba(255,90,31,0.4)'} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </Section>
      <ExercisePicker open={picker} onClose={() => setPicker(false)} multi={false} onPick={(ids) => ids[0] && setExId(ids[0])} />
    </>
  );
}

function Delta({ v, t }: { v: number; t: (a: string, b: string) => string }) {
  return <span className={v >= 0 ? 'text-emerald-500 font-semibold' : 'text-red-500 font-semibold'}>{v >= 0 ? '+' : ''}{v} % {t('mot förra', 'vs prev')}</span>;
}

function CalendarHeatmap() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const weeks = 18;
  const days = useMemo(() => {
    const m = new Map<number, number>();
    finished(s.workouts).forEach((w) => { const d = startOfDay(w.startedAt); m.set(d, (m.get(d) || 0) + workoutVolume(w)); });
    return m;
  }, [s.workouts]);
  const start = startOfWeek(Date.now()) - (weeks - 1) * 7 * DAY;
  const max = Math.max(1, ...days.values());
  const total = [...days.keys()].filter((d) => d >= start).length;
  const dl = lang === 'sv' ? ['M', 'T', 'O', 'T', 'F', 'L', 'S'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <Card className="!p-4">
      <div className="flex gap-[3px]">
        <div className="flex flex-col gap-[3px] pr-1">{dl.map((d, i) => <span key={i} className="h-[14px] text-[9px] leading-[14px] text-muted font-semibold">{i % 2 === 0 ? d : ''}</span>)}</div>
        {Array.from({ length: weeks }, (_, w) => (
          <div key={w} className="flex flex-col gap-[3px] flex-1">
            {Array.from({ length: 7 }, (_, d) => {
              const day = start + (w * 7 + d) * DAY;
              const v = days.get(day) || 0;
              const future = day > Date.now();
              return <motion.div key={d} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: (w * 7 + d) * 0.003 }}
                title={`${fmtDate(day, lang)}${v ? ' · ' + Math.round(v).toLocaleString('sv-SE') + ' kg' : ''}`}
                className={cn('h-[14px] rounded-[4px]', future ? 'bg-transparent' : v ? '' : 'bg-fg/[0.07]')} style={v ? { background: `rgba(255,90,31,${0.35 + (v / max) * 0.65})` } : undefined} />;
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span><b className="text-fg">{total}</b> {t(`pass senaste ${weeks} veckorna`, `workouts in the last ${weeks} weeks`)}</span>
        <span className="flex items-center gap-1">{t('Mindre', 'Less')} {[0.1, 0.4, 0.7, 1].map((a) => <i key={a} className="h-2.5 w-2.5 rounded-[3px] inline-block" style={{ background: `rgba(255,90,31,${a})` }} />)} {t('Mer', 'More')}</span>
      </div>
    </Card>
  );
}

function PRBoard() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const prs = useMemo(() => allPRs(s.workouts), [s.workouts]);
  const [open, setOpen] = useState<string | null>(null);
  const records = useMemo(() => {
    const ids = [...new Set(finished(s.workouts).flatMap((w) => w.exercises.map((e) => e.exerciseId)))];
    return ids.map((id) => {
      const h = exerciseHistory(s.workouts, id);
      const best = h.reduce((a, x) => (x.e1rm > a.e1rm ? x : a), h[0]);
      const maxW = h.reduce((a, x) => (x.maxWeight > a.maxWeight ? x : a), h[0]);
      return { id, best, maxW, events: prs.filter((p) => p.exerciseId === id) };
    }).filter((r) => r.best).sort((a, b) => b.best.e1rm - a.best.e1rm);
  }, [s.workouts, prs]);
  return (
    <>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label={t('Totalt PR', 'Total PRs')} value={prs.length} />
        <Stat label={t('Senaste 30 d', 'Last 30 d')} value={prs.filter((p) => p.date > Date.now() - 30 * DAY).length} />
        <Stat label={t('Övningar', 'Exercises')} value={records.length} />
      </div>
      <div className="mt-4 space-y-2.5">
        {records.map((r, i) => {
          const ex = getExercise(r.id, s.customExercises);
          const isOpen = open === r.id;
          return (
            <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }} className="glass rounded-3xl overflow-hidden">
              <button className="w-full flex items-center gap-3 p-4 text-left" onClick={() => setOpen(isOpen ? null : r.id)} aria-expanded={isOpen}>
                <div className={cn('h-11 w-11 rounded-2xl grid place-items-center shrink-0', i < 3 ? 'bg-amber-400/15 text-amber-400' : 'bg-fg/[0.06] text-muted')}><Trophy size={20} /></div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold leading-snug line-clamp-2">{exName(ex, lang)}</p>
                  <p className="text-xs text-muted">{r.best.bestSet.w ? `${fmtW(r.best.bestSet.w, unit)} × ${r.best.bestSet.r}` : `${r.best.bestSet.r} reps`} · {fmtDate(r.best.date, lang)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black tabular-nums">{r.best.e1rm ? fmtW(r.best.e1rm, unit, false) : r.best.bestSet.r}</p>
                  <p className="text-[10px] font-bold uppercase text-muted">{r.best.e1rm ? '1RM ' + unit : 'reps'}</p>
                </div>
                <ChevronDown size={18} className={cn('text-muted transition-transform', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <div className="px-4 pb-4">
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <Stat label={t('Tyngsta vikt', 'Heaviest')} value={fmtW(r.maxW.maxWeight, unit)} />
                    <Stat label={t('Bästa volym', 'Best volume')} value={fmtVol(Math.max(...exerciseHistory(s.workouts, r.id).map((h) => h.volume)), unit)} />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2">{t('PR-historik', 'PR history')}</p>
                  {r.events.length ? r.events.slice(0, 8).map((e, j) => (
                    <div key={j} className="flex justify-between text-sm py-1.5 border-b border-line last:border-0">
                      <span className="text-muted">{fmtDate(e.date, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      <span className="font-semibold tabular-nums">{e.kind === 'reps' ? `${e.value} reps` : e.kind === 'weight' ? `${fmtW(e.value, unit)} (+${fmtNum(toUnit(e.value - e.prev, unit), 1)})` : `1RM ${fmtW(e.value, unit)}`}</span>
                    </div>
                  )) : <p className="text-sm text-muted">{t('Första loggningen – rekord sätts när du slår den.', 'First log – PRs appear when you beat it.')}</p>}
                  <Button variant="secondary" size="sm" className="mt-3" onClick={() => nav('/exercise/' + r.id)}>{t('Visa övning', 'View exercise')} <ChevronRight size={15} /></Button>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </>
  );
}

function Muscles() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const [range, setRange] = useState<'7' | '30'>('7');
  const [sel, setSel] = useState<Muscle | null>(null);
  const since = Date.now() - Number(range) * DAY;
  const load = useMemo(() => muscleLoad(s.workouts, since, s.customExercises), [s.workouts, since, s.customExercises]);
  const targetSets = range === '7' ? 12 : 48;
  const norm = Object.fromEntries(Object.entries(load).map(([k, v]) => [k, Math.min(1, (v || 0) / targetSets)]));
  const list = (Object.keys(MUSCLES) as Muscle[]).filter((m) => !['fullbody', 'cardio'].includes(m)).map((m) => ({ m, v: load[m] || 0 })).sort((a, b) => b.v - a.v);
  const weakest = list.filter((x) => x.v < targetSets * 0.4).slice(0, 3);
  return (
    <ProLock locked={!s.pro.active} onUnlock={() => nav('/paywall')} label={t('Muskelkarta ingår i IRON Pro', 'Muscle heatmap is part of IRON Pro')}>
      <Segmented className="mt-4" value={range} onChange={setRange} options={[{ value: '7', label: t('7 dagar', '7 days') }, { value: '30', label: t('30 dagar', '30 days') }]} />
      <Card className="mt-3">
        <MuscleMap values={norm} onSelect={setSel} selected={sel} height={280} lang={lang} />
        {sel && <p className="mt-2 text-center text-sm"><b>{muscleName(sel, lang)}</b>: {fmtNum(load[sel] || 0, 1)} {t('set', 'sets')} <span className="text-muted">({t('mål', 'target')} ~{targetSets})</span></p>}
      </Card>
      {weakest.length > 0 && (
        <Card className="mt-3 !bg-amber-400/10 border-amber-400/20">
          <p className="text-sm font-bold text-amber-500">{t('Obalans upptäckt', 'Imbalance detected')}</p>
          <p className="text-sm text-fg/80">{t('Lite träning för', 'Undertrained')}: {weakest.map((w) => muscleName(w.m, lang)).join(', ')}.</p>
        </Card>
      )}
      <div className="mt-3 space-y-2">
        {list.map(({ m, v }) => (
          <button key={m} onClick={() => setSel(m)} className={cn('w-full flex items-center gap-3 rounded-2xl px-3 py-2.5', sel === m ? 'bg-accent/10' : 'bg-fg/[0.03]')}>
            <span className="w-[7.25rem] shrink-0 text-left text-[13px] font-semibold leading-tight">{muscleName(m, lang)}</span>
            <div className="flex-1 h-2.5 rounded-full bg-fg/10 overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, (v / targetSets) * 100)}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full bg-gradient-to-r from-accent-300 to-accent" /></div>
            <span className="w-10 text-right text-sm font-bold tabular-nums">{fmtNum(v, 0)}</span>
          </button>
        ))}
      </div>
    </ProLock>
  );
}
