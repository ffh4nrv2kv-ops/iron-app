import { motion } from 'framer-motion';
import { Wand2, RefreshCw, Save, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Card, Chip, Header, ProLock, toast } from '../components/ui';
import { generateProgram, type ProgramDay } from '../data/programs';
import { getExercise, fmtTimer } from '../lib/utils';
import type { Goal, Level } from '../lib/types';
import * as A from '../lib/actions';
import { EQUIP_OPTIONS } from './Onboarding';

export default function Generator() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const [goal, setGoal] = useState<Goal>(s.profile.goal);
  const [level, setLevel] = useState<Level>(s.profile.level);
  const [days, setDays] = useState(Math.min(6, Math.max(2, s.profile.daysPerWeek)));
  const [equip, setEquip] = useState<string[]>(s.profile.equipment.length ? s.profile.equipment : ['full']);
  const [result, setResult] = useState<ProgramDay[] | null>(null);
  const [loading, setLoading] = useState(false);
  const run = () => { setLoading(true); setTimeout(() => { setResult(generateProgram({ goal, level, days, equipment: equip })); setLoading(false); }, 700); };
  const toggleEq = (v: string) => setEquip((x) => (v === 'full' ? ['full'] : x.includes(v) ? x.filter((y) => y !== v).length ? x.filter((y) => y !== v) : ['w'] : [...x.filter((y) => y !== 'full'), v]));
  const goalName = { strength: t('Styrka', 'Strength'), muscle: t('Muskelbygge', 'Muscle'), fatloss: t('Fettförbränning', 'Fat loss'), fitness: t('Kondition', 'Fitness') };

  return (
    <div>
      <Header title={t('Programgenerator', 'Program generator')} subtitle="IRON Pro" large={false} onBack={() => back('/routines')} />
      <Card className="space-y-5">
        <Group label={t('Mål', 'Goal')}>{(Object.keys(goalName) as Goal[]).map((g) => <Chip key={g} active={goal === g} onClick={() => setGoal(g)}>{goalName[g]}</Chip>)}</Group>
        <Group label={t('Nivå', 'Level')}>{([['beginner', t('Nybörjare', 'Beginner')], ['intermediate', t('Medel', 'Intermediate')], ['advanced', t('Avancerad', 'Advanced')]] as [Level, string][]).map(([v, l]) => <Chip key={v} active={level === v} onClick={() => setLevel(v)}>{l}</Chip>)}</Group>
        <Group label={t('Dagar per vecka', 'Days per week')}>{[2, 3, 4, 5, 6].map((d) => <Chip key={d} active={days === d} onClick={() => setDays(d)} className="w-12">{d}</Chip>)}</Group>
        <Group label={t('Utrustning', 'Equipment')}>{EQUIP_OPTIONS.map((o) => <Chip key={o.v} active={equip.includes(o.v)} onClick={() => toggleEq(o.v)}>{o.emoji} {o[lang]}</Chip>)}</Group>
        <Button block size="lg" loading={loading} icon={<Wand2 size={20} />} onClick={run}>{result ? t('Generera igen', 'Regenerate') : t('Generera program', 'Generate program')}</Button>
      </Card>

      {result && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
          <div className="flex items-center gap-2 mb-3"><Sparkles className="text-accent" size={18} /><h2 className="text-lg font-bold">{t('Ditt program', 'Your program')} · {goalName[goal]} {days}×</h2></div>
          <ProLock locked={!s.pro.active} onUnlock={() => nav('/paywall')} label={t('Spara och kör ditt program med Pro', 'Save and run your program with Pro')}>
            <div className="space-y-3">
              {result.map((d, i) => (
                <Card key={i}>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted">{t('Dag', 'Day')} {i + 1}</p>
                  <h3 className="text-lg font-extrabold">{lang === 'sv' ? d.sv : d.en}</h3>
                  <ul className="mt-2 space-y-1.5">{d.items.map((it, j) => <li key={j} className="flex justify-between text-sm"><span className="truncate pr-2">{exName(getExercise(it.exerciseId), lang)}</span><span className="text-muted tabular-nums shrink-0">{it.sets} × {it.reps} · {fmtTimer(it.restSec)}</span></li>)}</ul>
                </Card>
              ))}
            </div>
          </ProLock>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" icon={<RefreshCw size={18} />} onClick={run}>{t('Ny variant', 'Shuffle')}</Button>
            <Button icon={<Save size={18} />} onClick={() => {
              if (!s.pro.active) { nav('/paywall'); return; }
              A.saveProgram(`IRON ${goalName[goal]} ${days}×`, result, lang); toast(t('Programmet sparat i Mina rutiner', 'Program saved to My routines')); nav('/routines');
            }}>{t('Spara program', 'Save program')}</Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="mb-2 text-[13px] font-semibold text-muted">{label}</p><div className="flex flex-wrap gap-2">{children}</div></div>;
}
