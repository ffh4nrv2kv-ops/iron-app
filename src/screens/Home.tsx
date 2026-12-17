import { motion } from 'framer-motion';
import { Bell, Flame, Play, Plus, Trophy, X, ChevronRight, Check, Users, Sparkles, Quote, RefreshCw, Utensils, Scale } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useApp, update } from '../lib/store';
import { useT, exName, QUOTES } from '../lib/i18n';
import { nav } from '../lib/router';
import { Avatar, Button, Card, Counter, Ring, Section, toast } from '../components/ui';
import { allPRs, finished, fmtW, fmtVol, getExercise, startOfWeek, streakDays, dateKey, unsplash, relTime, toUnit, fmtNum, cn, capFirst } from '../lib/utils';
import { nextRoutine, targets, volumeTarget, weekVolume } from '../lib/plan';
import { startWorkout, toggleSupplement } from '../lib/actions';
import { flushQueue } from '../lib/sync';
import { tick } from '../lib/audio';

const HERO = ['1534438327276-14e5300c3a48', '1517836357463-d25dfeac3438', '1581009146145-b5ef050c2e1e', '1594737625785-a6cbdabd333c'];

export default function Home() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const fin = useMemo(() => finished(s.workouts), [s.workouts]);
  const prs = useMemo(() => allPRs(s.workouts).slice(0, 8), [s.workouts]);
  const streak = streakDays(s.workouts);
  const vol = weekVolume(s);
  const target = volumeTarget(s);
  const weekCount = fin.filter((w) => w.startedAt >= startOfWeek(Date.now())).length;
  const next = nextRoutine(s);
  const unread = s.notifications.filter((n) => !n.read).length;
  const today = s.nutrition[dateKey()];
  const kcal = today?.entries.reduce((a, e) => a + e.kcal, 0) || 0;
  const protein = today?.entries.reduce((a, e) => a + e.protein, 0) || 0;
  const tg = targets(s.profile);
  const weights = s.body.filter((b) => b.weight).slice(-20).map((b) => ({ d: b.date, w: toUnit(b.weight!, unit) }));
  const wDelta = weights.length > 1 ? weights[weights.length - 1].w - weights[0].w : 0;
  const quote = QUOTES[new Date().getDate() % QUOTES.length];
  const h = new Date().getHours();
  const greet = h < 5 ? t('God natt', 'Good night') : h < 10 ? t('God morgon', 'Good morning') : h < 18 ? t('Hej', 'Hi') : t('God kväll', 'Good evening');
  const latestPost = s.feed.find((p) => p.userId !== 'me');
  const friend = s.friends.find((f) => f.id === latestPost?.userId);
  const hero = HERO[(next?.name.length || 0) % HERO.length];

  const start = (r = next) => {
    if (s.active) { nav('/workout'); return; }
    startWorkout(r);
    nav('/workout');
  };

  return (
    <PullToRefresh onRefresh={async () => { const r = await flushQueue(); toast(r.reason === 'offline' ? t('Offline – synkas senare', 'Offline – will sync later') : t('Allt är synkat', 'Everything is synced'), r.reason === 'offline' ? 'info' : 'ok'); }}>
      <header className="flex items-center gap-3 pt-safe-2 pb-2">
        <button onClick={() => nav('/profile')} aria-label={t('Profil', 'Profile')}><Avatar src={s.profile.avatar} name={s.profile.name || 'IRON'} size={44} /></button>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-muted">{capFirst(new Date().toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
          <h1 className="text-2xl font-extrabold tracking-tight truncate">{greet}{s.profile.name ? `, ${s.profile.name.split(' ')[0]}` : ''} 👋</h1>
        </div>
        <button onClick={() => nav('/notifications')} className="relative h-11 w-11 rounded-2xl bg-fg/[0.06] grid place-items-center" aria-label={t(`Notiser, ${unread} olästa`, `Notifications, ${unread} unread`)}>
          <Bell size={20} />
          {unread > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-accent text-[11px] font-bold text-white grid place-items-center">{unread}</span>}
        </button>
      </header>

      {!s.welcomeDismissed && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative mt-3 rounded-3xl p-5 overflow-hidden bg-gradient-to-br from-accent/25 via-accent/10 to-transparent border border-accent/25">
          <button onClick={() => update({ welcomeDismissed: true })} className="absolute right-3 top-3 h-9 w-9 grid place-items-center rounded-xl bg-fg/10" aria-label={t('Stäng', 'Close')}><X size={16} /></button>
          <Sparkles className="text-accent" size={22} />
          <h2 className="mt-2 text-lg font-extrabold pr-8">{t('Välkommen till IRON', 'Welcome to IRON')}</h2>
          <p className="mt-1 text-sm text-fg/75">{t('Du tittar på ett demokonto med 12 veckors PPL-historik. Anpassa appen efter dina mål på två minuter.', "You're viewing a demo account with 12 weeks of PPL history. Personalise IRON to your goals in two minutes.")}</p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={() => nav('/onboarding')}>{t('Anpassa IRON', 'Personalise')}</Button>
            <Button size="sm" variant="secondary" onClick={() => nav('/auth')}>{t('Logga in', 'Sign in')}</Button>
          </div>
        </motion.div>
      )}

      {/* Dagens pass */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="relative mt-4 overflow-hidden rounded-[28px] min-h-[230px] shadow-soft">
        <img src={unsplash(hero, 900)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/10" />
        <div className="relative p-5 pt-16 text-white">
          <p className="text-xs font-bold uppercase tracking-widest text-accent-300">{s.active ? t('Pågår just nu', 'In progress') : t('Dagens pass', "Today's workout")}</p>
          <h2 className="mt-1 text-3xl font-black tracking-tight">{s.active ? s.active.name : next?.name || t('Fritt pass', 'Free workout')}</h2>
          <p className="mt-1 text-sm text-white/75 line-clamp-1">
            {next && !s.active ? next.items.slice(0, 4).map((i) => exName(getExercise(i.exerciseId, s.customExercises), lang).replace(/ \(.*\)/, '')).join(' · ') : t('Lägg till övningar medan du tränar', 'Add exercises as you go')}
          </p>
          <div className="mt-5 flex gap-2">
            <Button size="lg" className="flex-1" icon={<Play size={20} fill="currentColor" />} onClick={() => start()}>{s.active ? t('Fortsätt pass', 'Resume workout') : t('Starta pass', 'Start workout')}</Button>
            {!s.active && <Button size="lg" variant="secondary" className="!bg-white/15 !text-white backdrop-blur" aria-label={t('Tomt pass', 'Empty workout')} icon={<Plus size={20} />} onClick={() => start(null)}>{t('Tomt', 'Empty')}</Button>}
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Card className="col-span-1 flex flex-col items-center !p-4" onClick={() => nav('/progress')}>
          <Ring value={vol / target} size={118} stroke={11}>
            <div>
              <p className="text-[22px] font-black leading-none tabular-nums"><Counter value={toUnit(vol, unit)} /></p>
              <p className="text-[10px] font-semibold text-muted mt-0.5">{t('av', 'of')} {Math.round(toUnit(target, unit)).toLocaleString('sv-SE')} {unit}</p>
            </div>
          </Ring>
          <p className="mt-2 text-sm font-bold">{t('Veckovolym', 'Weekly volume')}</p>
        </Card>
        <div className="grid gap-3">
          <Card className="!p-4" onClick={() => nav('/social?tab=badges')}>
            <div className="flex items-center gap-2 text-accent"><Flame size={20} fill="currentColor" /><span className="text-xs font-bold uppercase tracking-wider">Streak</span></div>
            <p className="mt-1 text-3xl font-black tabular-nums"><Counter value={streak} /> <span className="text-sm font-bold text-muted">{t('dagar', 'days')}</span></p>
          </Card>
          <Card className="!p-4" onClick={() => nav('/history')}>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{t('Denna vecka', 'This week')}</p>
            <div className="mt-1 flex items-end gap-1.5">
              <p className="text-3xl font-black tabular-nums">{weekCount}<span className="text-lg text-muted">/{s.profile.daysPerWeek}</span></p>
            </div>
            <div className="mt-2 flex gap-1">{Array.from({ length: s.profile.daysPerWeek }, (_, i) => <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < weekCount ? 'bg-accent' : 'bg-fg/10')} />)}</div>
          </Card>
        </div>
      </div>

      {/* Kost */}
      <Section title={t('Kost idag', 'Nutrition today')} action={<button className="text-sm font-semibold text-accent" onClick={() => nav('/nutrition')}>{t('Logga', 'Log')}</button>}>
        <Card className="flex items-center gap-4">
          <Ring value={protein / tg.protein} size={86} stroke={9}>
            <div><p className="text-lg font-black tabular-nums leading-none">{protein}</p><p className="text-[10px] text-muted font-semibold">/ {tg.protein} g</p></div>
          </Ring>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{t('Protein & kalorier', 'Protein & calories')}</p>
            <p className="mt-0.5 text-xl font-extrabold tabular-nums">{kcal.toLocaleString('sv-SE')} <span className="text-sm text-muted font-semibold">/ {tg.kcal.toLocaleString('sv-SE')} kcal</span></p>
            <div className="mt-2 h-2 rounded-full bg-fg/10 overflow-hidden"><motion.div className="h-full rounded-full bg-gradient-to-r from-accent-300 to-accent" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (kcal / tg.kcal) * 100)}%` }} transition={{ duration: 1 }} /></div>
            <button onClick={() => { tick(); toggleSupplement('creatine'); if (!today?.supplements.creatine) toast(t('Kreatin avbockat 💪', 'Creatine checked 💪')); }}
              className={cn('mt-3 inline-flex items-center gap-2 h-10 px-3 rounded-xl text-sm font-semibold transition-colors', today?.supplements.creatine ? 'bg-emerald-500/15 text-emerald-500' : 'bg-fg/[0.07]')}>
              <span className={cn('h-5 w-5 rounded-full grid place-items-center border-2', today?.supplements.creatine ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-fg/30')}>{today?.supplements.creatine && <Check size={12} strokeWidth={3} />}</span>
              {t('Kreatin 5 g', 'Creatine 5 g')}
            </button>
          </div>
        </Card>
      </Section>

      {/* PR */}
      <Section title={t('Senaste rekord', 'Recent PRs')} action={<button className="text-sm font-semibold text-accent" onClick={() => nav('/progress?tab=prs')}>{t('Visa alla', 'See all')}</button>}>
        {prs.length ? (
          <div className="-mx-4 px-4 flex gap-3 overflow-x-auto no-scrollbar snap-x">
            {prs.map((p, i) => {
              const ex = getExercise(p.exerciseId, s.customExercises);
              return (
                <motion.button key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} onClick={() => nav('/exercise/' + p.exerciseId)}
                  className="snap-start glass rounded-3xl p-4 w-[160px] shrink-0 text-left">
                  <div className="h-9 w-9 rounded-xl bg-amber-400/15 text-amber-400 grid place-items-center"><Trophy size={18} /></div>
                  <p className="mt-3 text-sm font-semibold line-clamp-1">{exName(ex, lang).replace(/ \(.*\)/, '')}</p>
                  <p className="text-2xl font-black tabular-nums tracking-tight">{p.kind === 'reps' ? `${p.value} reps` : fmtW(p.kind === 'weight' ? p.value : p.set.w, unit)}</p>
                  <p className="text-xs text-muted">{p.kind === 'e1rm' ? `× ${p.set.r} · 1RM ${fmtW(p.value, unit, false)}` : p.kind === 'weight' ? `× ${p.set.r} reps` : t('kroppsvikt', 'bodyweight')} · {relTime(p.date, lang)}</p>
                </motion.button>
              );
            })}
          </div>
        ) : <Card><p className="text-sm text-muted">{t('Logga några pass så dyker dina rekord upp här.', 'Log a few workouts and your PRs show up here.')}</p></Card>}
      </Section>

      {/* Kroppsvikt */}
      <Section title={t('Kroppsvikt', 'Body weight')}>
        <Card onClick={() => nav('/body')} className="flex items-center gap-4">
          <div className="h-11 w-11 rounded-2xl bg-sky-500/15 text-sky-400 grid place-items-center shrink-0"><Scale size={20} /></div>
          <div className="shrink-0">
            <p className="text-2xl font-black tabular-nums">{weights.length ? fmtNum(weights[weights.length - 1].w, 1) : '–'} <span className="text-sm text-muted">{unit}</span></p>
            <p className={cn('text-xs font-semibold', wDelta >= 0 ? 'text-emerald-500' : 'text-sky-400')}>{wDelta >= 0 ? '+' : ''}{fmtNum(wDelta, 1)} {unit} · {t('8 veckor', '8 weeks')}</p>
          </div>
          <div className="flex-1 h-14">
            {weights.length > 1 && <Sparkline values={weights.map((x) => x.w)} />}
          </div>
          <ChevronRight size={18} className="text-muted" />
        </Card>
      </Section>

      {/* Socialt */}
      {latestPost && friend && (
        <Section title={t('Vänner', 'Friends')} action={<button className="text-sm font-semibold text-accent" onClick={() => nav('/social')}>{t('Flödet', 'Feed')}</button>}>
          <Card onClick={() => nav('/friend/' + friend.id)} className="flex items-center gap-3">
            <Avatar src={friend.avatar} name={friend.name} size={46} />
            <div className="flex-1 min-w-0">
              <p className="text-sm"><b>{friend.name.split(' ')[0]}</b> <span className="text-muted">{t('loggade', 'logged')}</span> <b>{latestPost.title}</b></p>
              <p className="text-xs text-muted">{fmtVol(latestPost.volume, unit)} · {latestPost.durationMin} min · {relTime(latestPost.date, lang)}</p>
            </div>
            <div className="flex -space-x-2"><Users size={18} className="text-muted" /></div>
          </Card>
        </Section>
      )}

      <div className="mt-7 grid grid-cols-2 gap-3">
        <Card onClick={() => nav('/nutrition')} className="!p-4"><Utensils className="text-accent" size={20} /><p className="mt-2 font-bold">{t('Kost & tillskott', 'Nutrition')}</p><p className="text-xs text-muted">{t('Mål, logg & påminnelser', 'Targets, log & reminders')}</p></Card>
        <Card onClick={() => nav('/social?tab=challenges')} className="!p-4"><Trophy className="text-amber-400" size={20} /><p className="mt-2 font-bold">{t('Utmaningar', 'Challenges')}</p><p className="text-xs text-muted">{t('Veckans mål & topplista', 'Weekly goals & leaderboard')}</p></Card>
      </div>

      <motion.figure initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-7 rounded-3xl p-5 bg-gradient-to-br from-fg/[0.06] to-transparent border border-line">
        <Quote className="text-accent" size={22} />
        <blockquote className="mt-2 text-lg font-bold leading-snug">{quote[lang]}</blockquote>
        <figcaption className="mt-2 text-xs font-semibold text-muted uppercase tracking-wider">{t('Dagens citat', 'Quote of the day')}</figcaption>
      </motion.figure>
    </PullToRefresh>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 34 - ((v - min) / span) * 28]);
  const line = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
  const area = line + ' L100 40 L0 40 Z';
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-full w-full overflow-visible" aria-hidden>
      <defs><linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.35" /><stop offset="100%" stopColor="#FF5A1F" stopOpacity="0" /></linearGradient></defs>
      <motion.path d={area} fill="url(#sparkFill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.3 }} />
      <motion.path d={line} fill="none" stroke="#FF5A1F" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: 'easeOut' }} />
    </svg>
  );
}

function PullToRefresh({ children, onRefresh }: { children: React.ReactNode; onRefresh: () => Promise<void> }) {
  const [pull, setPull] = useState(0);
  const [loading, setLoading] = useState(false);
  const startY = useRef<number | null>(null);
  return (
    <div
      onTouchStart={(e) => { if (window.scrollY <= 0) startY.current = e.touches[0].clientY; }}
      onTouchMove={(e) => { if (startY.current == null) return; const d = e.touches[0].clientY - startY.current; setPull(d > 0 ? Math.min(90, d * 0.5) : 0); }}
      onTouchEnd={async () => { if (pull > 60 && !loading) { setLoading(true); tick(); await onRefresh(); await new Promise((r) => setTimeout(r, 500)); setLoading(false); } setPull(0); startY.current = null; }}
    >
      <div className="flex justify-center overflow-hidden transition-[height] duration-200" style={{ height: loading ? 48 : pull }}>
        <RefreshCw size={22} className={cn('mt-3 text-accent', loading && 'animate-spin')} style={{ transform: `rotate(${pull * 4}deg)`, opacity: Math.min(1, pull / 60 + (loading ? 1 : 0)) }} />
      </div>
      {children}
    </div>
  );
}
