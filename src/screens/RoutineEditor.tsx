import { ChevronDown, ChevronUp, Minus, Plus, Trash2, Play, Save } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName, muscleName } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Chip, Confirm, Empty, Field, Header, Input, toast } from '../components/ui';
import { ExercisePicker } from '../components/ExercisePicker';
import { fmtTimer, getExercise, uid } from '../lib/utils';
import * as A from '../lib/actions';
import type { Routine, RoutineItem } from '../lib/types';
import { FREE_ROUTINE_LIMIT } from './Routines';

export default function RoutineEditor({ id }: { id: string }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const existing = s.routines.find((r) => r.id === id);
  const [name, setName] = useState(existing?.name || '');
  const [folderId, setFolderId] = useState<string | null>(existing ? existing.folderId : s.folders[0]?.id ?? null);
  const [items, setItems] = useState<RoutineItem[]>(existing?.items || []);
  const [note, setNote] = useState(existing?.note || '');
  const [picker, setPicker] = useState(false);
  const [del, setDel] = useState(false);
  const [touched, setTouched] = useState(false);
  const nameErr = !name.trim() ? t('Ge rutinen ett namn', 'Give the routine a name') : null;
  const itemsErr = !items.length ? t('Lägg till minst en övning', 'Add at least one exercise') : null;
  const upd = (i: number, p: Partial<RoutineItem>) => setItems((x) => x.map((it, j) => (j === i ? { ...it, ...p } : it)));
  const mv = (i: number, d: number) => setItems((x) => { const a = [...x]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });

  const save = (): Routine | null => {
    setTouched(true);
    if (nameErr || itemsErr) { toast(nameErr || itemsErr || '', 'err'); return null; }
    if (!existing && !s.pro.active && s.routines.length >= FREE_ROUTINE_LIMIT) { nav('/paywall'); return null; }
    const r: Routine = { id: existing?.id || uid(), name: name.trim(), folderId, items, note: note.trim() || undefined, createdAt: existing?.createdAt || Date.now() };
    A.saveRoutine(r);
    toast(t('Rutin sparad', 'Routine saved'));
    return r;
  };

  return (
    <div>
      <Header title={existing ? t('Redigera rutin', 'Edit routine') : t('Ny rutin', 'New routine')} large={false} onBack={() => back('/routines')}
        right={<Button size="sm" icon={<Save size={16} />} onClick={() => { if (save()) back('/routines'); }}>{t('Spara', 'Save')}</Button>} />
      <div className="space-y-4">
        <Field label={t('Namn', 'Name')} error={touched ? nameErr : null}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('t.ex. Push A', 'e.g. Push A')} maxLength={40} /></Field>
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-muted">{t('Mapp', 'Folder')}</p>
          <div className="flex flex-wrap gap-2">
            {s.folders.map((f) => <Chip key={f.id} active={folderId === f.id} onClick={() => setFolderId(f.id)}>{f.name}</Chip>)}
            <Chip active={folderId === null} onClick={() => setFolderId(null)}>{t('Utan mapp', 'No folder')}</Chip>
          </div>
        </div>
        <Field label={t('Anteckning (valfri)', 'Note (optional)')}><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('t.ex. fokus på tempo', 'e.g. focus on tempo')} maxLength={120} /></Field>
      </div>

      <h2 className="mt-6 mb-2 font-bold">{t('Övningar', 'Exercises')} <span className="text-muted">· {items.length}</span></h2>
      {touched && itemsErr && <p className="text-sm text-red-500 mb-2" role="alert">{itemsErr}</p>}
      {items.length === 0 ? (
        <Empty icon={<Plus size={26} />} title={t('Inga övningar', 'No exercises')} body={t('Välj bland 300+ övningar.', 'Pick from 300+ exercises.')} action={<Button icon={<Plus size={18} />} onClick={() => setPicker(true)}>{t('Lägg till övningar', 'Add exercises')}</Button>} />
      ) : (
        <div className="space-y-3">
          {items.map((it, i) => {
            const ex = getExercise(it.exerciseId, s.customExercises);
            return (
              <div key={it.exerciseId + i} className="glass rounded-3xl p-4">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0"><p className="font-extrabold text-accent">{exName(ex, lang)}</p><p className="text-xs text-muted">{ex && muscleName(ex.primary, lang)}</p></div>
                  <button className="h-9 w-9 grid place-items-center rounded-xl bg-fg/[0.06] disabled:opacity-30" disabled={i === 0} onClick={() => mv(i, -1)} aria-label={t('Flytta upp', 'Move up')}><ChevronUp size={17} /></button>
                  <button className="h-9 w-9 grid place-items-center rounded-xl bg-fg/[0.06] disabled:opacity-30" disabled={i === items.length - 1} onClick={() => mv(i, 1)} aria-label={t('Flytta ner', 'Move down')}><ChevronDown size={17} /></button>
                  <button className="h-9 w-9 grid place-items-center rounded-xl bg-red-500/10 text-red-500" onClick={() => setItems((x) => x.filter((_, j) => j !== i))} aria-label={t('Ta bort', 'Remove')}><Trash2 size={16} /></button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Stepper label="Set" value={it.sets} onChange={(v) => upd(i, { sets: Math.max(1, Math.min(10, v)) })} />
                  <Stepper label="Reps" value={it.reps} onChange={(v) => upd(i, { reps: Math.max(1, Math.min(100, v)) })} />
                  <Stepper label={t('Vila', 'Rest')} value={it.restSec} display={fmtTimer(it.restSec)} step={15} onChange={(v) => upd(i, { restSec: Math.max(0, Math.min(600, v)) })} />
                </div>
              </div>
            );
          })}
          <Button variant="secondary" block size="lg" icon={<Plus size={18} />} onClick={() => setPicker(true)}>{t('Lägg till övningar', 'Add exercises')}</Button>
        </div>
      )}

      <div className="mt-6 grid gap-2">
        <Button size="lg" block icon={<Play size={18} fill="currentColor" />} onClick={() => { const r = save(); if (r) { if (s.active) { nav('/workout'); return; } A.startWorkout(r); nav('/workout', true); } }}>{t('Spara & starta', 'Save & start')}</Button>
        {existing && <Button variant="danger" block icon={<Trash2 size={18} />} onClick={() => setDel(true)}>{t('Ta bort rutin', 'Delete routine')}</Button>}
      </div>
      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={(ids) => setItems((x) => [...x, ...ids.map((eid) => ({ exerciseId: eid, sets: 3, reps: 10, restSec: s.settings.defaultRest }))])} />
      <Confirm open={del} onClose={() => setDel(false)} danger title={t('Ta bort rutinen?', 'Delete routine?')} confirm={t('Ta bort', 'Delete')} cancel={t('Avbryt', 'Cancel')} onConfirm={() => { if (existing) A.deleteRoutine(existing.id); back('/routines'); }} />
    </div>
  );
}

function Stepper({ label, value, onChange, step = 1, display }: { label: string; value: number; onChange: (v: number) => void; step?: number; display?: string }) {
  return (
    <div className="rounded-2xl bg-fg/[0.05] p-2 text-center">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <div className="flex items-center justify-between">
        <button className="h-9 w-9 grid place-items-center rounded-xl active:bg-fg/10" onClick={() => onChange(value - step)} aria-label={`${label} −`}><Minus size={15} /></button>
        <span className="text-lg font-black tabular-nums">{display ?? value}</span>
        <button className="h-9 w-9 grid place-items-center rounded-xl active:bg-fg/10" onClick={() => onChange(value + step)} aria-label={`${label} +`}><Plus size={15} /></button>
      </div>
    </div>
  );
}
