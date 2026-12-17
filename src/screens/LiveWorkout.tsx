import { AnimatePresence, motion, useAnimation, type PanInfo } from 'framer-motion';
import { Check, ChevronDown, ChevronUp, Calculator, Disc3, Link2, MoreHorizontal, Plus, StickyNote, Timer, Trash2, X, Info, Sparkles, Minus, SkipForward, Pencil, Dumbbell } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Confetti, Confirm, Empty, IconButton, Input, Sheet, Segmented, toast, Field } from '../components/ui';
import { ExercisePicker } from '../components/ExercisePicker';
import { PlateCalculator, OneRMCalculator } from '../components/Tools';
import { cn, dispW, fmtDuration, fmtTimer, fmtW, fromUnit, getExercise, lastPerformance, suggestNext, workoutVolume, fmtVol, isCounted } from '../lib/utils';
import * as A from '../lib/actions';
import { beep, tick, unlockAudio, vibrate } from '../lib/audio';
import type { SetType, WExercise, WSet } from '../lib/types';

const TYPE_LABEL: Record<SetType, { sv: string; en: string; short: string; cls: string }> = {
  warmup: { sv: 'Uppvärmning', en: 'Warm-up', short: 'U', cls: 'text-amber-400 bg-amber-400/15' },
  working: { sv: 'Arbetsset', en: 'Working set', short: '', cls: 'text-fg bg-fg/[0.07]' },
  drop: { sv: 'Dropset', en: 'Drop set', short: 'D', cls: 'text-sky-400 bg-sky-400/15' },
  failure: { sv: 'Failure', en: 'Failure', short: 'F', cls: 'text-red-500 bg-red-500/15' },
};

export default function LiveWorkout() {
  const s = useApp();
  const t = useT();
  const w = s.active;
  const [now, setNow] = useState(Date.now());
  const [picker, setPicker] = useState(false);
  const [tools, setTools] = useState<null | 'plates' | '1rm'>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [rename, setRename] = useState(false);
  const [confetti, setConfetti] = useState(0);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  useEffect(() => { unlockAudio(); }, []);

  if (!w) {
    return (
      <div className="pt-safe-2">
        <Empty icon={<Dumbbell size={28} />} title={t('Inget pågående pass', 'No active workout')} body={t('Starta ett tomt pass eller välj en rutin för att börja logga.', 'Start an empty workout or pick a routine to begin logging.')}
          action={<div className="flex gap-2"><Button onClick={() => A.startWorkout(null)}>{t('Starta tomt pass', 'Start empty')}</Button><Button variant="secondary" onClick={() => nav('/routines', true)}>{t('Välj rutin', 'Choose routine')}</Button></div>} />
      </div>
    );
  }

  const vol = workoutVolume(w);
  const doneSets = w.exercises.reduce((a, e) => a + e.sets.filter(isCounted).length, 0);
  const pending = w.exercises.reduce((a, e) => a + e.sets.filter((x) => !x.done).length, 0);
  const finish = () => {
    if (!w.exercises.some((e) => e.sets.some((x) => x.done))) { toast(t('Bocka av minst ett set först', 'Complete at least one set first'), 'err'); return; }
    const id = A.finishWorkout();
    if (id) nav('/finish/' + id, true);
  };

  return (
    <div className="pb-40">
      <Confetti fire={confetti} />
      <header className="sticky top-0 z-30 -mx-4 px-4 pt-safe bg-bg/85 backdrop-blur-xl border-b border-line">
        <div className="flex items-center gap-2 h-14">
          <IconButton label={t('Minimera', 'Minimise')} onClick={() => back('/')}><ChevronDown size={22} /></IconButton>
          <button className="flex-1 min-w-0 text-left" onClick={() => setRename(true)}>
            <p className="text-xs font-semibold text-muted flex items-center gap-1">{t('Pågående pass', 'Active workout')} <Pencil size={11} /></p>
            <p className="font-extrabold truncate">{w.name}</p>
          </button>
          <IconButton label={t('Plattkalkylator', 'Plate calculator')} onClick={() => setTools('plates')}><Disc3 size={20} /></IconButton>
          <IconButton label={t('1RM-kalkylator', '1RM calculator')} onClick={() => setTools('1rm')}><Calculator size={20} /></IconButton>
          <Button size="sm" className="h-11 px-4" onClick={() => (pending > 0 ? setConfirmFinish(true) : finish())}>{t('Klar', 'Finish')}</Button>
        </div>
        <div className="grid grid-cols-3 pb-3 text-center">
          <div><p className="text-[11px] uppercase tracking-wider text-muted font-semibold">{t('Tid', 'Time')}</p><p className="text-xl font-black tabular-nums text-accent">{fmtDuration(now - w.startedAt)}</p></div>
          <div><p className="text-[11px] uppercase tracking-wider text-muted font-semibold">{t('Volym', 'Volume')}</p><p className="text-xl font-black tabular-nums">{fmtVol(vol, s.settings.unit)}</p></div>
          <div><p className="text-[11px] uppercase tracking-wider text-muted font-semibold">Set</p><p className="text-xl font-black tabular-nums">{doneSets}</p></div>
        </div>
      </header>

      {w.exercises.length === 0 && (
        <Empty icon={<Plus size={28} />} title={t('Tomt pass', 'Empty workout')} body={t('Lägg till din första övning för att börja logga set.', 'Add your first exercise to start logging sets.')}
          action={<Button icon={<Plus size={18} />} onClick={() => setPicker(true)}>{t('Lägg till övning', 'Add exercise')}</Button>} />
      )}

      <div className="mt-4 space-y-4">
        <AnimatePresence initial={false}>
          {w.exercises.map((e, i) => (
            <ExerciseBlock key={e.id} e={e} index={i} total={w.exercises.length} prevSuperset={w.exercises[i - 1]?.supersetId} onPR={() => { setConfetti((c) => c + 1); vibrate([60, 40, 120]); toast(t('Nytt PR! 🏆', 'New PR! 🏆')); }} />
          ))}
        </AnimatePresence>
      </div>

      {w.exercises.length > 0 && (
        <div className="mt-5 grid gap-3">
          <Button variant="secondary" size="lg" block icon={<Plus size={20} />} onClick={() => setPicker(true)}>{t('Lägg till övning', 'Add exercise')}</Button>
          <Button variant="danger" block onClick={() => setConfirmDiscard(true)} icon={<Trash2 size={18} />}>{t('Avbryt pass', 'Discard workout')}</Button>
        </div>
      )}

      <RestTimer />

      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={(ids) => ids.length && A.addExercises(ids)} />
      <Sheet open={tools === 'plates'} onClose={() => setTools(null)} title={t('Plattkalkylator', 'Plate calculator')}><PlateCalculator /></Sheet>
      <Sheet open={tools === '1rm'} onClose={() => setTools(null)} title={t('1RM-kalkylator', '1RM calculator')}><OneRMCalculator /></Sheet>
      <RenameSheet open={rename} onClose={() => setRename(false)} name={w.name} shared={!!w.shared} />
      <Confirm open={confirmFinish} onClose={() => setConfirmFinish(false)} onConfirm={finish} title={t('Avsluta passet?', 'Finish workout?')}
        body={t(`Du har ${pending} set som inte är avbockade. De sparas inte.`, `You have ${pending} incomplete sets. They won't be saved.`)} confirm={t('Avsluta', 'Finish')} cancel={t('Fortsätt', 'Keep going')} />
      <Confirm open={confirmDiscard} onClose={() => setConfirmDiscard(false)} danger onConfirm={() => { A.discardWorkout(); nav('/', true); toast(t('Passet avbröts', 'Workout discarded'), 'info'); }}
        title={t('Avbryta passet?', 'Discard workout?')} body={t('All data från detta pass försvinner.', 'All data from this workout will be lost.')} confirm={t('Avbryt pass', 'Discard')} cancel={t('Tillbaka', 'Back')} />
    </div>
  );
}

function RenameSheet({ open, onClose, name, shared }: { open: boolean; onClose: () => void; name: string; shared: boolean }) {
  const t = useT();
  const [v, setV] = useState(name);
  useEffect(() => setV(name), [name, open]);
  return (
    <Sheet open={open} onClose={onClose} title={t('Passinställningar', 'Workout settings')}>
      <Field label={t('Namn', 'Name')} error={!v.trim() ? t('Ange ett namn', 'Enter a name') : null}><Input value={v} onChange={(e) => setV(e.target.value)} maxLength={40} /></Field>
      <div className="mt-4">
        <Segmented value={shared ? 'yes' : 'no'} onChange={(x) => A.setActiveShared(x === 'yes')} options={[{ value: 'yes', label: t('Dela i flödet', 'Share to feed') }, { value: 'no', label: t('Privat', 'Private') }]} />
      </div>
      <Button className="mt-5" block disabled={!v.trim()} onClick={() => { A.renameActive(v.trim()); onClose(); }}>{t('Spara', 'Save')}</Button>
    </Sheet>
  );
}

function ExerciseBlock({ e, index, total, prevSuperset, onPR }: { e: WExercise; index: number; total: number; prevSuperset?: string; onPR: () => void }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const ex = getExercise(e.exerciseId, s.customExercises);
  const last = useMemo(() => lastPerformance(s.workouts, e.exerciseId), [s.workouts, e.exerciseId]);
  const sug = suggestNext(last, ex?.pattern || '', unit);
  const [menu, setMenu] = useState(false);
  const [noteOpen, setNoteOpen] = useState(!!e.note);
  const [typeFor, setTypeFor] = useState<WSet | null>(null);
  const [rpeFor, setRpeFor] = useState<WSet | null>(null);
  const topLast = last?.sets.filter((x) => x.type !== 'warmup').sort((a, b) => b.weight * (1 + b.reps / 30) - a.weight * (1 + a.reps / 30))[0];
  let workingIdx = 0;
  const inSuperset = !!e.supersetId;
  const firstOfSuperset = inSuperset && prevSuperset !== e.supersetId;

  return (
    <motion.section layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -60 }}
      className={cn('glass rounded-3xl p-4 relative', inSuperset && 'border-l-4 !border-l-accent')} aria-label={exName(ex, lang)}>
      {firstOfSuperset && <span className="absolute -top-2.5 left-4 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Superset</span>}
      <div className="flex items-start gap-2">
        <button className="flex-1 min-w-0 text-left" onClick={() => nav('/exercise/' + e.exerciseId)}>
          <h3 className="text-[17px] font-extrabold leading-tight text-accent">{exName(ex, lang)}</h3>
          <p className="mt-1 text-[13px] text-muted">
            {topLast ? <>{t('Förra gången', 'Last time')}: <b className="text-fg/90 tabular-nums">{topLast.weight ? fmtW(topLast.weight, unit) : t('kroppsvikt', 'BW')} × {topLast.reps}</b></> : t('Första gången – sätt en baslinje!', 'First time – set a baseline!')}
          </p>
        </button>
        <IconButton label={t('Fler val', 'More options')} onClick={() => setMenu(true)} className="h-10 w-10"><MoreHorizontal size={20} /></IconButton>
      </div>

      {sug && (
        <button onClick={() => { e.sets.filter((x) => !x.done && x.type !== 'warmup').forEach((x) => A.updateSet(e.id, x.id, { weight: sug.weight, reps: sug.reps })); tick(); toast(t('Förslag tillämpat', 'Suggestion applied')); }}
          className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-accent/12 px-2.5 py-1.5 text-xs font-semibold text-accent">
          <Sparkles size={13} /> {t('Progression', 'Overload')}: {sug.weight ? fmtW(sug.weight, unit) : t('kroppsvikt', 'BW')} × {sug.reps}
        </button>
      )}

      {(noteOpen || e.note) && (
        <textarea value={e.note || ''} onChange={(ev) => A.setExerciseNote(e.id, ev.target.value)} placeholder={t('Anteckning (t.ex. sätesinställning, grepp)…', 'Note (e.g. seat setting, grip)…')}
          className="mt-3 w-full rounded-2xl bg-fg/[0.05] p-3 text-sm outline-none focus:ring-2 ring-accent/40 resize-none" rows={2} aria-label={t('Anteckning', 'Note')} />
      )}

      <div className="mt-3 grid grid-cols-[44px_1fr_1fr_1fr_44px] gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-muted">
        <span className="text-center">Set</span><span className="text-center">{unit}</span><span className="text-center">Reps</span><span className="text-center">RPE</span><span />
      </div>
      <div className="mt-1 space-y-1.5">
        <AnimatePresence initial={false}>
          {e.sets.map((set) => {
            const label = set.type === 'working' ? String(++workingIdx) : TYPE_LABEL[set.type].short;
            return <SetRow key={set.id} e={e} set={set} label={label} onType={() => setTypeFor(set)} onRpe={() => setRpeFor(set)} onPR={onPR} />;
          })}
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button variant="secondary" className="flex-1" icon={<Plus size={18} />} onClick={() => A.addSet(e.id)}>{t('Lägg till set', 'Add set')}</Button>
        <button onClick={() => setMenu(true)} className="h-11 px-3 rounded-2xl bg-fg/[0.06] text-sm font-semibold inline-flex items-center gap-1.5 tabular-nums" aria-label={t('Vilotid', 'Rest time')}><Timer size={16} className="text-accent" />{fmtTimer(e.restSec)}</button>
      </div>

      <Sheet open={menu} onClose={() => setMenu(false)} title={exName(ex, lang)}>
        <p className="text-[13px] font-semibold text-muted mb-2">{t('Vilotid för övningen', 'Rest time for this exercise')}</p>
        <div className="flex items-center gap-3">
          <IconButton label="-15s" onClick={() => A.setExerciseRest(e.id, Math.max(0, e.restSec - 15))}><Minus size={18} /></IconButton>
          <p className="flex-1 text-center text-4xl font-black tabular-nums">{fmtTimer(e.restSec)}</p>
          <IconButton label="+15s" onClick={() => A.setExerciseRest(e.id, Math.min(600, e.restSec + 15))}><Plus size={18} /></IconButton>
        </div>
        <div className="mt-3 flex gap-2 flex-wrap">{[60, 90, 120, 180, 240].map((v) => <button key={v} onClick={() => A.setExerciseRest(e.id, v)} className={cn('h-9 px-3 rounded-xl text-sm font-semibold', e.restSec === v ? 'bg-accent text-white' : 'bg-fg/[0.07]')}>{fmtTimer(v)}</button>)}</div>
        <div className="mt-5 grid gap-2">
          <MenuItem icon={<StickyNote size={18} />} label={noteOpen ? t('Dölj anteckning', 'Hide note') : t('Lägg till anteckning', 'Add note')} onClick={() => { setNoteOpen(!noteOpen); if (noteOpen) A.setExerciseNote(e.id, ''); setMenu(false); }} />
          <MenuItem icon={<Link2 size={18} />} label={e.supersetId ? t('Ta bort superset', 'Remove superset') : t('Superset med nästa övning', 'Superset with next')} disabled={!e.supersetId && index === total - 1} onClick={() => { A.toggleSuperset(e.id); setMenu(false); }} />
          <MenuItem icon={<Info size={18} />} label={t('Instruktioner & historik', 'Instructions & history')} onClick={() => { setMenu(false); nav('/exercise/' + e.exerciseId); }} />
          <MenuItem icon={<ChevronUp size={18} />} label={t('Flytta upp', 'Move up')} disabled={index === 0} onClick={() => { A.moveExercise(e.id, -1); setMenu(false); }} />
          <MenuItem icon={<ChevronDown size={18} />} label={t('Flytta ner', 'Move down')} disabled={index === total - 1} onClick={() => { A.moveExercise(e.id, 1); setMenu(false); }} />
          <MenuItem icon={<Trash2 size={18} />} danger label={t('Ta bort övning', 'Remove exercise')} onClick={() => { A.removeExercise(e.id); setMenu(false); }} />
        </div>
      </Sheet>

      <Sheet open={!!typeFor} onClose={() => setTypeFor(null)} title={t('Settyp', 'Set type')}>
        <div className="grid gap-2">
          {(Object.keys(TYPE_LABEL) as SetType[]).map((k) => (
            <button key={k} onClick={() => { if (typeFor) A.updateSet(e.id, typeFor.id, { type: k }); setTypeFor(null); }}
              className={cn('flex items-center gap-3 h-14 rounded-2xl px-4 text-left font-semibold', typeFor?.type === k ? 'bg-accent/15 ring-2 ring-accent' : 'bg-fg/[0.05]')}>
              <span className={cn('h-8 w-8 rounded-lg grid place-items-center text-sm font-black', TYPE_LABEL[k].cls)}>{TYPE_LABEL[k].short || '1'}</span>
              {TYPE_LABEL[k][lang]}
            </button>
          ))}
          {typeFor && <button onClick={() => { A.removeSet(e.id, typeFor.id); setTypeFor(null); }} className="mt-2 flex items-center gap-3 h-12 rounded-2xl px-4 font-semibold text-red-500 bg-red-500/10"><Trash2 size={18} />{t('Ta bort set', 'Delete set')}</button>}
        </div>
      </Sheet>

      <Sheet open={!!rpeFor} onClose={() => setRpeFor(null)} title="RPE">
        <p className="text-sm text-muted mb-3">{t('Hur tungt var setet? 10 = inga reps kvar.', 'How hard was the set? 10 = no reps left.')}</p>
        <div className="grid grid-cols-3 gap-2">
          {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((r) => (
            <button key={r} onClick={() => { if (rpeFor) A.updateSet(e.id, rpeFor.id, { rpe: r }); setRpeFor(null); tick(); }}
              className={cn('h-16 rounded-2xl text-2xl font-black tabular-nums', rpeFor?.rpe === r ? 'bg-accent text-white' : 'bg-fg/[0.06]')}>
              {String(r).replace('.', ',')}
              <span className="block text-[10px] font-semibold opacity-70">{r >= 10 ? t('max', 'max') : r >= 9 ? t('1 kvar', '1 left') : r >= 8 ? t('2 kvar', '2 left') : r >= 7 ? t('3 kvar', '3 left') : t('lätt', 'easy')}</span>
            </button>
          ))}
        </div>
        {rpeFor?.rpe && <Button variant="ghost" block className="mt-3" onClick={() => { A.updateSet(e.id, rpeFor.id, { rpe: undefined }); setRpeFor(null); }}>{t('Rensa RPE', 'Clear RPE')}</Button>}
      </Sheet>
    </motion.section>
  );
}

function MenuItem({ icon, label, onClick, danger, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button disabled={disabled} onClick={() => { tick(); onClick(); }} className={cn('flex items-center gap-3 h-14 rounded-2xl px-4 font-semibold text-left disabled:opacity-35', danger ? 'text-red-500 bg-red-500/10' : 'bg-fg/[0.05]')}>
      {icon}{label}
    </button>
  );
}

function NumField({ value, onCommit, decimal, label, done }: { value: number; onCommit: (v: number) => void; decimal?: boolean; label: string; done: boolean }) {
  const [txt, setTxt] = useState(String(value).replace('.', ','));
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setTxt(value ? String(value).replace('.', ',') : ''); }, [value]);
  return (
    <input
      aria-label={label}
      inputMode={decimal ? 'decimal' : 'numeric'}
      value={txt}
      placeholder="0"
      onFocus={(ev) => { focused.current = true; ev.target.select(); }}
      onBlur={() => { focused.current = false; const v = parseFloat(txt.replace(',', '.')); onCommit(isNaN(v) ? 0 : Math.max(0, Math.min(decimal ? 2000 : 999, v))); }}
      onChange={(ev) => { const v = ev.target.value.replace(/[^0-9.,]/g, ''); setTxt(v); const n = parseFloat(v.replace(',', '.')); if (!isNaN(n)) onCommit(Math.max(0, Math.min(decimal ? 2000 : 999, n))); }}
      onKeyDown={(ev) => { if (ev.key === 'Enter') (ev.target as HTMLInputElement).blur(); }}
      className={cn('h-12 w-full rounded-xl text-center text-[19px] font-extrabold tabular-nums outline-none transition-colors focus:ring-2 ring-accent/60', done ? 'bg-emerald-500/10' : 'bg-fg/[0.06]')}
    />
  );
}

function SetRow({ e, set, label, onType, onRpe, onPR }: { e: WExercise; set: WSet; label: string; onType: () => void; onRpe: () => void; onPR: () => void }) {
  const s = useApp();
  const t = useT();
  const unit = s.settings.unit;
  const controls = useAnimation();
  const complete = () => {
    if (!set.done && set.reps <= 0) { toast(t('Ange antal reps', 'Enter reps'), 'err'); return; }
    tick();
    const pr = A.completeSet(e.id, set.id);
    if (!set.done) vibrate(20);
    if (pr) onPR();
  };
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -110) { controls.start({ x: -500, opacity: 0 }).then(() => A.removeSet(e.id, set.id)); return; }
    if (info.offset.x > 90) complete();
    controls.start({ x: 0 });
  };
  return (
    <motion.div layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="relative">
      <div className="absolute inset-0 flex items-center justify-between rounded-xl px-4 text-sm font-bold">
        <span className="text-emerald-500 flex items-center gap-1"><Check size={16} />{t('Klar', 'Done')}</span>
        <span className="text-red-500 flex items-center gap-1">{t('Ta bort', 'Delete')}<Trash2 size={16} /></span>
      </div>
      <motion.div drag="x" dragDirectionLock dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5} onDragEnd={onDragEnd} animate={controls}
        className="relative grid grid-cols-[44px_1fr_1fr_1fr_44px] gap-2 items-center rounded-xl p-1 bg-surface">
        {set.done && <span className="pointer-events-none absolute inset-0 rounded-xl bg-emerald-500/[0.12]" aria-hidden />}
        <button onClick={onType} className={cn('h-12 rounded-xl text-sm font-black', TYPE_LABEL[set.type].cls)} aria-label={t('Settyp', 'Set type') + ': ' + TYPE_LABEL[set.type].sv}>{label}</button>
        <NumField label={t('Vikt', 'Weight')} decimal value={dispW(set.weight, unit)} done={set.done} onCommit={(v) => A.updateSet(e.id, set.id, { weight: fromUnit(v, unit) })} />
        <NumField label="Reps" value={set.reps} done={set.done} onCommit={(v) => A.updateSet(e.id, set.id, { reps: Math.round(v) })} />
        <button onClick={onRpe} className={cn('h-12 rounded-xl text-[17px] font-bold tabular-nums', set.rpe ? 'text-fg bg-fg/[0.06]' : 'text-muted/60 bg-fg/[0.04]')} aria-label="RPE">{set.rpe ? String(set.rpe).replace('.', ',') : '–'}</button>
        <motion.button whileTap={{ scale: 0.8 }} onClick={complete} aria-label={set.done ? t('Ångra set', 'Undo set') : t('Klarmarkera set', 'Complete set')} aria-pressed={set.done}
          className={cn('h-12 w-11 rounded-xl grid place-items-center transition-colors', set.done ? 'bg-emerald-500 text-white shadow-[0_6px_20px_-6px_rgba(16,185,129,0.8)]' : 'bg-fg/[0.08] text-muted')}>
          <AnimatePresence mode="wait">
            {set.done ? (
              <motion.svg key="c" width="22" height="22" viewBox="0 0 24 24" initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 600, damping: 18 }}>
                <motion.path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />
              </motion.svg>
            ) : <motion.span key="u"><Check size={20} /></motion.span>}
          </AnimatePresence>
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

function RestTimer() {
  const s = useApp();
  const t = useT();
  const w = s.active;
  const [now, setNow] = useState(Date.now());
  const fired = useRef<number | undefined>(undefined);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(i); }, []);
  const end = w?.restEndsAt;
  const remaining = end ? Math.ceil((end - now) / 1000) : 0;
  useEffect(() => {
    if (end && remaining <= 0 && fired.current !== end) {
      fired.current = end;
      if (s.settings.sound) beep(3);
      if (s.settings.vibration) vibrate([300, 120, 300]);
      toast(t('Vilan är slut – nästa set! 💪', 'Rest over – next set! 💪'), 'info');
      setTimeout(() => A.skipRest(), 600);
    }
  }, [remaining, end, s.settings.sound, s.settings.vibration, t]);
  const total = w?.restTotal || 1;
  const pct = end ? Math.max(0, Math.min(1, remaining / total)) : 0;
  return (
    <AnimatePresence>
      {end && remaining > 0 && (
        <motion.div initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 140 }} transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]" role="timer" aria-live="off" aria-label={t('Vilotimer', 'Rest timer')}>
          <div className="relative overflow-hidden rounded-[26px] bg-card border border-line shadow-soft">
            <motion.div className="absolute inset-y-0 left-0 bg-gradient-to-r from-accent/35 to-accent/10" style={{ width: `${pct * 100}%` }} />
            <div className="relative flex items-center gap-2 p-3">
              <button onClick={() => A.adjustRest(-15)} className="h-12 w-14 rounded-2xl bg-fg/[0.08] font-bold tabular-nums">−15</button>
              <div className="flex-1 text-center">
                <p className="text-[11px] font-bold uppercase tracking-widest text-accent">{t('Vila', 'Rest')}</p>
                <p className="text-4xl font-black tabular-nums leading-none">{fmtTimer(remaining)}</p>
              </div>
              <button onClick={() => A.adjustRest(15)} className="h-12 w-14 rounded-2xl bg-fg/[0.08] font-bold tabular-nums">+15</button>
              <button onClick={() => A.skipRest()} className="h-12 w-12 rounded-2xl bg-accent text-white grid place-items-center" aria-label={t('Hoppa över vila', 'Skip rest')}><SkipForward size={20} /></button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { X };
