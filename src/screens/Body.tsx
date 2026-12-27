import { Camera, Plus, Trash2, Scale, Ruler, Images } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Card, Chip, Confirm, Empty, Field, Header, Input, ProLock, Section, Segmented, Sheet, Stat, toast } from '../components/ui';
import { compressImage, dateKey, fmtDate, fmtNum, toUnit, fromUnit, cn } from '../lib/utils';
import * as A from '../lib/actions';
import type { BodyEntry, Photo } from '../lib/types';

type Metric = 'weight' | 'bodyFat' | 'chest' | 'waist' | 'arms' | 'legs';

export default function Body() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const [metric, setMetric] = useState<Metric>('weight');
  const [add, setAdd] = useState(false);
  const [tab, setTab] = useState<'stats' | 'photos'>('stats');
  const labels: Record<Metric, string> = { weight: t('Vikt', 'Weight'), bodyFat: t('Fett %', 'Body fat'), chest: t('Bröst', 'Chest'), waist: t('Midja', 'Waist'), arms: t('Armar', 'Arms'), legs: t('Ben', 'Legs') };
  const unitOf = (m: Metric) => (m === 'weight' ? unit : m === 'bodyFat' ? '%' : 'cm');
  const conv = (m: Metric, v: number) => (m === 'weight' ? toUnit(v, unit) : v);
  const data = s.body.filter((b) => b[metric] != null).map((b) => ({ d: fmtDate(b.date, lang), v: Math.round(conv(metric, b[metric] as number) * 10) / 10 }));
  const latest = (m: Metric) => { const arr = s.body.filter((b) => b[m] != null); return arr.length ? { v: arr[arr.length - 1][m] as number, first: arr[0][m] as number } : null; };

  return (
    <div>
      <Header title={t('Kropp', 'Body')} onBack={() => back('/progress')} right={<Button size="sm" icon={<Plus size={16} />} onClick={() => setAdd(true)}>{t('Logga', 'Log')}</Button>} />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'stats', label: t('Mått', 'Measurements') }, { value: 'photos', label: t('Progressbilder', 'Progress photos') }]} />
      {tab === 'stats' ? (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {(Object.keys(labels) as Metric[]).map((m) => {
              const l = latest(m);
              const d = l ? conv(m, l.v) - conv(m, l.first) : 0;
              return (
                <button key={m} onClick={() => setMetric(m)} className={cn('rounded-2xl p-3 text-left transition-colors', metric === m ? 'bg-accent/15 ring-2 ring-accent' : 'bg-fg/[0.05]')}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{labels[m]}</p>
                  <p className="text-lg font-black tabular-nums">{l ? fmtNum(conv(m, l.v), 1) : '–'}<span className="text-[11px] text-muted"> {unitOf(m)}</span></p>
                  {l && <p className={cn('text-[11px] font-semibold', d >= 0 ? 'text-emerald-500' : 'text-sky-400')}>{d >= 0 ? '+' : ''}{fmtNum(d, 1)}</p>}
                </button>
              );
            })}
          </div>
          <Card className="mt-3 !p-4">
            <p className="font-bold">{labels[metric]} <span className="text-muted font-semibold text-sm">({unitOf(metric)})</span></p>
            {data.length > 1 ? (
              <div className="h-52 mt-2 -ml-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data} margin={{ right: 8, top: 6 }}>
                    <defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#38BDF8" stopOpacity={0.45} /><stop offset="100%" stopColor="#38BDF8" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid vertical={false} stroke="rgb(var(--fg) / 0.06)" />
                    <XAxis dataKey="d" tickLine={false} axisLine={false} minTickGap={28} />
                    <YAxis tickLine={false} axisLine={false} domain={['dataMin - 1', 'dataMax + 1']} width={40} tickFormatter={(v) => fmtNum(v, 0)} />
                    <Tooltip contentStyle={{ background: 'rgb(var(--card))', border: '1px solid rgb(var(--fg) / 0.1)', borderRadius: 14, color: 'rgb(var(--fg))' }} formatter={(vv) => [`${fmtNum(Number(vv), 1)} ${unitOf(metric)}`, labels[metric]] as [string, string]} />
                    <Area type="monotone" dataKey="v" stroke="#38BDF8" strokeWidth={2.5} fill="url(#bg1)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="py-8 text-center text-sm text-muted">{t('Logga minst två mätningar för att se en trend.', 'Log at least two entries to see a trend.')}</p>}
          </Card>
          <Section title={t('Logg', 'Log')}>
            {s.body.length === 0 ? <Empty icon={<Scale size={26} />} title={t('Inga mätningar', 'No entries')} body={t('Börja med din kroppsvikt idag.', 'Start with your body weight today.')} action={<Button onClick={() => setAdd(true)}>{t('Logga vikt', 'Log weight')}</Button>} /> : (
              <div className="glass rounded-3xl divide-y divide-line">
                {[...s.body].reverse().slice(0, 15).map((b) => (
                  <div key={b.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="w-20 text-muted">{fmtDate(b.date, lang)}</span>
                    <span className="flex-1 font-semibold tabular-nums">{b.weight != null ? `${fmtNum(toUnit(b.weight, unit), 1)} ${unit}` : ''}{b.bodyFat != null ? ` · ${fmtNum(b.bodyFat, 1)} %` : ''}{b.waist != null ? ` · ${t('midja', 'waist')} ${fmtNum(b.waist, 1)}` : ''}</span>
                    <button onClick={() => { A.deleteBodyEntry(b.id); toast(t('Borttagen', 'Deleted'), 'info'); }} className="h-9 w-9 grid place-items-center rounded-xl text-muted hover:text-red-500" aria-label={t('Ta bort', 'Delete')}><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </>
      ) : (
        <ProLock locked={!s.pro.active} onUnlock={() => nav('/paywall')} label={t('Progressbilder ingår i IRON Pro', 'Progress photos are part of IRON Pro')}><Photos /></ProLock>
      )}
      <AddEntry open={add} onClose={() => setAdd(false)} />
    </div>
  );
}

function AddEntry({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useApp();
  const t = useT();
  const unit = s.settings.unit;
  const [v, setV] = useState<Record<string, string>>({});
  const [date, setDate] = useState(dateKey());
  const num = (k: string) => { const x = parseFloat((v[k] || '').replace(',', '.')); return isNaN(x) ? undefined : x; };
  const errs: Record<string, string | null> = {
    weight: v.weight && !(num('weight')! >= (unit === 'kg' ? 30 : 66) && num('weight')! <= (unit === 'kg' ? 300 : 660)) ? t('Orimlig vikt', 'Unrealistic weight') : null,
    bodyFat: v.bodyFat && !(num('bodyFat')! >= 3 && num('bodyFat')! <= 60) ? t('3–60 %', '3–60 %') : null,
  };
  const any = ['weight', 'bodyFat', 'chest', 'waist', 'arms', 'legs'].some((k) => num(k) != null);
  const valid = any && !Object.values(errs).some(Boolean) && !!date;
  const save = () => {
    const e: Omit<BodyEntry, 'id'> = { date };
    if (num('weight') != null) e.weight = Math.round(fromUnit(num('weight')!, unit) * 10) / 10;
    (['bodyFat', 'chest', 'waist', 'arms', 'legs'] as const).forEach((k) => { if (num(k) != null) e[k] = num(k); });
    A.addBodyEntry(e);
    toast(t('Mätning sparad', 'Entry saved'));
    setV({}); onClose();
  };
  const F = (k: string, label: string, u: string) => (
    <Field label={`${label} (${u})`} error={errs[k] || null}><Input inputMode="decimal" value={v[k] || ''} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} placeholder="–" /></Field>
  );
  return (
    <Sheet open={open} onClose={onClose} title={t('Ny mätning', 'New entry')}>
      <div className="space-y-3">
        <Field label={t('Datum', 'Date')}><Input type="date" value={date} max={dateKey()} onChange={(e) => setDate(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">{F('weight', t('Vikt', 'Weight'), unit)}{F('bodyFat', t('Fettprocent', 'Body fat'), '%')}</div>
        <p className="flex items-center gap-1.5 text-sm font-bold pt-2"><Ruler size={15} className="text-accent" />{t('Mått', 'Measurements')}</p>
        <div className="grid grid-cols-2 gap-3">{F('chest', t('Bröst', 'Chest'), 'cm')}{F('waist', t('Midja', 'Waist'), 'cm')}{F('arms', t('Armar', 'Arms'), 'cm')}{F('legs', t('Ben', 'Legs'), 'cm')}</div>
        <Button block size="lg" disabled={!valid} onClick={save}>{t('Spara', 'Save')}</Button>
        {!any && <p className="text-center text-xs text-muted">{t('Fyll i minst ett värde.', 'Fill in at least one value.')}</p>}
      </div>
    </Sheet>
  );
}

function Photos() {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const ref = useRef<HTMLInputElement>(null);
  const [pose, setPose] = useState<Photo['pose']>('front');
  const [cmp, setCmp] = useState<string[]>([]);
  const [del, setDel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const photos = useMemo(() => [...s.photos].sort((a, b) => a.date.localeCompare(b.date)), [s.photos]);
  const pick = (id: string) => setCmp((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x, id].slice(-2)));
  const pair = cmp.map((id) => photos.find((p) => p.id === id)).filter(Boolean) as Photo[];
  const onFile = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) { toast(t('Välj en bildfil', 'Choose an image file'), 'err'); return; }
    setBusy(true);
    try { const url = await compressImage(f); await A.addPhoto({ date: dateKey(), dataUrl: url, pose }); toast(t('Bild sparad', 'Photo saved')); }
    catch { toast(t('Kunde inte läsa bilden', 'Could not read image'), 'err'); }
    setBusy(false);
  };
  return (
    <div className="mt-4">
      <div className="flex gap-2">{(['front', 'side', 'back'] as const).map((p) => <Chip key={p} active={pose === p} onClick={() => setPose(p)}>{{ front: t('Framifrån', 'Front'), side: t('Sida', 'Side'), back: t('Bakifrån', 'Back') }[p]}</Chip>)}</div>
      <input ref={ref} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
      <Button className="mt-3" block size="lg" loading={busy} icon={<Camera size={19} />} onClick={() => ref.current?.click()}>{t('Ta / ladda upp bild', 'Take / upload photo')}</Button>
      <p className="mt-2 text-center text-[11px] text-muted">{t('Bilderna sparas privat på enheten (och i Supabase Storage när du är inloggad).', 'Photos are stored privately on device (and in Supabase Storage when signed in).')}</p>
      {pair.length === 2 && (
        <Card className="mt-4 !p-3">
          <p className="text-sm font-bold mb-2">{t('Jämförelse', 'Comparison')}</p>
          <div className="grid grid-cols-2 gap-2">
            {pair.map((p) => <figure key={p.id}><img src={p.dataUrl} alt="" className="aspect-[3/4] w-full object-cover rounded-2xl" /><figcaption className="mt-1 text-center text-xs font-semibold text-muted">{fmtDate(p.date, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</figcaption></figure>)}
          </div>
        </Card>
      )}
      {photos.length === 0 ? <Empty icon={<Images size={26} />} title={t('Inga bilder än', 'No photos yet')} body={t('Ta en bild var 2–4:e vecka i samma ljus för bästa jämförelse.', 'Take a photo every 2–4 weeks in the same light for the best comparison.')} /> : (
        <>
          <p className="mt-5 mb-2 text-sm text-muted">{t('Välj två bilder för att jämföra sida vid sida.', 'Select two photos to compare side by side.')}</p>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p) => (
              <div key={p.id} className="relative">
                <button onClick={() => pick(p.id)} className={cn('block w-full rounded-2xl overflow-hidden ring-2 transition', cmp.includes(p.id) ? 'ring-accent' : 'ring-transparent')} aria-pressed={cmp.includes(p.id)}>
                  <img src={p.dataUrl} alt={fmtDate(p.date, lang)} className="aspect-[3/4] w-full object-cover" />
                </button>
                <span className="absolute bottom-1.5 left-1.5 rounded-lg bg-black/60 px-1.5 text-[10px] font-semibold text-white">{fmtDate(p.date, lang)}</span>
                <button onClick={() => setDel(p.id)} className="absolute top-1.5 right-1.5 h-7 w-7 grid place-items-center rounded-lg bg-black/60 text-white" aria-label={t('Ta bort', 'Delete')}><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
        </>
      )}
      <Confirm open={!!del} onClose={() => setDel(null)} danger title={t('Ta bort bilden?', 'Delete photo?')} confirm={t('Ta bort', 'Delete')} cancel={t('Avbryt', 'Cancel')} onConfirm={() => { if (del) { A.deletePhoto(del); setCmp((x) => x.filter((i) => i !== del)); } }} />
    </div>
  );
}
