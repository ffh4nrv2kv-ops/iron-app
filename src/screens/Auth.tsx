import { motion } from 'framer-motion';
import { Mail, ChevronLeft, MailCheck, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Field, Input, toast } from '../components/ui';
import { hasSupabase, sendMagicLink, signInWithGoogle } from '../lib/supabase';
import * as A from '../lib/actions';
import { update } from '../lib/store';
import { unsplash } from '../lib/utils';

export default function Auth() {
  const s = useApp();
  const t = useT();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState<'mail' | 'google' | null>(null);
  const [sent, setSent] = useState(false);
  const err = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? t('Ange en giltig e-postadress', 'Enter a valid email address') : null;

  const magic = async () => {
    setTouched(true);
    if (err) return;
    setLoading('mail');
    const r = await sendMagicLink(email.trim());
    setLoading(null);
    if (r.error) { toast(r.error, 'err'); return; }
    setSent(true);
  };
  const google = async () => {
    setLoading('google');
    const r = await signInWithGoogle();
    if (r.demo) {
      await new Promise((res) => setTimeout(res, 700));
      A.signInLocal('saymon@gmail.com', 'demo');
      update({ welcomeDismissed: true });
      setLoading(null);
      toast(t('Inloggad med Google (demoläge)', 'Signed in with Google (demo mode)'));
      nav(s.profile.onboarded ? '/' : '/onboarding', true);
      return;
    }
    setLoading(null);
    if (r.error) toast(r.error, 'err');
  };
  const confirmDemo = () => {
    A.signInLocal(email.trim(), 'demo');
    update({ welcomeDismissed: true });
    toast(t('Inloggad!', 'Signed in!'));
    nav('/', true);
  };

  return (
    <div className="-mx-4 min-h-[100dvh] relative flex flex-col">
      <img src={unsplash('1517963879433-6ad2b056d712', 1000)} alt="" className="absolute inset-0 h-[55%] w-full object-cover" />
      <div className="absolute inset-0 h-[55%] bg-gradient-to-b from-black/30 via-black/40 to-bg" />
      <div className="relative pt-safe px-4"><button className="mt-2 h-11 w-11 grid place-items-center rounded-2xl bg-black/40 text-white backdrop-blur" onClick={() => back('/')} aria-label={t('Tillbaka', 'Back')}><ChevronLeft size={22} /></button></div>
      <div className="relative mt-auto px-5 pb-safe-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-sm font-black tracking-[0.35em] text-accent">IRON</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight leading-[1.05]">{t('Starkare. Varje vecka.', 'Stronger. Every week.')}</h1>
          <p className="mt-2 text-muted">{t('Logga in för att synka dina pass mellan enheter och träna med vänner.', 'Sign in to sync workouts across devices and train with friends.')}</p>
        </motion.div>

        {sent ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mt-6 rounded-3xl glass p-5 text-center">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/15 text-emerald-500 grid place-items-center"><MailCheck size={26} /></div>
            <h2 className="mt-3 text-lg font-bold">{t('Kolla din inkorg', 'Check your inbox')}</h2>
            <p className="mt-1 text-sm text-muted">{t(`Vi har skickat en inloggningslänk till ${email}.`, `We sent a sign-in link to ${email}.`)}</p>
            {!hasSupabase && <>
              <p className="mt-3 text-xs text-muted">{t('Demoläge: ingen e-post skickas. Tryck nedan för att simulera att du öppnat länken.', 'Demo mode: no email is sent. Tap below to simulate opening the link.')}</p>
              <Button className="mt-3" block onClick={confirmDemo}>{t('Öppna inloggningslänken', 'Open sign-in link')}</Button>
            </>}
            <Button className="mt-2" variant="ghost" block onClick={() => setSent(false)}>{t('Använd en annan e-post', 'Use another email')}</Button>
          </motion.div>
        ) : (
          <div className="mt-6 space-y-3">
            <Button block size="lg" variant="secondary" className="!bg-white !text-zinc-900" loading={loading === 'google'} onClick={google}
              icon={<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>}>
              {t('Fortsätt med Google', 'Continue with Google')}
            </Button>
            <div className="flex items-center gap-3 text-xs text-muted"><div className="h-px flex-1 bg-fg/10" />{t('eller', 'or')}<div className="h-px flex-1 bg-fg/10" /></div>
            <Field label={t('E-post', 'Email')} error={touched ? err : null}>
              <Input type="email" autoComplete="email" inputMode="email" placeholder="namn@exempel.se" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && magic()} />
            </Field>
            <Button block size="lg" icon={<Mail size={19} />} loading={loading === 'mail'} onClick={magic}>{t('Skicka magisk länk', 'Send magic link')}</Button>
            <Button block variant="ghost" icon={<UserRound size={18} />} onClick={() => { update({ welcomeDismissed: true }); nav('/', true); }}>{t('Fortsätt utan konto', 'Continue without account')}</Button>
            <p className="text-center text-[11px] text-muted">{hasSupabase ? t('Säker inloggning via Supabase.', 'Secure sign-in via Supabase.') : t('Demoläge – all data sparas lokalt på enheten.', 'Demo mode – all data is stored locally on this device.')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
