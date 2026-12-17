import { Search, Star, Plus, SlidersHorizontal, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName, muscleName, equipName } from '../lib/i18n';
import { nav, useRoute } from '../lib/router';
import { Button, Chip, Empty, Field, Header, Input, Segmented, Sheet, toast } from '../components/ui';
import { MUSCLES, EQUIP } from '../data/exercises';

const MUSCLE_ABBR: Record<Muscle, string> = { chest: 'BR', shoulders: 'AX', biceps: 'BI', triceps: 'TR', forearms: 'UA', abs: 'MA', obliques: 'SM', quads: 'FL', hamstrings: 'BL', glutes: 'SÄ', calves: 'VA', traps: 'KA', lats: 'LA', upperback: 'ÖR', lowerback: 'LR', adductors: 'AD', fullbody: 'HK', cardio: 'KO' };
import { useExerciseList } from '../components/ExercisePicker';
import { addCustomExercise, toggleFavorite } from '../lib/actions';
import { cn } from '../lib/utils';
import type { Equip, Muscle, Pattern } from '../lib/types';

export default function Exercises() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const all = useExerciseList();
  const { query } = useRoute();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | 'all'>('all');
  const [equip, setEquip] = useState<Equip | 'all'>('all');
  const [view, setView] = useState<'all' | 'fav' | 'custom'>('all');
  const [filters, setFilters] = useState(false);
  const [create, setCreate] = useState(query.get('new') === '1');
  const [limit, setLimit] = useState(60);
  useEffect(() => setLimit(60), [q, muscle, equip, view]);

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return all.filter((e) =>
      (view === 'all' || (view === 'fav' ? s.favorites.includes(e.id) : e.custom)) &&
      (muscle === 'all' || e.primary === muscle || e.secondary.includes(muscle)) &&
      (equip === 'all' || e.equipment === equip) &&
      (!qq || e.sv.toLowerCase().includes(qq) || e.en.toLowerCase().includes(qq))
    );
  }, [all, q, muscle, equip, view, s.favorites]);

  return (
    <div>
      <Header title={t('Övningar', 'Exercises')} subtitle={`${all.length} ${t('övningar', 'exercises')}`} right={<Button size="sm" icon={<Plus size={16} />} onClick={() => setCreate(true)}>{t('Egen', 'Custom')}</Button>} />
      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <Input placeholder={t('Sök övning…', 'Search exercise…')} value={q} onChange={(e) => setQ(e.target.value)} className="pl-11 pr-14" aria-label={t('Sök övning', 'Search exercise')} />
        <button onClick={() => setFilters(true)} className={cn('absolute right-1.5 top-1.5 h-9 w-11 rounded-xl grid place-items-center', equip !== 'all' ? 'bg-accent text-white' : 'bg-fg/[0.07]')} aria-label={t('Filter', 'Filters')}><SlidersHorizontal size={17} /></button>
      </div>
      <Segmented className="mt-3" value={view} onChange={setView} options={[{ value: 'all', label: t('Alla', 'All') }, { value: 'fav', label: '★ ' + t('Favoriter', 'Favourites') }, { value: 'custom', label: t('Egna', 'Custom') }]} />
      <div className="mt-3 -mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar">
        <Chip active={muscle === 'all'} onClick={() => setMuscle('all')}>{t('Alla muskler', 'All muscles')}</Chip>
        {(Object.keys(MUSCLES) as Muscle[]).map((m) => <Chip key={m} active={muscle === m} onClick={() => setMuscle(m)}>{muscleName(m, lang)}</Chip>)}
      </div>

      {list.length === 0 ? (
        <Empty icon={<Search size={26} />} title={view === 'custom' ? t('Inga egna övningar än', 'No custom exercises yet') : view === 'fav' ? t('Inga favoriter än', 'No favourites yet') : t('Inga träffar', 'No results')}
          body={view === 'fav' ? t('Tryck på stjärnan vid en övning för att spara den här.', 'Tap the star on any exercise to save it here.') : t('Skapa en egen övning med valfri muskelgrupp och utrustning.', 'Create your own exercise with any muscle group and equipment.')}
          action={<Button icon={<Plus size={18} />} onClick={() => setCreate(true)}>{t('Skapa övning', 'Create exercise')}</Button>} />
      ) : (
        <ul className="mt-3 glass rounded-3xl divide-y divide-line overflow-hidden">
          {list.slice(0, limit).map((e) => (
            <li key={e.id} className="flex items-center">
              <button className="flex-1 flex items-center gap-3 p-3 pl-4 text-left min-h-[60px] min-w-0" onClick={() => nav('/exercise/' + e.id)}>
                <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-accent/20 to-accent/5 text-accent grid place-items-center text-[11px] font-black shrink-0">{MUSCLE_ABBR[e.primary]}</div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug line-clamp-2">{exName(e, lang)}</p>
                  <p className="text-xs text-muted truncate">{muscleName(e.primary, lang)} · {equipName(e.equipment, lang)}{e.custom ? ' · ' + t('Egen', 'Custom') : ''}</p>
                </div>
                <ChevronRight size={16} className="text-muted shrink-0" />
              </button>
              <button onClick={() => toggleFavorite(e.id)} className="h-12 w-12 grid place-items-center shrink-0" aria-label={t('Favorit', 'Favourite')} aria-pressed={s.favorites.includes(e.id)}>
                <Star size={19} className={s.favorites.includes(e.id) ? 'text-amber-400' : 'text-muted/50'} fill={s.favorites.includes(e.id) ? 'currentColor' : 'none'} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length > limit && <Button variant="secondary" block className="mt-3" onClick={() => setLimit((l) => l + 80)}>{t(`Visa fler (${list.length - limit} kvar)`, `Show more (${list.length - limit} left)`)}</Button>}

      <Sheet open={filters} onClose={() => setFilters(false)} title={t('Utrustning', 'Equipment')}>
        <div className="flex flex-wrap gap-2">
          <Chip active={equip === 'all'} onClick={() => setEquip('all')}>{t('All utrustning', 'All equipment')}</Chip>
          {(Object.keys(EQUIP) as Equip[]).map((k) => <Chip key={k} active={equip === k} onClick={() => setEquip(k)}>{equipName(k, lang)}</Chip>)}
        </div>
        <Button className="mt-5" block onClick={() => setFilters(false)}>{t(`Visa ${list.length} övningar`, `Show ${list.length} exercises`)}</Button>
      </Sheet>
      <CreateExercise open={create} onClose={() => setCreate(false)} />
    </div>
  );
}

const PATTERNS: { v: Pattern; sv: string; en: string }[] = [
  { v: 'push_h', sv: 'Press (horisontell)', en: 'Press (horizontal)' }, { v: 'push_v', sv: 'Press (vertikal)', en: 'Press (vertical)' }, { v: 'pull_h', sv: 'Rodd', en: 'Row' },
  { v: 'pull_v', sv: 'Drag (vertikalt)', en: 'Pull (vertical)' }, { v: 'squat', sv: 'Knäböj', en: 'Squat' }, { v: 'hinge', sv: 'Höftfällning', en: 'Hinge' }, { v: 'lunge', sv: 'Utfall', en: 'Lunge' },
  { v: 'curl', sv: 'Curl', en: 'Curl' }, { v: 'tri', sv: 'Tricepsextension', en: 'Triceps extension' }, { v: 'raise', sv: 'Lyft', en: 'Raise' }, { v: 'fly', sv: 'Flyes', en: 'Fly' },
  { v: 'core', sv: 'Bål', en: 'Core' }, { v: 'cardio', sv: 'Kondition', en: 'Cardio' },
];

export function CreateExercise({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const [name, setName] = useState('');
  const [primary, setPrimary] = useState<Muscle>('chest');
  const [equip, setEquip] = useState<Equip>('d');
  const [pattern, setPattern] = useState<Pattern>('push_h');
  const [touched, setTouched] = useState(false);
  const err = name.trim().length < 2 ? t('Namnet måste vara minst 2 tecken', 'Name must be at least 2 characters') : null;
  const save = () => {
    setTouched(true);
    if (err) return;
    const id = addCustomExercise({ sv: name.trim(), en: name.trim(), primary, secondary: [], equipment: equip, pattern });
    toast(t('Övning skapad', 'Exercise created'));
    setName(''); setTouched(false); onClose();
    nav('/exercise/' + id);
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('Ny övning', 'New exercise')}>
      <div className="space-y-4">
        <Field label={t('Namn', 'Name')} error={touched ? err : null}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('t.ex. Landmine-rodd', 'e.g. Landmine row')} maxLength={50} /></Field>
        <div><p className="mb-1.5 text-[13px] font-semibold text-muted">{t('Primär muskel', 'Primary muscle')}</p>
          <div className="flex flex-wrap gap-2">{(Object.keys(MUSCLES) as Muscle[]).map((m) => <Chip key={m} active={primary === m} onClick={() => setPrimary(m)}>{muscleName(m, lang)}</Chip>)}</div></div>
        <div><p className="mb-1.5 text-[13px] font-semibold text-muted">{t('Utrustning', 'Equipment')}</p>
          <div className="flex flex-wrap gap-2">{(Object.keys(EQUIP) as Equip[]).map((k) => <Chip key={k} active={equip === k} onClick={() => setEquip(k)}>{equipName(k, lang)}</Chip>)}</div></div>
        <div><p className="mb-1.5 text-[13px] font-semibold text-muted">{t('Rörelsetyp', 'Movement')}</p>
          <div className="flex flex-wrap gap-2">{PATTERNS.map((p) => <Chip key={p.v} active={pattern === p.v} onClick={() => setPattern(p.v)}>{p[lang]}</Chip>)}</div></div>
        <Button block size="lg" onClick={save}>{t('Skapa övning', 'Create exercise')}</Button>
      </div>
    </Sheet>
  );
}
