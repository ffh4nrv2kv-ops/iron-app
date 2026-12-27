import { motion } from 'framer-motion';
import { Mail, ChevronLeft, MailCheck, UserRound, Check } from 'lucide-react';
import { useState } from 'react';
import { useApp, update } from '../lib/store';
import { useT } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Field, Input, toast } from '../components/ui';
import { hasSupabase, sendMagicLink, signInWithGoogle } from '../lib/supabase';
import * as A from '../lib/actions';
import { cn, unsplash } from '../lib/utils';

export default function Auth() {
  const s = useApp();
  const t = useT();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [accepted, setAccepted] = useState(Boolean(s.profile.termsAcceptedAt));
  const [termsErr, setTermsErr] = useState(false);
  const [loading, setLoading] = useState<'mail' | 'google' | null>(null);
  const [sent, setSent] = useState(false);
  const err = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? t('Ange en giltig e-postadress', 'Enter a valid email address') : null;

  const ensureAccepted = () => {
    if (!accepted) {
      setTermsErr(true);
      toast(t('Godkänn användarvillkoren och integritetspolicyn först', 'Please accept the Terms and Privacy Policy first'), 'err');
      return false;
    }
    setTermsErr(false);
    return true;
  };

  const magic = async () => {
    setTouched(true);
    if (err || !ensureAccepted()) return;
    setLoading('mail');
    const r = await sendMagicLink(email.trim());
    setLoading(null);
    if (r.error) { toast(r.error, 'err'); return; }
    setSent(true);
  };

  const google = async () => {
    if (!ensureAccepted()) return;
    setLoading('google');
    const r = await signInWithGoogle();
    if (r.demo) {
      await new Promise((res) => setTimeout(res, 500));
      A.signInLocal('demo@iron.app', 'demo');
      A.updateProfile({ termsAcceptedAt: Date.now() });
      update({ welcomeDismissed: true });
      setLoading(null);
      toast(t('Inloggad i demoläge', 'Signed in (demo mode)'));
      nav(s.profile.onboarded ? '/' : '/onboarding', true);
      return;
    }
    setLoading(null);
    if (r.error) toast(r.error, 'err');
  };

  const confirmDemo = () => {
    A.signInLocal(email.trim(), 'demo');
    A.updateProfile({ termsAcceptedAt: Date.now() });
    update({ welcomeDismissed: true });
    toast(t('Inloggad!', 'Signed in!'));
    nav('/', true);
  };

  const startDemo = () => {
    A.enterDemoMode();
    toast(t('Demoläge aktiverat med 12 veckors exempeldata', 'Demo mode enabled with 12 weeks of sample data'), 'info');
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
            {!hasSupabase && (
              <>
                <p className="mt-3 text-xs text-muted">{t('Demoläge: ingen e-post skickas. Tryck nedan för att simulera att du öppnat länken.', 'Demo mode: no email is sent. Tap below to simulate opening the link.')}</p>
                <Button className="mt-4" block onClick={confirmDemo}>{t('Öppna inloggningslänken', 'Open sign-in link')}</Button>
              </>
            )}
            <Button className="mt-2" block variant="ghost" onClick={() => setSent(false)}>{t('Använd en annan e-post', 'Use another email')}</Button>
          </motion.div>
        ) : (
          <div className="mt-6 space-y-3">
            <Field label={t('E-post', 'Email')} error={touched ? err : null}>
              <Input type="email" inputMode="email" autoComplete="email" placeholder="namn@exempel.se" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && magic()} />
            </Field>

            <div className={cn('rounded-2xl p-3 border transition-colors', termsErr ? 'border-rose-500/60 bg-rose-500/10' : 'border-line bg-fg/[0.04]')}>
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={accepted}
                  onClick={() => { setAccepted((v) => !v); setTermsErr(false); }}
                  className={cn('mt-0.5 h-5 w-5 shrink-0 rounded-md border-2 grid place-items-center transition-colors', accepted ? 'bg-accent border-accent text-white' : 'border-fg/30')}
                >
                  {accepted && <Check size={13} strokeWidth={3} />}
                </button>
                <span className="text-xs leading-relaxed text-fg/85">
                  {t('Jag godkänner ', 'I agree to the ')}
                  <button type="button" onClick={() => nav('/legal/terms')} className="font-bold text-accent underline underline-offset-2">{t('Användarvillkoren', 'Terms of Service')}</button>
                  {t(' och ', ' and ')}
                  <button type="button" onClick={() => nav('/legal/privacy')} className="font-bold text-accent underline underline-offset-2">{t('Integritetspolicyn', 'Privacy Policy')}</button>
                  {t(' (GDPR).', ' (GDPR).')}
                </span>
              </label>
            </div>

            <Button block size="lg" loading={loading === 'mail'} icon={<Mail size={18} />} onClick={magic}>{t('Fortsätt med e-postlänk', 'Continue with email link')}</Button>
            <Button block size="lg" variant="secondary" loading={loading === 'google'} onClick={google}>{t('Fortsätt med Google', 'Continue with Google')}</Button>
            <Button block size="md" variant="ghost" icon={<UserRound size={17} />} onClick={startDemo}>{t('Testa i demoläge', 'Try demo mode')}</Button>
          </div>
        )}
      </div>
    </div>
  );
}
