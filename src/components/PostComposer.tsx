import { Camera, Globe, ImagePlus, Lock, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { Button, Sheet, toast } from './ui';
import { cn, compressImage, finished, fmtMin, fmtVol, prsInWorkout, workoutVolume } from '../lib/utils';
import * as A from '../lib/actions';

export function PostComposer({ open, onClose, workoutId }: { open: boolean; onClose: () => void; workoutId?: string }) {
  const s = useApp();
  const t = useT();
  const unit = s.settings.unit;
  const fileRef = useRef<HTMLInputElement>(null);
  const recent = finished(s.workouts).sort((a, b) => b.startedAt - a.startedAt).slice(0, 12);
  const defaultVis: 'public' | 'friends' = s.profile.isPrivate ? 'friends' : 'public';
  const [photo, setPhoto] = useState<string | undefined>();
  const [wid, setWid] = useState<string | undefined>(workoutId || recent[0]?.id);
  const [caption, setCaption] = useState('');
  const [vis, setVis] = useState<'public' | 'friends'>(defaultVis);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPhoto(undefined); setCaption(''); setVis(s.profile.isPrivate ? 'friends' : 'public');
    setWid(workoutId || finished(s.workouts).sort((a, b) => b.startedAt - a.startedAt)[0]?.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, workoutId]);

  const onFile = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { setPhoto(await compressImage(f, 1080, 0.78)); } catch { toast(t('Kunde inte läsa bilden', 'Could not read the image'), 'err'); }
    setBusy(false);
  };

  const publish = async () => {
    const w = recent.find((x) => x.id === wid);
    if (!w && !photo && !caption.trim()) { toast(t('Lägg till ett pass, en bild eller en bildtext', 'Add a workout, a photo or a caption'), 'info'); return; }
    const all = finished(s.workouts);
    const prs = w ? prsInWorkout(all.filter((x) => x.startedAt < w.startedAt), w).length : 0;
    setBusy(true);
    try {
      await A.addFeedPost({
        title: w ? w.name : caption.trim().slice(0, 40) || t('Mitt pass', 'My workout'),
        durationMin: w ? Math.max(1, Math.round(((w.finishedAt || w.startedAt) - w.startedAt) / 60000)) : 0,
        volume: w ? Math.round(workoutVolume(w)) : 0,
        prs,
        exercises: w ? w.exercises.map((e) => e.exerciseId) : [],
        image: photo,
        caption: caption.trim().slice(0, 300) || undefined,
        visibility: vis,
        workoutId: w?.id,
      });
      toast(vis === 'friends' ? t('Inlägget delades med dina vänner', 'Posted to your friends') : t('Inlägget delades i flödet', 'Posted to the feed'));
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('Nytt inlägg', 'New post')} full>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
      <button type="button" onClick={() => fileRef.current?.click()} className="relative mt-1 block w-full overflow-hidden rounded-3xl bg-fg/[0.05] border border-dashed border-line" style={{ aspectRatio: '4 / 3' }} aria-label={t('Lägg till bild', 'Add photo')}>
        {photo ? (
          <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted">
            <span className="h-14 w-14 rounded-2xl bg-accent/12 text-accent grid place-items-center"><ImagePlus size={26} /></span>
            <span className="font-semibold text-fg">{busy ? t('Laddar bild…', 'Loading photo…') : t('Lägg till bild', 'Add photo')}</span>
            <span className="text-xs">{t('Valfritt – välj från biblioteket eller ta en bild', 'Optional – choose from library or take a photo')}</span>
          </span>
        )}
        {photo && <span className="absolute bottom-3 right-3 rounded-full bg-black/60 text-white px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"><Camera size={14} />{t('Byt bild', 'Change photo')}</span>}
      </button>

      <p className="mt-5 mb-2 text-xs font-bold uppercase tracking-wider text-muted">{t('Koppla ett pass', 'Attach a workout')}</p>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
        <button type="button" onClick={() => setWid(undefined)} className={cn('shrink-0 rounded-2xl px-3.5 py-2.5 text-sm font-semibold', !wid ? 'bg-accent text-white' : 'bg-fg/[0.06]')}>
          {t('Inget pass', 'No workout')}
        </button>
        {recent.map((w) => {
          const prs = prsInWorkout(finished(s.workouts).filter((x) => x.startedAt < w.startedAt), w).length;
          return (
            <button type="button" key={w.id} onClick={() => setWid(w.id)} className={cn('shrink-0 rounded-2xl px-3.5 py-2 text-left min-w-[150px]', wid === w.id ? 'bg-accent text-white' : 'bg-fg/[0.06]')}>
              <span className="block text-sm font-bold truncate max-w-[160px]">{w.name}</span>
              <span className={cn('block text-xs tabular-nums', wid === w.id ? 'text-white/85' : 'text-muted')}>
                {fmtMin((w.finishedAt || w.startedAt) - w.startedAt)} · {fmtVol(workoutVolume(w), unit)}{prs > 0 && <> · <Trophy size={10} className="inline" /> {prs}</>}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-5 mb-2 text-xs font-bold uppercase tracking-wider text-muted">{t('Bildtext', 'Caption')}</p>
      <textarea value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} rows={3} placeholder={t('Skriv en bildtext…', 'Write a caption…')} aria-label={t('Bildtext', 'Caption')}
        className="w-full rounded-2xl bg-fg/[0.06] px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-accent/50 resize-none" />

      <p className="mt-4 mb-2 text-xs font-bold uppercase tracking-wider text-muted">{t('Vilka kan se inlägget?', 'Who can see this post?')}</p>
      <div className="grid grid-cols-2 gap-2">
        {([['public', <Globe size={18} key="g" />, t('Alla', 'Everyone'), t('Syns i det publika flödet', 'Visible in the public feed')], ['friends', <Lock size={18} key="l" />, t('Bara vänner', 'Friends only'), t('Bara ömsesidiga vänner', 'Only mutual friends')]] as const).map(([v, icon, label, sub]) => (
          <button type="button" key={v} onClick={() => setVis(v)} aria-pressed={vis === v} className={cn('rounded-2xl p-3 text-left border', vis === v ? 'border-accent bg-accent/10' : 'border-transparent bg-fg/[0.05]')}>
            <span className={cn('flex items-center gap-2 font-bold', vis === v ? 'text-accent' : 'text-fg')}>{icon}{label}</span>
            <span className="mt-1 block text-xs text-muted">{sub}</span>
          </button>
        ))}
      </div>
      {s.profile.isPrivate && <p className="mt-2 text-xs text-muted">{t('Ditt konto är privat, så nya inlägg föreslås som Bara vänner.', 'Your account is private, so new posts default to Friends only.')}</p>}

      <Button className="mt-5" block size="lg" onClick={publish} disabled={busy}>{t('Dela inlägg', 'Share post')}</Button>
    </Sheet>
  );
}
