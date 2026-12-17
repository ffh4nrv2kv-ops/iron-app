import { Search, Check, Star, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName, muscleName } from '../lib/i18n';
import { EXERCISES, MUSCLES, EQUIP } from '../data/exercises';
import { Button, Chip, Input, Sheet } from './ui';
import { cn } from '../lib/utils';
import type { Muscle, Equip } from '../lib/types';
import { nav } from '../lib/router';

export function useExerciseList() {
  const s = useApp();
  return useMemo(() => [...s.customExercises, ...EXERCISES], [s.customExercises]);
}

export function ExercisePicker({ open, onClose, onPick, multi = true }: { open: boolean; onClose: () => void; onPick: (ids: string[]) => void; multi?: boolean }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const all = useExerciseList();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | 'all' | 'fav'>('all');
  const [sel, setSel] = useState<string[]>([]);
  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return all.filter((e) =>
      (muscle === 'all' || (muscle === 'fav' ? s.favorites.includes(e.id) : e.primary === muscle)) &&
      (!qq || e.sv.toLowerCase().includes(qq) || e.en.toLowerCase().includes(qq) || MUSCLES[e.primary].sv.toLowerCase().includes(qq))
    ).slice(0, 120);
  }, [all, q, muscle, s.favorites]);
  const done = () => { onPick(sel); setSel([]); setQ(''); onClose(); };
  return (
    <Sheet open={open} onClose={() => { setSel([]); onClose(); }} title={t('Lägg till övningar', 'Add exercises')} full>
      <div className="sticky top-0 z-10 bg-surface pb-3">
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <Input autoFocus={false} placeholder={t('Sök bland 300+ övningar', 'Search 300+ exercises')} value={q} onChange={(e) => setQ(e.target.value)} className="pl-11" aria-label={t('Sök', 'Search')} />
        </div>
        <div className="mt-3 -mx-5 px-5 flex gap-2 overflow-x-auto no-scrollbar">
          <Chip active={muscle === 'all'} onClick={() => setMuscle('all')}>{t('Alla', 'All')}</Chip>
          <Chip active={muscle === 'fav'} onClick={() => setMuscle('fav')}>★ {t('Favoriter', 'Favourites')}</Chip>
          {(Object.keys(MUSCLES) as Muscle[]).map((m) => <Chip key={m} active={muscle === m} onClick={() => setMuscle(m)}>{muscleName(m, lang)}</Chip>)}
        </div>
      </div>
      <ul className="divide-y divide-line">
        {list.map((e) => {
          const on = sel.includes(e.id);
          return (
            <li key={e.id}>
              <button className="w-full flex items-center gap-3 py-3 text-left min-h-[56px]" onClick={() => {
                if (!multi) { onPick([e.id]); onClose(); return; }
                setSel((x) => (on ? x.filter((i) => i !== e.id) : [...x, e.id]));
              }}>
                <div className={cn('h-10 w-10 rounded-xl grid place-items-center text-xs font-black shrink-0 transition-colors', on ? 'bg-accent text-white' : 'bg-fg/[0.07] text-muted')}>
                  {on ? <Check size={18} /> : EQUIP[e.equipment as Equip].sv.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{exName(e, lang)}</p>
                  <p className="text-xs text-muted">{muscleName(e.primary, lang)} · {EQUIP[e.equipment as Equip][lang]}{e.custom ? ' · ' + t('Egen', 'Custom') : ''}</p>
                </div>
                {s.favorites.includes(e.id) && <Star size={16} className="text-amber-400" fill="currentColor" />}
              </button>
            </li>
          );
        })}
      </ul>
      {!list.length && (
        <div className="py-10 text-center">
          <p className="font-semibold">{t('Inga övningar hittades', 'No exercises found')}</p>
          <Button className="mt-3" variant="secondary" size="sm" icon={<Plus size={16} />} onClick={() => { onClose(); nav('/exercises?new=1'); }}>{t('Skapa egen övning', 'Create custom exercise')}</Button>
        </div>
      )}
      {multi && sel.length > 0 && (
        <div className="sticky bottom-0 pt-3 pb-2 bg-gradient-to-t from-surface via-surface to-transparent">
          <Button block size="lg" onClick={done}>{t(`Lägg till ${sel.length} ${sel.length === 1 ? 'övning' : 'övningar'}`, `Add ${sel.length} exercise${sel.length === 1 ? '' : 's'}`)}</Button>
        </div>
      )}
    </Sheet>
  );
}
