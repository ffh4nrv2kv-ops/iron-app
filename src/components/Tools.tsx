import { motion } from 'framer-motion';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { Field, Input, Segmented } from './ui';
import { brzycki, e1rm, fmtNum, cn } from '../lib/utils';

const PLATE_COLORS: Record<string, string> = {
  '25': '#E5383B', '20': '#3A86FF', '15': '#FFBE0B', '10': '#2DC653', '5': '#F8F9FA', '2.5': '#1F1F1F', '1.25': '#9CA3AF',
  '45': '#3A86FF', '35': '#FFBE0B', '25lb': '#2DC653',
};

export function PlateCalculator({ initial }: { initial?: number }) {
  const s = useApp();
  const t = useT();
  const unit = s.settings.unit;
  const [target, setTarget] = useState(String(initial ? Math.round(initial) : unit === 'kg' ? 100 : 225));
  const [bar, setBar] = useState(unit === 'kg' ? '20' : '45');
  const plates = unit === 'kg' ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5];
  const tv = parseFloat(target.replace(',', '.')) || 0;
  const bv = parseFloat(bar);
  let side = Math.max(0, (tv - bv) / 2);
  const result: number[] = [];
  for (const p of plates) { while (side >= p - 1e-9) { result.push(p); side = Math.round((side - p) * 1000) / 1000; } }
  const achieved = bv + result.reduce((a, b) => a + b, 0) * 2;
  const valid = tv >= bv;
  const color = (p: number) => (unit === 'lbs' && p === 25 ? PLATE_COLORS['25lb'] : PLATE_COLORS[String(p)] || '#888');
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t(`Målvikt (${unit})`, `Target (${unit})`)} error={!valid && tv > 0 ? t('Lägre än stången', 'Below bar weight') : null}>
          <Input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="target" className="text-2xl font-black tabular-nums" />
        </Field>
        <Field label={t('Stång', 'Bar')}>
          <Segmented value={bar} onChange={setBar} className="h-12 items-center" options={(unit === 'kg' ? ['20', '15', '10'] : ['45', '35', '15']).map((b) => ({ value: b, label: b }))} />
        </Field>
      </div>
      <div className="mt-6 rounded-3xl bg-fg/[0.04] p-4 overflow-hidden">
        <div className="relative flex items-center justify-center h-36" aria-label={t('Visualisering av skivstång', 'Barbell visualisation')}>
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-3 rounded-full bg-gradient-to-b from-zinc-300 to-zinc-500" />
          <div className="relative flex items-center gap-[3px]">
            {[...result].reverse().map((p, i) => <Plate key={'l' + i} p={p} color={color(p)} max={plates[0]} i={result.length - i} />)}
            <div className="h-8 w-2.5 rounded-sm bg-zinc-400" />
            <div className="w-20 h-3 rounded-full bg-gradient-to-b from-zinc-200 to-zinc-500 grid place-items-center text-[9px] font-black text-zinc-700">{bar}</div>
            <div className="h-8 w-2.5 rounded-sm bg-zinc-400" />
            {result.map((p, i) => <Plate key={'r' + i} p={p} color={color(p)} max={plates[0]} i={i} />)}
          </div>
        </div>
        <p className="text-center text-sm text-muted">{t('Per sida', 'Per side')}</p>
        <p className="text-center text-lg font-extrabold">{result.length ? result.map((p) => fmtNum(p, 2)).join(' + ') : t('Bara stången', 'Just the bar')}</p>
        {valid && Math.abs(achieved - tv) > 0.01 && <p className="mt-1 text-center text-xs text-amber-500">{t(`Närmaste möjliga: ${fmtNum(achieved, 2)} ${unit}`, `Closest possible: ${fmtNum(achieved, 2)} ${unit}`)}</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[0.5, 0.6, 0.7, 0.8, 0.9].map((pct) => (
          <button key={pct} onClick={() => setTarget(String(Math.round((tv * pct) / (unit === 'kg' ? 2.5 : 5)) * (unit === 'kg' ? 2.5 : 5)))} className="h-9 px-3 rounded-xl bg-fg/[0.07] text-sm font-semibold">{pct * 100}%</button>
        ))}
      </div>
    </div>
  );
}

function Plate({ p, color, max, i }: { p: number; color: string; max: number; i: number }) {
  const h = 40 + (p / max) * 90;
  const w = p >= 10 ? 16 : 11;
  return (
    <motion.div initial={{ scaleY: 0, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }} transition={{ delay: i * 0.05, type: 'spring', stiffness: 400, damping: 22 }}
      className="rounded-md shadow-md border border-black/20" style={{ height: h, width: w, background: color }} title={String(p)} />
  );
}

export function OneRMCalculator({ initW, initR }: { initW?: number; initR?: number }) {
  const s = useApp();
  const t = useT();
  const unit = s.settings.unit;
  const [w, setW] = useState(String(initW ? Math.round(initW) : unit === 'kg' ? 80 : 175));
  const [r, setR] = useState(String(initR || 8));
  const wv = parseFloat(w.replace(',', '.')) || 0;
  const rv = parseInt(r) || 0;
  const valid = wv > 0 && rv > 0 && rv <= 30;
  const ep = e1rm(wv, rv), br = brzycki(wv, rv);
  const best = valid ? (ep + br) / 2 : 0;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t(`Vikt (${unit})`, `Weight (${unit})`)}><Input inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} className="text-2xl font-black tabular-nums" /></Field>
        <Field label="Reps" error={rv > 30 ? t('Max 30 reps', 'Max 30 reps') : null}><Input inputMode="numeric" value={r} onChange={(e) => setR(e.target.value)} className="text-2xl font-black tabular-nums" /></Field>
      </div>
      <div className="mt-5 rounded-3xl bg-gradient-to-br from-accent/20 to-transparent border border-accent/20 p-5 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-accent">{t('Uppskattat 1RM', 'Estimated 1RM')}</p>
        <p className="text-6xl font-black tabular-nums tracking-tight">{valid ? fmtNum(best, 1) : '–'}<span className="text-xl text-muted"> {unit}</span></p>
        <p className="mt-1 text-xs text-muted">Epley {valid ? fmtNum(ep, 1) : '–'} · Brzycki {valid ? fmtNum(br, 1) : '–'}</p>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[[100, 1], [95, 2], [90, 4], [85, 6], [80, 8], [75, 10], [70, 12], [65, 15], [60, 20]].map(([pct, reps]) => (
          <div key={pct} className={cn('rounded-2xl bg-fg/[0.05] p-3 text-center')}>
            <p className="text-[11px] font-semibold text-muted">{pct}% · {reps} reps</p>
            <p className="text-lg font-extrabold tabular-nums">{valid ? fmtNum(Math.round((best * pct) / 100 / (unit === 'kg' ? 2.5 : 5)) * (unit === 'kg' ? 2.5 : 5), 1) : '–'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
