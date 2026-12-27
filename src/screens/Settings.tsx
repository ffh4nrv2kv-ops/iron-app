import { ChevronRight, Download, Globe, Moon, Ruler, Timer, Trash2, RotateCcw, Volume2, Vibrate, Bell, Lock, Sparkles, Cloud, Info, Sun, Shield, FileText } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Confirm, Header, Section, Segmented, Toggle, toast } from '../components/ui';
import { downloadFile, fmtTimer, dateKey, relTime, cn } from '../lib/utils';
import * as A from '../lib/actions';
import { hasSupabase } from '../lib/supabase';
import { syncNow } from '../lib/sync';

export default function Settings() {
  const s = useApp();
  const t = useT();
  const [del, setDel] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reset, setReset] = useState(false);
  const st = s.settings;
  const isCloud = hasSupabase && s.auth.mode === 'supabase';

  const handleDeleteAccount = async () => {
    setDeleting(true);
    if (isCloud) {
      const res = await A.deleteAccountCloud();
      setDeleting(false);
      if (!res.ok) {
        toast(res.error || t('Kunde inte radera kontot just nu. Försök igen.', 'Could not delete account right now. Please try again.'), 'err');
        return;
      }
      toast(t('Ditt konto och all din data har raderats permanent', 'Your account and all data have been permanently deleted'), 'info');
      nav('/auth', true);
      return;
    }
    A.deleteAccount(false);
    setDeleting(false);
    toast(t('Kontot raderat', 'Account deleted'), 'info');
    nav('/onboarding', true);
  };

  return (
    <div>
      <Header title={t('Inställningar', 'Settings')} onBack={() => back('/profile')} />
      <Section title={t('Allmänt', 'General')} className="!mt-2">
        <Group>
          <Row icon={<Ruler size={18} />} label={t('Enhet', 'Units')}><Segmented className="w-36" value={st.unit} onChange={(v) => { A.updateSettings({ unit: v }); toast(v === 'kg' ? t('Vikter visas i kg', 'Weights shown in kg') : t('Vikter visas i lbs', 'Weights shown in lbs')); }} options={[{ value: 'kg', label: 'kg' }, { value: 'lbs', label: 'lbs' }]} /></Row>
          <Row icon={<Globe size={18} />} label={t('Språk', 'Language')}><Segmented className="w-40" value={st.lang} onChange={(v) => A.updateSettings({ lang: v })} options={[{ value: 'sv', label: 'Svenska' }, { value: 'en', label: 'English' }]} /></Row>
          <Row icon={st.theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />} label={t('Tema', 'Theme')}><Segmented className="w-40" value={st.theme} onChange={(v) => A.updateSettings({ theme: v })} options={[{ value: 'dark', label: t('Mörkt', 'Dark') }, { value: 'light', label: t('Ljust', 'Light') }]} /></Row>
        </Group>
      </Section>
      <Section title={t('Träning', 'Training')}>
        <Group>
          <Row icon={<Timer size={18} />} label={t('Standardvila', 'Default rest')}>
            <div className="flex items-center gap-1">
              <button className="h-9 w-9 rounded-xl bg-fg/[0.07] font-bold" onClick={() => A.updateSettings({ defaultRest: Math.max(15, st.defaultRest - 15) })} aria-label="-15s">−</button>
              <span className="w-14 text-center font-black tabular-nums">{fmtTimer(st.defaultRest)}</span>
              <button className="h-9 w-9 rounded-xl bg-fg/[0.07] font-bold" onClick={() => A.updateSettings({ defaultRest: Math.min(600, st.defaultRest + 15) })} aria-label="+15s">+</button>
            </div>
          </Row>
          <Row icon={<Volume2 size={18} />} label={t('Ljud vid vilans slut', 'Sound when rest ends')}><Toggle label="sound" checked={st.sound} onChange={(v) => A.updateSettings({ sound: v })} /></Row>
          <Row icon={<Vibrate size={18} />} label={t('Vibration', 'Vibration')}><Toggle label="vibration" checked={st.vibration} onChange={(v) => A.updateSettings({ vibration: v })} /></Row>
          <Row icon={<Bell size={18} />} label={t('Notiser', 'Notifications')} onClick={() => nav('/notifications')}><ChevronRight size={18} className="text-muted" /></Row>
        </Group>
      </Section>
      <Section title={t('Integritet', 'Privacy')}>
        <Group>
          <Row icon={s.profile.isPrivate ? <Lock size={18} /> : <Globe size={18} />} label={s.profile.isPrivate ? t('Privat konto', 'Private account') : t('Publikt konto', 'Public account')}>
            <Toggle label={t('Privat konto', 'Private account')} checked={!!s.profile.isPrivate} onChange={(v) => { A.setAccountPrivate(v); toast(v ? t('Kontot är nu privat', 'Account is now private') : t('Kontot är nu publikt', 'Account is now public')); }} />
          </Row>
        </Group>
        <p className="mt-2 px-1 text-xs text-muted leading-relaxed">
          {s.profile.isPrivate
            ? t('Privat konto: bara ömsesidiga vänner kan se din profil, dina pass och dina inlägg. Nya inlägg blir Bara vänner som standard.', 'Private account: only mutual friends can see your profile, workouts and posts. New posts default to Friends only.')
            : t('Publikt konto: alla kan se din profil och dina publika inlägg. Inlägg märkta Bara vänner syns bara för ömsesidiga vänner.', 'Public account: anyone can see your profile and public posts. Posts marked Friends only are visible only to mutual friends.')}
        </p>
      </Section>

      <Section title={t('Konto & data', 'Account & data')}>
        <Group>
          <Row icon={<Sparkles size={18} />} label="IRON Pro" onClick={() => nav('/paywall')}><span className={cn('text-sm font-bold', s.pro.active ? 'text-accent' : 'text-muted')}>{s.pro.active ? t('Aktiv', 'Active') : t('Uppgradera', 'Upgrade')}</span></Row>
          <Row icon={<Cloud size={18} />} label={t('Synk', 'Sync')} onClick={async () => { const r = await syncNow(); toast(r.reason === 'offline' ? t('Offline – synkas när du är online', 'Offline – will sync when online') : isCloud ? t('Molnsynk klar', 'Cloud sync complete') : t('Sparat lokalt på enheten', 'Saved locally on device')); }}>
            <span className="text-xs text-muted text-right">{s.syncQueue.length ? t(`${s.syncQueue.length} i kö`, `${s.syncQueue.length} queued`) : s.lastSync ? relTime(s.lastSync, st.lang) : t('Lokalt', 'Local')}</span>
          </Row>
          <Row icon={<Download size={18} />} label={t('Exportera data (CSV)', 'Export data (CSV)')} onClick={() => { downloadFile(`iron-export-${dateKey()}.csv`, A.exportCSV(), 'text/csv;charset=utf-8'); toast(t('CSV nedladdad', 'CSV downloaded')); }}><ChevronRight size={18} className="text-muted" /></Row>
          {!isCloud && <Row icon={<RotateCcw size={18} />} label={t('Återställ demodata', 'Reset demo data')} onClick={() => setReset(true)}><ChevronRight size={18} className="text-muted" /></Row>}
        </Group>
      </Section>

      <Section title={t('Juridik & GDPR', 'Legal & GDPR')}>
        <Group>
          <Row icon={<Shield size={18} />} label={t('Integritetspolicy', 'Privacy Policy')} onClick={() => nav('/legal/privacy')}><ChevronRight size={18} className="text-muted" /></Row>
          <Row icon={<FileText size={18} />} label={t('Användarvillkor', 'Terms of Service')} onClick={() => nav('/legal/terms')}><ChevronRight size={18} className="text-muted" /></Row>
        </Group>
        <Button className="mt-4" variant="danger" block loading={deleting} icon={<Trash2 size={18} />} onClick={() => setDel(true)}>{t('Radera konto', 'Delete account')}</Button>
      </Section>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted"><Info size={13} />IRON 1.0 · {isCloud ? 'Supabase' : hasSupabase ? t('Demoläge', 'Demo mode') : t('Offline-läge', 'Offline mode')}</p>

      <Confirm
        open={del}
        onClose={() => setDel(false)}
        danger
        title={t('Radera kontot permanent?', 'Permanently delete account?')}
        body={isCloud
          ? t('Ditt konto, alla träningspass, rutiner, kroppsmått, progressbilder i lagringen och inlägg i flödet raderas permanent från både molnet och denna enhet. Detta kan inte ångras.', 'Your account, all workouts, routines, measurements, stored progress photos and feed posts will be permanently deleted from the cloud and this device. This cannot be undone.')
          : t('All din data – pass, rutiner, mått och bilder – raderas permanent från enheten.', 'All your data – workouts, routines, measurements and photos – is permanently deleted from this device.')}
        confirm={t('Radera permanent', 'Delete permanently')}
        cancel={t('Avbryt', 'Cancel')}
        onConfirm={handleDeleteAccount}
      />
      <Confirm open={reset} onClose={() => setReset(false)} title={t('Återställ demodata?', 'Reset demo data?')} body={t('Din nuvarande data ersätts med 12 veckors demohistorik.', 'Your current data is replaced with 12 weeks of demo history.')} confirm={t('Återställ', 'Reset')} cancel={t('Avbryt', 'Cancel')}
        onConfirm={() => { A.deleteAccount(true); toast(t('Demodata återställd', 'Demo data restored')); nav('/', true); }} />
    </div>
  );
}

function Group({ children }: { children: React.ReactNode }) { return <div className="glass rounded-3xl divide-y divide-line overflow-hidden">{children}</div>; }
function Row({ icon, label, children, onClick }: { icon: React.ReactNode; label: string; children?: React.ReactNode; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return <Tag onClick={onClick} className="w-full flex items-center gap-3 px-4 min-h-[58px] text-left"><span className="text-accent">{icon}</span><span className="flex-1 font-semibold">{label}</span>{children}</Tag>;
}
