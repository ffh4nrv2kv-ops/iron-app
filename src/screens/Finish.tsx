import { motion } from 'framer-motion';
import { Trophy, Clock, Dumbbell, Layers, Share2, Download, Copy, Home, ImagePlus } from 'lucide-react';
import { PostComposer } from '../components/PostComposer';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName, muscleName } from '../lib/i18n';
import { nav } from '../lib/router';
import { Button, Confetti, Counter, Empty, toast } from '../components/ui';
import { MuscleMap } from '../components/MuscleMap';
import { capFirst, finished, fmtMin, fmtW, getExercise, muscleLoad, prsInWorkout, toUnit, workoutMuscles, workoutSets, workoutVolume, fmtDate, downloadFile } from '../lib/utils';

export default function Finish({ id }: { id: string }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const w = s.workouts.find((x) => x.id === id);
  const [fire, setFire] = useState(0);
  const [postOpen, setPostOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const prs = useMemo(() => (w ? prsInWorkout(finished(s.workouts).filter((x) => x.startedAt < w.startedAt), w) : []), [s.workouts, w]);
  useEffect(() => { const tm = setTimeout(() => setFire(1), 300); return () => clearTimeout(tm); }, []);
  if (!w) return <Empty icon={<Dumbbell size={28} />} title={t('Passet hittades inte', 'Workout not found')} body="" action={<Button onClick={() => nav('/', true)}>{t('Till start', 'Go home')}</Button>} />;

  const vol = workoutVolume(w);
  const dur = (w.finishedAt || Date.now()) - w.startedAt;
  const muscles = workoutMuscles(w, s.customExercises);
  const load = muscleLoad([w], 0, s.customExercises);
  const max = Math.max(1, ...Object.values(load).map((v) => v || 0));
  const norm = Object.fromEntries(Object.entries(load).map(([k, v]) => [k, (v || 0) / max]));
  const count = finished(s.workouts).length;

  const summaryText = () => [
    `💪 ${w.name} – IRON`,
    `⏱ ${fmtMin(dur)} · 🏋️ ${Math.round(toUnit(vol, unit)).toLocaleString('sv-SE')} ${unit} · ${workoutSets(w)} set`,
    ...w.exercises.map((e) => { const best = [...e.sets].sort((a, b) => b.weight - a.weight)[0]; return `• ${exName(getExercise(e.exerciseId, s.customExercises), lang)}: ${e.sets.length} × ${best ? (best.weight ? fmtW(best.weight, unit) + ' × ' + best.reps : best.reps + ' reps') : ''}`; }),
    prs.length ? `🏆 ${prs.length} ${t('nya PR', 'new PRs')}` : '',
  ].filter(Boolean).join('\n');

  const drawCard = (): Promise<Blob | null> => new Promise((resolve) => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
    const g = c.getContext('2d')!;
    const grad = g.createLinearGradient(0, 0, 1080, 1350); grad.addColorStop(0, '#1A1A1F'); grad.addColorStop(1, '#09090B');
    g.fillStyle = grad; g.fillRect(0, 0, 1080, 1350);
    const glow = g.createRadialGradient(900, 150, 10, 900, 150, 600); glow.addColorStop(0, 'rgba(255,90,31,0.55)'); glow.addColorStop(1, 'rgba(255,90,31,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = '#FF5A1F'; g.font = '900 54px Inter, sans-serif'; g.fillText('IRON', 80, 130);
    g.fillStyle = '#A1A1AA'; g.font = '600 34px Inter, sans-serif'; g.fillText(fmtDate(w.startedAt, lang, { weekday: 'long', day: 'numeric', month: 'long' }), 80, 190);
    g.fillStyle = '#FFFFFF'; g.font = '900 96px Inter, sans-serif'; g.fillText(w.name.slice(0, 18), 80, 320);
    const stats = [[t('Tid', 'Time'), fmtMin(dur)], [t('Volym', 'Volume'), `${Math.round(toUnit(vol, unit)).toLocaleString('sv-SE')} ${unit}`], ['Set', String(workoutSets(w))], ['PR', String(prs.length)]];
    stats.forEach(([l, v], i) => {
      const x = 80 + (i % 2) * 470, y = 440 + Math.floor(i / 2) * 200;
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.roundRect(x, y, 440, 170, 36); g.fill();
      g.fillStyle = '#A1A1AA'; g.font = '700 30px Inter, sans-serif'; g.fillText(l.toUpperCase(), x + 36, y + 60);
      g.fillStyle = i === 3 && prs.length ? '#FF5A1F' : '#FFFFFF'; g.font = '900 64px Inter, sans-serif'; g.fillText(v, x + 36, y + 136);
    });
    g.font = '600 36px Inter, sans-serif';
    w.exercises.slice(0, 6).forEach((e, i) => {
      g.fillStyle = '#E4E4E7';
      const best = [...e.sets].sort((a, b) => b.weight - a.weight)[0];
      g.fillText(`${exName(getExercise(e.exerciseId, s.customExercises), lang).slice(0, 30)}`, 80, 900 + i * 62);
      g.fillStyle = '#FF7A45';
      const txt = best ? (best.weight ? `${fmtW(best.weight, unit)} × ${best.reps}` : `${best.reps} reps`) : '';
      g.fillText(txt, 1000 - g.measureText(txt).width, 900 + i * 62);
    });
    c.toBlob((b) => resolve(b), 'image/png');
  });

  const share = async () => {
    const blob = await drawCard();
    try {
      if (blob && navigator.canShare?.({ files: [new File([blob], 'iron.png', { type: 'image/png' })] })) {
        await navigator.share({ files: [new File([blob], 'iron-pass.png', { type: 'image/png' })], text: summaryText() });
        return;
      }
      if (navigator.share) { await navigator.share({ title: 'IRON', text: summaryText() }); return; }
    } catch { return; }
    await navigator.clipboard?.writeText(summaryText());
    toast(t('Sammanfattning kopierad', 'Summary copied'));
  };

  return (
    <div className="pt-safe-2 pb-10">
      <Confetti fire={fire} />
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="text-center mt-6">
        <div className="mx-auto h-20 w-20 rounded-[28px] bg-gradient-to-br from-accent-400 to-accent-600 grid place-items-center shadow-glow"><Trophy size={38} className="text-white" /></div>
        <h1 className="mt-5 text-3xl font-black tracking-tight">{t('Snyggt jobbat!', 'Great workout!')}</h1>
        <p className="mt-1 text-muted">{t(`Det här var ditt pass nummer ${count}.`, `That was workout number ${count}.`)}</p>
      </motion.div>

      <div ref={cardRef} className="mt-6 rounded-[28px] p-5 relative overflow-hidden bg-gradient-to-br from-card to-surface border border-line">
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/30 blur-3xl" />
        <p className="relative text-xs font-black tracking-[0.3em] text-accent">IRON</p>
        <h2 className="relative mt-1 text-2xl font-black">{w.name}</h2>
        <p className="relative text-sm text-muted ">{capFirst(fmtDate(w.startedAt, lang, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
        <div className="relative mt-4 grid grid-cols-2 gap-3">
          <Big icon={<Clock size={16} />} label={t('Tid', 'Duration')} value={fmtMin(dur)} />
          <Big icon={<Dumbbell size={16} />} label={t('Volym', 'Volume')} value={<><Counter value={Math.round(toUnit(vol, unit))} /> <span className="text-sm text-muted">{unit}</span></>} />
          <Big icon={<Layers size={16} />} label="Set" value={<Counter value={workoutSets(w)} />} />
          <Big icon={<Trophy size={16} />} label={t('Rekord', 'PRs')} value={<span className={prs.length ? 'text-accent' : ''}><Counter value={prs.length} /></span>} />
        </div>
        {prs.length > 0 && (
          <div className="relative mt-4 space-y-2">
            {prs.map((p, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.1 }} className="flex items-center gap-3 rounded-2xl bg-amber-400/10 p-3">
                <Trophy size={18} className="text-amber-400" />
                <p className="flex-1 text-sm font-semibold">{exName(getExercise(p.exerciseId, s.customExercises), lang)}</p>
                <p className="text-sm font-black tabular-nums">{p.kind === 'reps' ? `${p.value} reps` : p.kind === 'weight' ? fmtW(p.value, unit) : `1RM ${fmtW(p.value, unit)}`}</p>
              </motion.div>
            ))}
          </div>
        )}
        <div className="relative mt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2">{t('Tränade muskler', 'Muscles trained')}</p>
          <div className="flex flex-wrap gap-1.5 mb-3">{muscles.map((m) => <span key={m} className="rounded-full bg-accent/15 text-accent px-2.5 py-1 text-xs font-bold">{muscleName(m, lang)}</span>)}</div>
          <MuscleMap values={norm} height={190} lang={lang} />
        </div>
      </div>

      <Button className="mt-5" block size="lg" icon={<ImagePlus size={20} />} onClick={() => setPostOpen(true)}>{t('Dela i flödet', 'Share to feed')}</Button>
      <PostComposer open={postOpen} onClose={() => setPostOpen(false)} workoutId={w.id} />

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Button variant="secondary" icon={<Share2 size={18} />} onClick={share}>{t('Dela', 'Share')}</Button>
        <Button variant="secondary" icon={<Download size={18} />} onClick={async () => { const b = await drawCard(); if (b) { downloadFile(`iron-${w.name.toLowerCase().replace(/\s+/g, '-')}.png`, b); toast(t('Bild sparad', 'Image saved')); } }}>{t('Spara', 'Save')}</Button>
        <Button variant="secondary" icon={<Copy size={18} />} onClick={async () => { try { await navigator.clipboard.writeText(summaryText()); toast(t('Kopierat', 'Copied')); } catch { toast(t('Kunde inte kopiera', 'Could not copy'), 'err'); } }}>{t('Kopiera', 'Copy')}</Button>
      </div>
      <Button className="mt-3" block size="lg" icon={<Home size={20} />} onClick={() => nav('/', true)}>{t('Klar', 'Done')}</Button>
    </div>
  );
}

function Big({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-fg/[0.05] p-3.5">
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">{icon}{label}</p>
      <p className="mt-1 text-[26px] font-black tabular-nums leading-tight">{value}</p>
    </div>
  );
}
