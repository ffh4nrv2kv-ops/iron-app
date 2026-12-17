import { Globe, Lock, Bell, ChevronRight, Camera, LogIn, LogOut, Scale, Settings as Cog, Sparkles, Users, Utensils, History, Wand2, Pencil, Award } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { nav } from '../lib/router';
import { Avatar, Button, Card, Chip, Field, Header, Input, Sheet, Stat, toast } from '../components/ui';
import { allPRs, compressImage, finished, fmtBig, toUnit, workoutVolume, streakDays, cn, fmtNum } from '../lib/utils';
import * as A from '../lib/actions';
import { signOut, uploadToStorage } from '../lib/supabase';
import type { Goal } from '../lib/types';
import { useBadges } from './Social';
import { targets } from '../lib/plan';

export default function Profile() {
  const s = useApp();
  const t = useT();
  const unit = s.settings.unit;
  const fileRef = useRef<HTMLInputElement>(null);
  const [edit, setEdit] = useState(false);
  const fin = useMemo(() => finished(s.workouts), [s.workouts]);
  const vol = fin.reduce((a, w) => a + workoutVolume(w), 0);
  const prs = useMemo(() => allPRs(s.workouts).length, [s.workouts]);
  const badges = useBadges();
  const tg = targets(s.profile);
  const goalName = { strength: t('Styrka', 'Strength'), muscle: t('Muskelbygge', 'Build muscle'), fatloss: t('Fettförbränning', 'Fat loss'), fitness: t('Kondition', 'Fitness') }[s.profile.goal];
  const loggedIn = s.auth.mode !== 'guest';

  const onAvatar = async (f?: File) => {
    if (!f) return;
    try { const url = await compressImage(f, 400, 0.85); A.updateProfile({ avatar: url }); uploadToStorage('avatars', `${s.auth.userId || 'local'}/avatar.jpg`, url); toast(t('Profilbild uppdaterad', 'Avatar updated')); }
    catch { toast(t('Kunde inte läsa bilden', 'Could not read image'), 'err'); }
  };

  const links = [
    { icon: <History size={18} />, label: t('Historik', 'History'), to: '/history', sub: `${fin.length} ${t('pass', 'workouts')}` },
    { icon: <Scale size={18} />, label: t('Kropp & progressbilder', 'Body & photos'), to: '/body' },
    { icon: <Utensils size={18} />, label: t('Kost & tillskott', 'Nutrition & supplements'), to: '/nutrition', sub: `${tg.protein} g protein` },
    { icon: <Users size={18} />, label: t('Gemenskap', 'Community'), to: '/social', sub: `${s.friends.filter((f) => f.following && f.followsYou).length} ${t('vänner', 'friends')}` },
    { icon: <Award size={18} />, label: t('Märken & utmaningar', 'Badges & challenges'), to: '/social?tab=badges', sub: `${badges.filter((b) => b.got).length}/${badges.length}` },
    { icon: <Bell size={18} />, label: t('Notiser', 'Notifications'), to: '/notifications' },
    { icon: <Wand2 size={18} />, label: t('Anpassa IRON (onboarding)', 'Personalise IRON (onboarding)'), to: '/onboarding' },
    { icon: <Cog size={18} />, label: t('Inställningar', 'Settings'), to: '/settings' },
  ];

  return (
    <div>
      <Header title={t('Profil', 'Profile')} right={<button className="h-11 w-11 grid place-items-center rounded-2xl bg-fg/[0.06]" onClick={() => nav('/settings')} aria-label={t('Inställningar', 'Settings')}><Cog size={19} /></button>} />
      <div className="flex items-center gap-4">
        <button className="relative" onClick={() => fileRef.current?.click()} aria-label={t('Byt profilbild', 'Change avatar')}>
          <Avatar src={s.profile.avatar} name={s.profile.name || 'IRON'} size={84} />
          <span className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-accent text-white grid place-items-center border-4 border-bg"><Camera size={14} /></span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onAvatar(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-black truncate">{s.profile.name || t('Atlet', 'Athlete')}</h2>
          <p className="text-sm text-muted truncate">{loggedIn ? s.auth.email || s.profile.email : t('Inte inloggad · lokalt konto', 'Not signed in · local account')}</p>
          <div className="mt-1.5 flex gap-1.5">
            {s.pro.active ? <span className="rounded-full bg-gradient-to-r from-accent-400 to-accent-600 text-white px-2.5 py-0.5 text-xs font-black">PRO</span> : <button onClick={() => nav('/paywall')} className="rounded-full bg-accent/15 text-accent px-2.5 py-0.5 text-xs font-bold inline-flex items-center gap-1"><Sparkles size={11} />{t('Uppgradera', 'Upgrade')}</button>}
            <button onClick={() => nav('/settings')} className="rounded-full bg-fg/[0.08] px-2.5 py-0.5 text-xs font-bold inline-flex items-center gap-1">{s.profile.isPrivate ? <Lock size={11} /> : <Globe size={11} />}{s.profile.isPrivate ? t('Privat konto', 'Private account') : t('Publikt konto', 'Public account')}</button>
            <span className="rounded-full bg-fg/[0.08] px-2.5 py-0.5 text-xs font-bold">🔥 {streakDays(s.workouts)}</span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <Stat label={t('Pass', 'Workouts')} value={fin.length} />
        <Stat label={t('Volym', 'Volume')} value={fmtBig(toUnit(vol, unit))} sub={unit} />
        <Stat label="PR" value={prs} />
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between"><p className="font-bold">{t('Om mig', 'About me')}</p><button className="h-9 px-3 rounded-xl bg-fg/[0.06] text-sm font-semibold inline-flex items-center gap-1.5" onClick={() => setEdit(true)}><Pencil size={14} />{t('Redigera', 'Edit')}</button></div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div><p className="text-xs text-muted">{t('Längd', 'Height')}</p><p className="font-extrabold tabular-nums">{s.profile.height} cm</p></div>
          <div><p className="text-xs text-muted">{t('Vikt', 'Weight')}</p><p className="font-extrabold tabular-nums">{fmtNum(toUnit(s.profile.weight, unit), 1)} {unit}</p></div>
          <div><p className="text-xs text-muted">{t('Mål', 'Goal')}</p><p className="font-extrabold">{goalName}</p></div>
        </div>
      </Card>

      {!loggedIn && (
        <Card className="mt-4 flex items-center gap-3 bg-gradient-to-br from-accent/15 to-transparent">
          <div className="flex-1"><p className="font-bold">{t('Spara din data i molnet', 'Back up your data')}</p><p className="text-sm text-muted">{t('Logga in för synk mellan enheter.', 'Sign in to sync across devices.')}</p></div>
          <Button size="sm" icon={<LogIn size={16} />} onClick={() => nav('/auth')}>{t('Logga in', 'Sign in')}</Button>
        </Card>
      )}

      <div className="mt-4 glass rounded-3xl divide-y divide-line overflow-hidden">
        {links.map((l) => (
          <button key={l.to} onClick={() => nav(l.to)} className="w-full flex items-center gap-3 px-4 min-h-[58px] text-left">
            <span className="h-9 w-9 rounded-xl bg-fg/[0.06] grid place-items-center text-accent">{l.icon}</span>
            <span className="flex-1 font-semibold">{l.label}</span>
            {l.sub && <span className="text-xs text-muted">{l.sub}</span>}
            <ChevronRight size={18} className="text-muted" />
          </button>
        ))}
      </div>
      {loggedIn && <Button className="mt-4" variant="secondary" block icon={<LogOut size={18} />} onClick={async () => { await signOut(); A.signOutLocal(); toast(t('Utloggad', 'Signed out'), 'info'); }}>{t('Logga ut', 'Sign out')}</Button>}
      <EditProfile open={edit} onClose={() => setEdit(false)} />
    </div>
  );
}

function EditProfile({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useApp();
  const t = useT();
  const unit = s.settings.unit;
  const [name, setName] = useState(s.profile.name);
  const [height, setHeight] = useState(String(s.profile.height));
  const [weight, setWeight] = useState(fmtNum(toUnit(s.profile.weight, unit), 1).replace(/\s/g, ''));
  const [goal, setGoal] = useState<Goal>(s.profile.goal);
  const h = parseFloat(height.replace(',', '.')), w = parseFloat(weight.replace(',', '.'));
  const wKg = unit === 'kg' ? w : w / 2.20462;
  const errs = { name: !name.trim() ? t('Ange namn', 'Enter name') : null, height: !(h >= 120 && h <= 230) ? '120–230 cm' : null, weight: !(wKg >= 30 && wKg <= 300) ? t('Orimlig vikt', 'Unrealistic weight') : null };
  const ok = !errs.name && !errs.height && !errs.weight;
  return (
    <Sheet open={open} onClose={onClose} title={t('Redigera profil', 'Edit profile')}>
      <div className="space-y-3">
        <Field label={t('Namn', 'Name')} error={errs.name}><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Längd (cm)', 'Height (cm)')} error={errs.height}><Input inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} /></Field>
          <Field label={t(`Vikt (${unit})`, `Weight (${unit})`)} error={errs.weight}><Input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} /></Field>
        </div>
        <div><p className="mb-1.5 text-[13px] font-semibold text-muted">{t('Mål', 'Goal')}</p>
          <div className="flex flex-wrap gap-2">{([['strength', t('Styrka', 'Strength')], ['muscle', t('Muskelbygge', 'Muscle')], ['fatloss', t('Fettförbränning', 'Fat loss')], ['fitness', t('Kondition', 'Fitness')]] as [Goal, string][]).map(([g, l]) => <Chip key={g} active={goal === g} onClick={() => setGoal(g)}>{l}</Chip>)}</div></div>
        <Button block size="lg" disabled={!ok} className={cn(!ok && 'opacity-50')} onClick={() => {
          const kg = Math.round(wKg * 10) / 10;
          if (Math.abs(kg - s.profile.weight) > 0.05) A.addBodyEntry({ date: new Date().toISOString().slice(0, 10), weight: kg });
          A.updateProfile({ name: name.trim(), height: h, weight: kg, goal }); toast(t('Profil sparad', 'Profile saved')); onClose();
        }}>{t('Spara', 'Save')}</Button>
      </div>
    </Sheet>
  );
}
