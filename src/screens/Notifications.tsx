import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { Bell, BellRing, CheckCheck, Dumbbell, Flame, Moon, Pill, Trophy, Users, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { back } from '../lib/router';
import { Button, Card, Empty, Header, Input, Section, Segmented, Toggle, toast } from '../components/ui';
import { cn, relTime } from '../lib/utils';
import * as A from '../lib/actions';
import type { NotifKind } from '../lib/types';

const ICON: Record<NotifKind, { i: React.ReactNode; c: string }> = {
  workout: { i: <Dumbbell size={18} />, c: 'bg-accent/15 text-accent' },
  rest: { i: <Moon size={18} />, c: 'bg-indigo-500/15 text-indigo-400' },
  streak: { i: <Flame size={18} />, c: 'bg-orange-500/15 text-orange-400' },
  pr: { i: <Trophy size={18} />, c: 'bg-amber-400/15 text-amber-400' },
  supplement: { i: <Pill size={18} />, c: 'bg-emerald-500/15 text-emerald-500' },
  social: { i: <Users size={18} />, c: 'bg-sky-500/15 text-sky-400' },
  system: { i: <Sparkles size={18} />, c: 'bg-fuchsia-500/15 text-fuchsia-400' },
};

export default function Notifications() {
  const s = useApp();
  const t = useT();
  const [tab, setTab] = useState<'inbox' | 'prefs'>('inbox');
  const [perm, setPerm] = useState<string>('Notification' in window ? Notification.permission : 'unsupported');
  const unread = s.notifications.filter((n) => !n.read).length;
  const prefs: { k: keyof typeof s.settings.notif; sv: string; en: string; dSv: string; dEn: string }[] = [
    { k: 'workout', sv: 'Träningspåminnelser', en: 'Workout reminders', dSv: 'När det är dags för nästa pass', dEn: "When it's time for your next session" },
    { k: 'rest', sv: 'Vilodagsförslag', en: 'Rest-day suggestions', dSv: 'Efter flera hårda dagar i rad', dEn: 'After several hard days in a row' },
    { k: 'streak', sv: 'Streakskydd', en: 'Streak protection', dSv: 'Innan din streak bryts', dEn: 'Before your streak breaks' },
    { k: 'pr', sv: 'PR-firanden', en: 'PR celebrations', dSv: 'När du slår ett rekord', dEn: 'When you hit a record' },
    { k: 'supplement', sv: 'Tillskottspåminnelser', en: 'Supplement reminders', dSv: 'Kreatin och andra tillskott', dEn: 'Creatine and other supplements' },
  ];
  const ask = async () => {
    if (!('Notification' in window)) { toast(t('Stöds inte i den här webbläsaren. På iPhone: lägg till IRON på hemskärmen först.', 'Not supported here. On iPhone: add IRON to your Home Screen first.'), 'info'); return; }
    const p = await Notification.requestPermission();
    setPerm(p);
    toast(p === 'granted' ? t('Push-notiser aktiverade', 'Push notifications enabled') : t('Notiser nekades', 'Notifications denied'), p === 'granted' ? 'ok' : 'err');
  };
  return (
    <div>
      <Header title={t('Notiser', 'Notifications')} onBack={() => back('/')} right={tab === 'inbox' && unread > 0 ? <Button size="sm" variant="secondary" icon={<CheckCheck size={16} />} onClick={A.markAllRead}>{t('Läs alla', 'Read all')}</Button> : undefined} />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'inbox', label: t(`Inkorg${unread ? ` (${unread})` : ''}`, `Inbox${unread ? ` (${unread})` : ''}`) }, { value: 'prefs', label: t('Inställningar', 'Preferences') }]} />
      {tab === 'inbox' ? (
        s.notifications.length === 0 ? <Empty icon={<Bell size={26} />} title={t('Inga notiser', 'No notifications')} body={t('Här dyker påminnelser, PR och vänners aktivitet upp.', 'Reminders, PRs and friend activity show up here.')} /> : (
          <div className="mt-4 space-y-2">
            <AnimatePresence initial={false}>
              {s.notifications.map((n) => (
                <motion.div key={n.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -300 }} className="relative">
                  <div className="absolute inset-0 rounded-3xl bg-red-500/15 flex items-center justify-end pr-5 text-red-500"><Trash2 size={18} /></div>
                  <motion.button drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0.6, right: 0 }} onDragEnd={(_: unknown, i: PanInfo) => { if (i.offset.x < -100) A.deleteNotif(n.id); }}
                    onClick={() => A.markRead(n.id)} className={cn('relative w-full flex items-start gap-3 rounded-3xl p-4 text-left', n.read ? 'bg-surface border border-line' : 'glass')}>
                    <div className={cn('h-10 w-10 rounded-2xl grid place-items-center shrink-0', ICON[n.kind].c)}>{ICON[n.kind].i}</div>
                    <div className="flex-1 min-w-0">
                      <p className={cn('font-bold', n.read && 'font-semibold text-fg/80')}>{n.title}</p>
                      <p className="text-sm text-muted">{n.body}</p>
                      <p className="mt-1 text-[11px] text-muted">{relTime(n.date, s.settings.lang)}</p>
                    </div>
                    {!n.read && <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-accent shrink-0" aria-label={t('Oläst', 'Unread')} />}
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>
            <Button variant="ghost" block className="mt-2 text-muted" onClick={() => { A.clearNotifs(); toast(t('Notiser rensade', 'Cleared'), 'info'); }}>{t('Rensa alla', 'Clear all')}</Button>
          </div>
        )
      ) : (
        <>
          <Card className="mt-4 flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-accent/15 text-accent grid place-items-center"><BellRing size={20} /></div>
            <div className="flex-1"><p className="font-bold">{t('Push-notiser', 'Push notifications')}</p><p className="text-xs text-muted">{perm === 'granted' ? t('Aktiverade på den här enheten', 'Enabled on this device') : perm === 'denied' ? t('Blockerade i webbläsaren', 'Blocked in browser settings') : t('Få påminnelser även när appen är stängd', 'Get reminders even when the app is closed')}</p></div>
            {perm !== 'granted' ? <Button size="sm" onClick={ask} disabled={perm === 'denied'}>{t('Aktivera', 'Enable')}</Button> : <Button size="sm" variant="secondary" onClick={() => A.pushNotif('system', t('Testnotis från IRON 💪', 'Test notification from IRON 💪'), t('Allt fungerar!', 'Everything works!'))}>{t('Testa', 'Test')}</Button>}
          </Card>
          <Section title={t('Påminnelser', 'Reminders')}>
            <div className="glass rounded-3xl divide-y divide-line">
              {prefs.map((p) => (
                <div key={p.k} className="flex items-center gap-3 p-4">
                  <div className={cn('h-10 w-10 rounded-2xl grid place-items-center shrink-0', ICON[p.k].c)}>{ICON[p.k].i}</div>
                  <div className="flex-1"><p className="font-semibold">{t(p.sv, p.en)}</p><p className="text-xs text-muted">{t(p.dSv, p.dEn)}</p></div>
                  <Toggle label={t(p.sv, p.en)} checked={s.settings.notif[p.k]} onChange={(v) => A.updateSettings({ notif: { ...s.settings.notif, [p.k]: v } })} />
                </div>
              ))}
            </div>
          </Section>
          <Section title={t('Påminnelsetid', 'Reminder time')}>
            <Card className="flex items-center gap-3">
              <p className="flex-1 text-sm text-muted">{t('Dagliga påminnelser för träning och tillskott skickas efter denna tid.', 'Daily workout and supplement reminders are sent after this time.')}</p>
              <Input type="time" value={s.settings.reminderTime} onChange={(e) => e.target.value && A.updateSettings({ reminderTime: e.target.value })} className="w-32 text-center font-bold" aria-label={t('Påminnelsetid', 'Reminder time')} />
            </Card>
          </Section>
        </>
      )}
    </div>
  );
}
