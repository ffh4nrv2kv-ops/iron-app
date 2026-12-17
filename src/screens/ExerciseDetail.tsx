import { Star, Trash2, Trophy, Plus, Lightbulb, ListOrdered } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../lib/store';
import { useT, exName, muscleName, equipName } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Card, Confirm, Empty, Header, IconButton, Section, Segmented, Stat, toast } from '../components/ui';
import { MuscleMap } from '../components/MuscleMap';
import { GUIDES } from '../data/exercises';
import { exerciseHistory, fmtDate, fmtW, getExercise, toUnit, fmtNum } from '../lib/utils';
import { addExercises, deleteCustomExercise, toggleFavorite } from '../lib/actions';

export default function ExerciseDetail({ id }: { id: string }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const ex = getExercise(id, s.customExercises);
  const hist = useMemo(() => exerciseHistory(s.workouts, id), [s.workouts, id]);
  const [metric, setMetric] = useState<'e1rm' | 'maxWeight' | 'volume'>('e1rm');
  const [del, setDel] = useState(false);
  if (!ex) return <><Header title={t('Övning', 'Exercise')} onBack={() => back('/exercises')} /><Empty icon={<ListOrdered size={26} />} title={t('Övningen finns inte', 'Exercise not found')} body={t('Den kan ha tagits bort.', 'It may have been deleted.')} /></>;
  const g = GUIDES[ex.pattern];
  const values = { [ex.primary]: 1, ...Object.fromEntries(ex.secondary.map((m) => [m, 0.45])) };
  const best = hist.reduce((a, h) => (h.e1rm > a.e1rm ? h : a), hist[0] || { e1rm: 0, maxWeight: 0, volume: 0, bestSet: { w: 0, r: 0 }, date: 0 });
  const maxW = Math.max(0, ...hist.map((h) => h.maxWeight));
  const data = hist.map((h) => ({ d: fmtDate(h.date, lang), v: metric === 'volume' ? Math.round(toUnit(h.volume, unit)) : Math.round(toUnit(h[metric], unit) * 10) / 10 }));
  const fav = s.favorites.includes(ex.id);

  return (
    <div>
      <Header title={exName(ex, lang)} large={false} onBack={() => back('/exercises')} right={<>
        <IconButton label={t('Favorit', 'Favourite')} active={fav} onClick={() => { toggleFavorite(ex.id); toast(fav ? t('Borttagen från favoriter', 'Removed from favourites') : t('Sparad som favorit', 'Saved to favourites')); }}><Star size={19} fill={fav ? 'currentColor' : 'none'} /></IconButton>
        {ex.custom && <IconButton label={t('Ta bort', 'Delete')} onClick={() => setDel(true)}><Trash2 size={18} /></IconButton>}
      </>} />
      <div className="flex flex-wrap gap-1.5">
        <span className="rounded-full bg-accent text-white px-3 py-1 text-xs font-bold">{muscleName(ex.primary, lang)}</span>
        {ex.secondary.map((m) => <span key={m} className="rounded-full bg-accent/15 text-accent px-3 py-1 text-xs font-bold">{muscleName(m, lang)}</span>)}
        <span className="rounded-full bg-fg/[0.08] px-3 py-1 text-xs font-bold">{equipName(ex.equipment, lang)}</span>
      </div>
      <Card className="mt-4"><MuscleMap values={values} height={230} lang={lang} /></Card>

      {s.active && <Button className="mt-4" block icon={<Plus size={18} />} onClick={() => { addExercises([ex.id]); toast(t('Tillagd i passet', 'Added to workout')); nav('/workout'); }}>{t('Lägg till i pågående pass', 'Add to active workout')}</Button>}

      <Section title={t('Historik', 'History')}>
        {hist.length ? (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="1RM" value={fmtW(best.e1rm, unit, false)} sub={unit} />
              <Stat label={t('Max vikt', 'Max weight')} value={fmtW(maxW, unit, false)} sub={unit} />
              <Stat label={t('Pass', 'Sessions')} value={hist.length} />
            </div>
            <Segmented className="mt-3" value={metric} onChange={setMetric} options={[{ value: 'e1rm', label: '1RM' }, { value: 'maxWeight', label: t('Max vikt', 'Max') }, { value: 'volume', label: t('Volym', 'Volume') }]} />
            <Card className="mt-3 !p-3 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ left: -18, right: 8, top: 10 }}>
                  <defs><linearGradient id="exg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FF5A1F" stopOpacity={0.45} /><stop offset="100%" stopColor="#FF5A1F" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="rgb(var(--fg) / 0.06)" />
                  <XAxis dataKey="d" tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} domain={['auto', 'auto']} width={48} />
                  <Tooltip contentStyle={{ background: 'rgb(var(--card))', border: '1px solid rgb(var(--fg) / 0.1)', borderRadius: 14, color: 'rgb(var(--fg))' }} formatter={(vv) => { const v = Number(vv); return [`${fmtNum(v, 1)} ${unit}`, metric === 'e1rm' ? '1RM' : metric === 'volume' ? t('Volym', 'Volume') : 'Max'] as [string, string]; }} />
                  <Area type="monotone" dataKey="v" stroke="#FF5A1F" strokeWidth={2.5} fill="url(#exg)" />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
            <div className="mt-3 space-y-2">
              {[...hist].reverse().slice(0, 5).map((h, i) => (
                <div key={i} className="flex items-center justify-between rounded-2xl bg-fg/[0.04] px-4 py-3 text-sm">
                  <span className="text-muted">{fmtDate(h.date, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  <span className="font-bold tabular-nums">{h.bestSet.w ? fmtW(h.bestSet.w, unit) : t('kroppsvikt', 'BW')} × {h.bestSet.r}</span>
                  {h.e1rm === best.e1rm && h.e1rm > 0 && <Trophy size={15} className="text-amber-400" />}
                </div>
              ))}
            </div>
          </>
        ) : <Card><p className="text-sm text-muted">{t('Du har inte loggat den här övningen ännu.', "You haven't logged this exercise yet.")}</p></Card>}
      </Section>

      <Section title={t('Utförande', 'Instructions')}>
        <ol className="space-y-3">
          {g[lang].map((step, i) => (
            <li key={i} className="flex gap-3"><span className="h-7 w-7 shrink-0 rounded-full bg-accent/15 text-accent grid place-items-center text-sm font-black">{i + 1}</span><p className="pt-0.5 text-[15px] leading-relaxed">{step}</p></li>
          ))}
        </ol>
      </Section>
      <Section title={t('Formtips', 'Form tips')}>
        <Card className="space-y-2.5">
          {(lang === 'sv' ? g.tipsSv : g.tipsEn).map((tip, i) => <p key={i} className="flex gap-2.5 text-[15px]"><Lightbulb size={18} className="text-amber-400 shrink-0 mt-0.5" />{tip}</p>)}
        </Card>
      </Section>
      <Confirm open={del} onClose={() => setDel(false)} danger title={t('Ta bort övningen?', 'Delete exercise?')} body={t('Historiken i gamla pass påverkas inte.', 'History in past workouts is kept.')} confirm={t('Ta bort', 'Delete')} cancel={t('Avbryt', 'Cancel')}
        onConfirm={() => { deleteCustomExercise(ex.id); back('/exercises'); toast(t('Övning borttagen', 'Exercise deleted'), 'info'); }} />
    </div>
  );
}
