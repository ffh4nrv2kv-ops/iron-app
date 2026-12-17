import { motion, AnimatePresence } from 'framer-motion';
import { Check, Plus, Trash2, Bell, ChevronLeft, ChevronRight, Utensils } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { back } from '../lib/router';
import { Button, Card, Field, Header, Input, Ring, Section, Sheet, toast, Counter } from '../components/ui';
import { dateKey, DAY, fmtDate, cn, capFirst } from '../lib/utils';
import { SUPPLEMENTS, targets } from '../lib/plan';
import * as A from '../lib/actions';
import { tick } from '../lib/audio';

const QUICK = [
  { sv: 'Kycklingbröst 150 g', en: 'Chicken breast 150 g', kcal: 165, protein: 35 },
  { sv: 'Kvarg 250 g', en: 'Quark 250 g', kcal: 160, protein: 27 },
  { sv: 'Proteinshake', en: 'Protein shake', kcal: 180, protein: 30 },
  { sv: 'Ägg × 3', en: 'Eggs × 3', kcal: 230, protein: 19 },
  { sv: 'Havregryn 80 g', en: 'Oats 80 g', kcal: 300, protein: 10 },
  { sv: 'Lax 150 g', en: 'Salmon 150 g', kcal: 310, protein: 31 },
  { sv: 'Ris kokt 200 g', en: 'Cooked rice 200 g', kcal: 260, protein: 5 },
  { sv: 'Keso 200 g', en: 'Cottage cheese 200 g', kcal: 160, protein: 24 },
  { sv: 'Banan', en: 'Banana', kcal: 105, protein: 1 },
  { sv: 'Proteinbar', en: 'Protein bar', kcal: 200, protein: 20 },
];

export default function Nutrition() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const [offset, setOffset] = useState(0);
  const [custom, setCustom] = useState(false);
  const key = dateKey(Date.now() - offset * DAY);
  const day = s.nutrition[key];
  const kcal = day?.entries.reduce((a, e) => a + e.kcal, 0) || 0;
  const protein = day?.entries.reduce((a, e) => a + e.protein, 0) || 0;
  const tg = targets(s.profile);
  const goalLabel = { strength: t('styrka', 'strength'), muscle: t('muskelbygge', 'muscle gain'), fatloss: t('fettförbränning', 'fat loss'), fitness: t('kondition', 'fitness') }[s.profile.goal];
  const creatineStreak = (() => { let n = 0; for (let i = offset === 0 && !day?.supplements.creatine ? 1 : 0; i < 60; i++) { if (s.nutrition[dateKey(Date.now() - i * DAY)]?.supplements.creatine) n++; else break; } return n; })();

  return (
    <div>
      <Header title={t('Kost', 'Nutrition')} subtitle={t(`Mål: ${goalLabel}`, `Goal: ${goalLabel}`)} onBack={() => back('/')} />
      <div className="flex items-center justify-between rounded-2xl bg-fg/[0.05] p-1">
        <button className="h-10 w-10 grid place-items-center rounded-xl" onClick={() => setOffset((o) => o + 1)} aria-label={t('Föregående dag', 'Previous day')}><ChevronLeft size={20} /></button>
        <p className="font-bold">{offset === 0 ? t('Idag', 'Today') : offset === 1 ? t('Igår', 'Yesterday') : capFirst(fmtDate(Date.now() - offset * DAY, lang, { weekday: 'long', day: 'numeric', month: 'short' }))}</p>
        <button className="h-10 w-10 grid place-items-center rounded-xl disabled:opacity-30" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - 1))} aria-label={t('Nästa dag', 'Next day')}><ChevronRight size={20} /></button>
      </div>

      <Card className="mt-4 flex items-center gap-5 !p-5">
        <Ring value={protein / tg.protein} size={132} stroke={13}>
          <div><p className="text-3xl font-black tabular-nums leading-none"><Counter value={protein} /></p><p className="text-xs font-semibold text-muted">/ {tg.protein} g</p><p className="text-[10px] font-bold uppercase tracking-wider text-accent mt-0.5">Protein</p></div>
        </Ring>
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">{t('Kalorier', 'Calories')}</p>
          <p className="text-3xl font-black tabular-nums"><Counter value={kcal} /></p>
          <p className="text-sm text-muted">{t('av', 'of')} {tg.kcal.toLocaleString('sv-SE')} kcal</p>
          <div className="mt-2 h-2.5 rounded-full bg-fg/10 overflow-hidden"><motion.div className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-500" initial={{ width: 0 }} animate={{ width: `${Math.min(100, (kcal / tg.kcal) * 100)}%` }} /></div>
          <p className="mt-2 text-xs font-semibold">{tg.kcal - kcal > 0 ? t(`${(tg.kcal - kcal).toLocaleString('sv-SE')} kcal kvar`, `${(tg.kcal - kcal).toLocaleString('sv-SE')} kcal left`) : t('Målet nått 🎯', 'Target reached 🎯')}</p>
        </div>
      </Card>

      <Section title={t('Tillskott', 'Supplements')} action={<span className="text-xs font-semibold text-muted inline-flex items-center gap-1"><Bell size={13} />{s.settings.notif.supplement ? s.settings.reminderTime : t('Av', 'Off')}</span>}>
        <div className="grid grid-cols-2 gap-2">
          {SUPPLEMENTS.map((sp) => {
            const on = !!day?.supplements[sp.id];
            return (
              <motion.button key={sp.id} whileTap={{ scale: 0.96 }} onClick={() => { tick(); A.toggleSupplement(sp.id, key); }} aria-pressed={on}
                className={cn('flex items-center gap-3 rounded-2xl p-3 text-left transition-colors min-h-[64px]', on ? 'bg-emerald-500/15' : 'bg-fg/[0.05]')}>
                <span className="text-2xl">{sp.emoji}</span>
                <div className="flex-1 min-w-0"><p className="font-bold text-sm">{sp[lang]}</p><p className="text-xs text-muted">{sp.dose}</p></div>
                <span className={cn('h-7 w-7 rounded-full grid place-items-center border-2 transition-colors', on ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-fg/25')}>
                  <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Check size={15} strokeWidth={3} /></motion.span>}</AnimatePresence>
                </span>
              </motion.button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted">⚡ {t(`Kreatin-streak: ${creatineStreak} dagar i rad`, `Creatine streak: ${creatineStreak} days in a row`)}</p>
      </Section>

      <Section title={t('Snabblogga', 'Quick log')} action={<button onClick={() => setCustom(true)} className="text-sm font-semibold text-accent inline-flex items-center gap-1"><Plus size={15} />{t('Egen', 'Custom')}</button>}>
        <div className="-mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {QUICK.map((q) => (
            <motion.button key={q.sv} whileTap={{ scale: 0.94 }} onClick={() => { A.addFood({ name: q[lang], kcal: q.kcal, protein: q.protein }, key); toast(`+${q.protein} g protein`); }}
              className="shrink-0 rounded-2xl bg-fg/[0.06] px-3.5 py-2.5 text-left w-40">
              <p className="text-sm font-semibold leading-snug line-clamp-2 min-h-[2.5em]">{q[lang]}</p>
              <p className="text-xs text-muted tabular-nums">{q.kcal} kcal · <b className="text-accent">{q.protein} g</b></p>
            </motion.button>
          ))}
        </div>
      </Section>

      <Section title={t('Dagens logg', "Today's log")}>
        {!day?.entries.length ? (
          <Card className="text-center !py-8"><Utensils className="mx-auto text-muted" size={26} /><p className="mt-2 font-semibold">{t('Inget loggat än', 'Nothing logged yet')}</p><p className="text-sm text-muted">{t('Tryck på en snabbknapp ovan.', 'Tap a quick item above.')}</p></Card>
        ) : (
          <div className="glass rounded-3xl divide-y divide-line overflow-hidden">
            <AnimatePresence initial={false}>
              {[...day.entries].reverse().map((e) => (
                <motion.div key={e.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex-1 min-w-0"><p className="font-semibold truncate">{e.name}</p><p className="text-xs text-muted">{new Date(e.time).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</p></div>
                  <p className="text-sm tabular-nums text-right"><b>{e.protein} g</b><br /><span className="text-muted">{e.kcal} kcal</span></p>
                  <button onClick={() => A.removeFood(e.id, key)} className="h-9 w-9 grid place-items-center rounded-xl text-muted hover:text-red-500" aria-label={t('Ta bort', 'Delete')}><Trash2 size={16} /></button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </Section>
      <CustomFood open={custom} onClose={() => setCustom(false)} dayKey={key} />
    </div>
  );
}

function CustomFood({ open, onClose, dayKey }: { open: boolean; onClose: () => void; dayKey: string }) {
  const t = useT();
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [touched, setTouched] = useState(false);
  const k = parseInt(kcal), p = parseFloat(protein.replace(',', '.'));
  const errs = { name: !name.trim() ? t('Ange namn', 'Enter a name') : null, kcal: !(k >= 0 && k <= 5000) ? t('0–5000 kcal', '0–5000 kcal') : null, protein: !(p >= 0 && p <= 400) ? t('0–400 g', '0–400 g') : null };
  const save = () => {
    setTouched(true);
    if (errs.name || errs.kcal || errs.protein) return;
    A.addFood({ name: name.trim(), kcal: k, protein: Math.round(p) }, dayKey);
    toast(t('Loggat', 'Logged')); setName(''); setKcal(''); setProtein(''); setTouched(false); onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('Logga måltid', 'Log meal')}>
      <div className="space-y-3">
        <Field label={t('Måltid', 'Meal')} error={touched ? errs.name : null}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('t.ex. Lunch – kyckling & ris', 'e.g. Lunch – chicken & rice')} maxLength={50} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kcal" error={touched ? errs.kcal : null}><Input inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} placeholder="0" /></Field>
          <Field label={t('Protein (g)', 'Protein (g)')} error={touched ? errs.protein : null}><Input inputMode="decimal" value={protein} onChange={(e) => setProtein(e.target.value)} placeholder="0" /></Field>
        </div>
        <Button block size="lg" onClick={save}>{t('Lägg till', 'Add')}</Button>
      </div>
    </Sheet>
  );
}
