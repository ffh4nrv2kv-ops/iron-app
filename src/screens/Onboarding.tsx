import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, Dumbbell, Flame, HeartPulse, Trophy, Check } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Input, toast } from '../components/ui';
import { cn, fmtNum, unsplash } from '../lib/utils';
import type { Goal, Level } from '../lib/types';
import * as A from '../lib/actions';
import { generateProgram } from '../data/programs';
import { targets } from '../lib/plan';
import { update } from '../lib/store';

export const EQUIP_OPTIONS = [
  { v: 'full', sv: 'Fullt gym', en: 'Full gym', emoji: '🏢' },
  { v: 'b', sv: 'Skivstång', en: 'Barbell', emoji: '🏋️' },
  { v: 'd', sv: 'Hantlar', en: 'Dumbbells', emoji: '💪' },
  { v: 'c', sv: 'Kabelmaskin', en: 'Cables', emoji: '🔗' },
  { v: 'm', sv: 'Maskiner', en: 'Machines', emoji: '⚙️' },
  { v: 'k', sv: 'Kettlebell', en: 'Kettlebell', emoji: '🔔' },
  { v: 'r', sv: 'Gummiband', en: 'Bands', emoji: '🎗️' },
  { v: 'w', sv: 'Bara kroppsvikt', en: 'Bodyweight only', emoji: '🤸' },
];

export default function Onboarding() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState(s.profile.name);
  const [goal, setGoal] = useState<Goal>(s.profile.goal);
  const [level, setLevel] = useState<Level>(s.profile.level);
  const [days, setDays] = useState(s.profile.daysPerWeek);
  const [equip, setEquip] = useState<string[]>(s.profile.equipment);
  const [weight, setWeight] = useState(String(s.profile.weight || ''));
  const [height, setHeight] = useState(String(s.profile.height || ''));
  const [accepted, setAccepted] = useState(Boolean(s.profile.termsAcceptedAt));
  const wv = parseFloat(weight.replace(',', '.'));
  const hv = parseFloat(height.replace(',', '.'));
  const bodyErr = !(wv >= 30 && wv <= 300) ? t('Ange en vikt mellan 30 och 300 kg', 'Enter a weight between 30 and 300 kg') : !(hv >= 120 && hv <= 230) ? t('Ange en längd mellan 120 och 230 cm', 'Enter a height between 120 and 230 cm') : null;
  const steps = 5;
  const go = (d: number) => { setDir(d); setStep((x) => x + d); };
  const canNext = [goal, level, days, equip.length > 0, !bodyErr && accepted][step];

  const finish = () => {
    A.updateProfile({ name: name.trim() || s.profile.name || 'Atlet', goal, level, daysPerWeek: days, equipment: equip, weight: wv, height: hv, onboarded: true, termsAcceptedAt: s.profile.termsAcceptedAt || Date.now() });
    A.addBodyEntry({ date: new Date().toISOString().slice(0, 10), weight: wv });
    const prog = generateProgram({ goal, level, days, equipment: equip });
    const goalName = { strength: t('Styrka', 'Strength'), muscle: t('Muskelbygge', 'Muscle'), fatloss: t('Fettförbränning', 'Fat loss'), fitness: t('Kondition', 'Fitness') }[goal];
    A.saveProgram(t(`Mitt program – ${goalName}`, `My program – ${goalName}`), prog, lang);
    update({ welcomeDismissed: true });
    const tg = targets({ ...s.profile, goal, weight: wv });
    toast(t(`Klart! Mål: ${tg.kcal} kcal & ${tg.protein} g protein/dag`, `Done! Target: ${tg.kcal} kcal & ${tg.protein} g protein/day`));
    nav('/', true);
  };

  const Opt = ({ active, onClick, title, desc, icon }: { active: boolean; onClick: () => void; title: string; desc?: string; icon?: React.ReactNode }) => (
    <motion.button whileTap={{ scale: 0.97 }} onClick={onClick} aria-pressed={active}
      className={cn('w-full flex items-center gap-4 rounded-3xl p-4 text-left border-2 transition-colors min-h-[72px]', active ? 'border-accent bg-accent/10' : 'border-transparent bg-fg/[0.06]')}>
      {icon && <div className={cn('h-12 w-12 rounded-2xl grid place-items-center shrink-0', active ? 'bg-accent text-white' : 'bg-fg/[0.08]')}>{icon}</div>}
      <div className="flex-1"><p className="font-bold text-[17px]">{title}</p>{desc && <p className="text-sm text-muted">{desc}</p>}</div>
      <div className={cn('h-6 w-6 rounded-full border-2 grid place-items-center', active ? 'bg-accent border-accent text-white' : 'border-fg/25')}>{active && <Check size={14} strokeWidth={3} />}</div>
    </motion.button>
  );

  const screens = [
    <div key="0" className="space-y-3">
      <Opt active={goal === 'strength'} onClick={() => setGoal('strength')} icon={<Trophy size={22} />} title={t('Styrka', 'Strength')} desc={t('Lyft tyngre i baslyften', 'Lift heavier on the big lifts')} />
      <Opt active={goal === 'muscle'} onClick={() => setGoal('muscle')} icon={<Dumbbell size={22} />} title={t('Muskelbygge', 'Build muscle')} desc={t('Mer muskelmassa och definition', 'More size and definition')} />
      <Opt active={goal === 'fatloss'} onClick={() => setGoal('fatloss')} icon={<Flame size={22} />} title={t('Fettförbränning', 'Fat loss')} desc={t('Gå ner i fett, behåll muskler', 'Lose fat, keep muscle')} />
      <Opt active={goal === 'fitness'} onClick={() => setGoal('fitness')} icon={<HeartPulse size={22} />} title={t('Kondition & hälsa', 'Fitness & health')} desc={t('Må bra och orka mer', 'Feel good, do more')} />
    </div>,
    <div key="1" className="space-y-3">
      <Opt active={level === 'beginner'} onClick={() => setLevel('beginner')} title={t('Nybörjare', 'Beginner')} desc={t('Mindre än 1 år av regelbunden träning', 'Less than 1 year of consistent training')} />
      <Opt active={level === 'intermediate'} onClick={() => setLevel('intermediate')} title={t('Medel', 'Intermediate')} desc={t('1–3 år, kan tekniken i baslyften', '1–3 years, solid technique')} />
      <Opt active={level === 'advanced'} onClick={() => setLevel('advanced')} title={t('Avancerad', 'Advanced')} desc={t('3+ år, strukturerad programmering', '3+ years, structured programming')} />
    </div>,
    <div key="2">
      <div className="text-center">
        <motion.p key={days} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[120px] font-black leading-none tabular-nums text-gradient">{days}</motion.p>
        <p className="text-muted font-semibold">{t('pass per vecka', 'workouts per week')}</p>
      </div>
      <div className="mt-8 grid grid-cols-5 gap-2">
        {[2, 3, 4, 5, 6].map((d) => <button key={d} onClick={() => setDays(d)} aria-pressed={days === d} className={cn('h-16 rounded-2xl text-2xl font-black transition-colors', days === d ? 'bg-accent text-white shadow-glow' : 'bg-fg/[0.06]')}>{d}</button>)}
      </div>
      <p className="mt-4 text-center text-sm text-muted">{days <= 3 ? t('Helkroppspass rekommenderas', 'Full-body sessions recommended') : days === 4 ? t('Över/Under-split rekommenderas', 'Upper/Lower split recommended') : t('Push/Pull/Ben rekommenderas', 'Push/Pull/Legs recommended')}</p>
    </div>,
    <div key="3" className="grid grid-cols-2 gap-3">
      {EQUIP_OPTIONS.map((o) => {
        const on = equip.includes(o.v);
        return (
          <motion.button key={o.v} whileTap={{ scale: 0.95 }} aria-pressed={on} onClick={() => setEquip((x) => (o.v === 'full' ? ['full'] : on ? x.filter((y) => y !== o.v) : [...x.filter((y) => y !== 'full'), o.v]))}
            className={cn('rounded-3xl p-4 text-left border-2 transition-colors h-28 flex flex-col justify-between', on ? 'border-accent bg-accent/10' : 'border-transparent bg-fg/[0.06]')}>
            <span className="text-3xl">{o.emoji}</span><span className="font-bold">{o[lang]}</span>
          </motion.button>
        );
      })}
    </div>,
    <div key="4" className="space-y-5">
      <label className="block"><span className="text-sm font-semibold text-muted">{t('Vad heter du?', "What's your name?")}</span><Input className="mt-1.5" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Förnamn', 'First name')} maxLength={30} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block"><span className="text-sm font-semibold text-muted">{t('Kroppsvikt (kg)', 'Body weight (kg)')}</span><Input className="mt-1.5 text-3xl font-black h-16 tabular-nums" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
        <label className="block"><span className="text-sm font-semibold text-muted">{t('Längd (cm)', 'Height (cm)')}</span><Input className="mt-1.5 text-3xl font-black h-16 tabular-nums" inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} /></label>
      </div>
      {bodyErr ? <p className="text-sm text-red-500" role="alert">{bodyErr}</p> : (
        <div className="rounded-3xl bg-gradient-to-br from-accent/20 to-transparent border border-accent/20 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">{t('Dina dagliga mål', 'Your daily targets')}</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{targets({ ...s.profile, goal, weight: wv }).kcal.toLocaleString('sv-SE')} kcal · {targets({ ...s.profile, goal, weight: wv }).protein} g {t('protein', 'protein')}</p>
          <p className="text-xs text-muted">BMI {fmtNum(wv / ((hv / 100) ** 2), 1)}</p>
        </div>
      )}
    </div>,
  ];
  const titles = [
    [t('Vad är ditt mål?', "What's your goal?"), t('Vi anpassar program, kost och mål efter detta.', "We'll tailor programs, nutrition and targets.")],
    [t('Hur erfaren är du?', 'How experienced are you?'), t('Det styr volym och progression.', 'This sets volume and progression.')],
    [t('Hur ofta vill du träna?', 'How often will you train?'), t('Var realistisk – kontinuitet slår allt.', 'Be realistic – consistency wins.')],
    [t('Vilken utrustning har du?', 'What equipment do you have?'), t('Välj allt som gäller.', 'Select all that apply.')],
    [t('Lite om dig', 'A bit about you'), t('Används för kalori- och proteinmål.', 'Used for calorie and protein targets.')],
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col pt-safe-2">
      <div className="flex items-center gap-3 h-14">
        <button className="h-11 w-11 grid place-items-center rounded-2xl bg-fg/[0.06]" aria-label={t('Tillbaka', 'Back')} onClick={() => (step === 0 ? back('/') : go(-1))}><ChevronLeft size={22} /></button>
        <div className="flex-1 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={steps} aria-valuenow={step + 1}>
          {Array.from({ length: steps }, (_, i) => <div key={i} className="h-1.5 flex-1 rounded-full bg-fg/10 overflow-hidden"><motion.div className="h-full bg-accent" initial={false} animate={{ width: i <= step ? '100%' : '0%' }} /></div>)}
        </div>
        <span className="text-sm font-bold text-muted tabular-nums w-10 text-right">{step + 1}/{steps}</span>
      </div>
      {step === 0 && <div className="relative mt-3 h-28 rounded-3xl overflow-hidden"><img src={unsplash('1526506118085-60ce8714f8c5', 900)} alt="" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent" /><p className="absolute left-5 top-1/2 -translate-y-1/2 text-white text-2xl font-black">{t('Låt oss bygga\nditt IRON', "Let's build\nyour IRON").split('\n').map((l, i) => <span key={i} className="block">{l}</span>)}</p></div>}
      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={step} custom={dir} initial={{ x: dir * 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -dir * 60, opacity: 0 }} transition={{ duration: 0.25 }} className="flex-1 mt-6">
          <h1 className="text-3xl font-black tracking-tight">{titles[step][0]}</h1>
          <p className="mt-1 text-muted">{titles[step][1]}</p>
          <div className="mt-6">{screens[step]}</div>
        </motion.div>
      </AnimatePresence>
      <div className="sticky bottom-0 py-4 bg-gradient-to-t from-bg via-bg to-transparent">
        <Button block size="xl" disabled={!canNext} onClick={() => (step === steps - 1 ? finish() : go(1))}>{step === steps - 1 ? t('Skapa mitt program', 'Create my program') : t('Fortsätt', 'Continue')}</Button>
      </div>
    </div>
  );
}
