import { Calendar, Clock, Gauge, Play, Plus, Target } from 'lucide-react';
import { useApp } from '../lib/store';
import { useT, exName } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Card, Empty, IconButton, toast } from '../components/ui';
import { PROGRAMS } from '../data/programs';
import { getExercise, unsplash, fmtTimer } from '../lib/utils';
import * as A from '../lib/actions';
import { ChevronLeft } from 'lucide-react';

export default function ProgramDetail({ id }: { id: string }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const p = PROGRAMS.find((x) => x.id === id);
  if (!p) return <Empty icon={<Calendar size={26} />} title={t('Programmet hittades inte', 'Program not found')} body="" action={<Button onClick={() => nav('/routines', true)}>{t('Tillbaka', 'Back')}</Button>} />;
  const name = lang === 'sv' ? p.sv : p.en;
  const save = () => {
    const extra = p.days_.length;
    if (!s.pro.active && s.routines.length + extra > 5) { toast(t('Rutingränsen nås – uppgradera för obegränsat', 'Routine limit reached – upgrade for unlimited'), 'info'); nav('/paywall'); return; }
    A.saveProgram(name, p.days_, lang);
    toast(t(`${name} sparat i Mina rutiner`, `${name} saved to My routines`));
    nav('/routines');
  };
  const startDay = (i: number) => {
    if (s.active) { nav('/workout'); return; }
    const d = p.days_[i];
    A.startWorkout({ id: '', name: lang === 'sv' ? d.sv : d.en, folderId: null, items: d.items, createdAt: Date.now() });
    nav('/workout');
  };
  return (
    <div className="-mx-4">
      <div className="relative h-72">
        <img src={unsplash(p.image, 1000)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-black/30" />
        <div className="absolute top-0 inset-x-0 pt-safe px-4"><IconButton label={t('Tillbaka', 'Back')} className="mt-2 !bg-black/40 !text-white backdrop-blur" onClick={() => back('/routines')}><ChevronLeft size={22} /></IconButton></div>
        <div className="absolute bottom-0 px-4 pb-2">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">{t('Program', 'Program')}</p>
          <h1 className="text-4xl font-black tracking-tight">{name}</h1>
        </div>
      </div>
      <div className="px-4">
        <p className="mt-2 text-[15px] text-fg/80 leading-relaxed">{lang === 'sv' ? p.descSv : p.descEn}</p>
        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          {[
            [<Calendar size={17} key="a" />, `${p.days}`, t('dagar/v', 'days/wk')],
            [<Clock size={17} key="b" />, `${p.weeks}`, t('veckor', 'weeks')],
            [<Gauge size={17} key="c" />, { beginner: t('Nybörj.', 'Beginner'), intermediate: t('Medel', 'Interm.'), advanced: t('Avanc.', 'Adv.') }[p.level], t('nivå', 'level')],
            [<Target size={17} key="d" />, { strength: t('Styrka', 'Strength'), muscle: t('Muskler', 'Muscle'), fatloss: t('Fett', 'Fat loss'), fitness: t('Form', 'Fitness') }[p.goal], t('mål', 'goal')],
          ].map(([icon, v, l], i) => (
            <div key={i} className="rounded-2xl bg-fg/[0.05] py-3"><div className="text-accent grid place-items-center">{icon}</div><p className="mt-1 font-extrabold text-sm">{v}</p><p className="text-[11px] text-muted">{l}</p></div>
          ))}
        </div>
        {p.days > p.days_.length && <p className="mt-3 text-xs text-muted">{t(`Kör passen i ordning och upprepa – totalt ${p.days} pass per vecka.`, `Rotate through the days – ${p.days} sessions per week in total.`)}</p>}
        <Button className="mt-5" block size="lg" icon={<Plus size={20} />} onClick={save}>{t('Spara i mina rutiner', 'Save to my routines')}</Button>
        <div className="mt-6 space-y-3">
          {p.days_.map((d, i) => (
            <Card key={i}>
              <div className="flex items-center justify-between">
                <div><p className="text-xs font-bold uppercase tracking-wider text-muted">{t('Dag', 'Day')} {i + 1}</p><h3 className="text-lg font-extrabold">{lang === 'sv' ? d.sv : d.en}</h3></div>
                <Button size="sm" variant="secondary" icon={<Play size={15} />} onClick={() => startDay(i)}>{t('Starta', 'Start')}</Button>
              </div>
              <ul className="mt-3 space-y-1.5">
                {d.items.map((it, j) => (
                  <li key={j} className="flex items-center justify-between text-sm">
                    <span className="truncate pr-3">{exName(getExercise(it.exerciseId), lang)}</span>
                    <span className="text-muted tabular-nums shrink-0">{it.sets} × {it.reps} · {fmtTimer(it.restSec)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
