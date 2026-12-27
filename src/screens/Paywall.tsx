import { motion } from 'framer-motion';
import { Check, ChevronLeft, CreditCard, Lock, RefreshCw, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { back, nav } from '../lib/router';
import { Button, Card, Field, Input, Sheet, toast } from '../components/ui';
import { cn, fmtDate } from '../lib/utils';
import * as A from '../lib/actions';
import { hasSupabase } from '../lib/supabase';
import { refreshSubscription } from '../lib/sync';

const LINKS = {
  monthly: import.meta.env.VITE_STRIPE_PAYMENT_LINK_MONTHLY as string | undefined,
  yearly: import.meta.env.VITE_STRIPE_PAYMENT_LINK_YEARLY as string | undefined,
};

function buildStripeLink(base: string, userId?: string, email?: string) {
  try {
    const u = new URL(base);
    if (userId) u.searchParams.set('client_reference_id', userId);
    if (email) u.searchParams.set('prefilled_email', email);
    return u.toString();
  } catch {
    const params = new URLSearchParams();
    if (userId) params.set('client_reference_id', userId);
    if (email) params.set('prefilled_email', email);
    const sep = base.includes('?') ? '&' : '?';
    return params.toString() ? `${base}${sep}${params.toString()}` : base;
  }
}

export default function Paywall() {
  const s = useApp();
  const t = useT();
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [checkout, setCheckout] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const lang = s.settings.lang;
  const isCloud = hasSupabase && s.auth.mode === 'supabase';
  const liveLink = LINKS[plan];

  useEffect(() => {
    if (isCloud) { refreshSubscription(); }
  }, [isCloud]);

  const handleRefresh = async () => {
    setSyncing(true);
    const active = await refreshSubscription();
    setSyncing(false);
    toast(active ? t('IRON Pro är aktivt! ⚡', 'IRON Pro is active! ⚡') : t('Prenumerationsstatus uppdaterad', 'Subscription status refreshed'), active ? 'ok' : 'info');
  };

  const handleStart = () => {
    if (liveLink) {
      if (hasSupabase && s.auth.mode !== 'supabase') {
        toast(t('Logga in först så din prenumeration kopplas till ditt konto', 'Sign in first so your subscription links to your account'), 'info');
        nav('/auth');
        return;
      }
      location.href = buildStripeLink(liveLink, s.auth.userId, s.auth.email || s.profile.email);
      return;
    }
    setCheckout(true);
  };

  const features = [
    [t('Obegränsade rutiner & mappar', 'Unlimited routines & folders'), t('Gratis: upp till 5 rutiner', 'Free: up to 5 routines')],
    [t('AI-programgenerator', 'Smart program generator'), t('Skräddarsydd 3–6 dagars split efter mål & utrustning', 'Tailored 3–6 day split for your goal & gear')],
    [t('Avancerad analys & muskelkarta', 'Advanced analytics & muscle heatmap'), t('1RM-prognos, volym per muskel & återhämtningskarta', '1RM forecast, muscle volume & recovery map')],
    [t('Progressbilder & jämförelse', 'Progress photos & comparison'), t('Sida-vid-sida-jämförelse i privat krypterad lagring', 'Side-by-side comparison in private encrypted storage')],
    [t('Full molnsynk & CSV-export', 'Full cloud sync & CSV export'), t('Obegränsad historik på alla dina enheter', 'Unlimited history across all your devices')],
  ];

  return (
    <div className="-mx-4 min-h-[100dvh] bg-gradient-to-b from-accent/20 via-bg to-bg px-4 pb-safe-6">
      <div className="pt-safe flex items-center justify-between h-14">
        <button onClick={() => back('/')} className="h-11 w-11 -ml-2 grid place-items-center rounded-2xl hover:bg-fg/[0.06]" aria-label={t('Stäng', 'Close')}><ChevronLeft size={24} /></button>
        <span className="text-xs font-black tracking-[0.3em] text-accent">IRON PRO</span>
        <span className="w-11" />
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-center">
        <div className="mx-auto h-16 w-16 rounded-3xl bg-accent text-white grid place-items-center shadow-glow"><Sparkles size={30} /></div>
        <h1 className="mt-4 text-3xl font-black tracking-tight">{t('Träna utan gränser', 'Train without limits')}</h1>
        <p className="mt-1.5 text-muted max-w-xs mx-auto">{t('Lås upp AI-generatorn, muskelkartan, progressbilder och obegränsade rutiner.', 'Unlock the generator, muscle heatmap, progress photos and unlimited routines.')}</p>
      </motion.div>

      {s.pro.active ? (
        <Card className="mt-6 text-center bg-gradient-to-br from-emerald-500/15 to-transparent border-emerald-500/30">
          <Zap className="mx-auto text-emerald-500" size={28} />
          <h2 className="mt-2 text-xl font-extrabold">{t('Du har IRON Pro ⚡', 'You have IRON Pro ⚡')}</h2>
          <p className="mt-1 text-sm text-muted">
            {s.pro.plan === 'yearly' ? t('Årsplan · 499 kr/år', 'Yearly plan · 499 SEK/yr') : t('Månadsplan · 79 kr/mån', 'Monthly plan · 79 SEK/mo')}
            {s.pro.trialEndsAt && ` · ${t('Provperiod till', 'Trial until')} ${fmtDate(s.pro.trialEndsAt, lang)}`}
            {!s.pro.trialEndsAt && s.pro.currentPeriodEnd && ` · ${t('Förnyas', 'Renews')} ${fmtDate(s.pro.currentPeriodEnd, lang)}`}
          </p>
          {isCloud ? (
            <Button className="mt-4" variant="secondary" loading={syncing} icon={<RefreshCw size={16} />} onClick={handleRefresh}>
              {t('Uppdatera status', 'Refresh status')}
            </Button>
          ) : (
            <Button className="mt-4" variant="secondary" onClick={() => { A.cancelPro(); toast(t('Prenumerationen avslutad', 'Subscription cancelled'), 'info'); }}>{t('Avsluta prenumeration', 'Cancel subscription')}</Button>
          )}
        </Card>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {([
              ['yearly', t('Årsvis', 'Yearly'), '499 kr', t('42 kr/mån · spara 47 %', '42 SEK/mo · save 47%'), t('Mest populär', 'Most popular')],
              ['monthly', t('Månadsvis', 'Monthly'), '79 kr', t('per månad', 'per month'), null],
            ] as const).map(([id, title, price, sub, badge]) => (
              <button key={id} onClick={() => setPlan(id)} aria-pressed={plan === id}
                className={cn('relative rounded-3xl p-4 text-left border-2 transition-all', plan === id ? 'border-accent bg-accent/10 shadow-glow' : 'border-transparent glass')}>
                {badge && <span className="absolute -top-2.5 left-4 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">{badge}</span>}
                <p className="text-sm font-bold text-muted">{title}</p>
                <p className="mt-1 text-2xl font-black tabular-nums">{price}</p>
                <p className="mt-0.5 text-xs text-muted">{sub}</p>
              </button>
            ))}
          </div>

          <Button className="mt-5" block size="xl" onClick={handleStart}>{t('Starta 7 dagar gratis', 'Start 7-day free trial')}</Button>
          <p className="mt-2 text-center text-xs text-muted">{t('0 kr idag · avsluta när som helst · ingen bindningstid', '0 SEK today · cancel anytime · no lock-in')}</p>
          {isCloud && (
            <button onClick={handleRefresh} disabled={syncing} className="mt-2 mx-auto flex items-center gap-1.5 text-xs font-semibold text-accent">
              <RefreshCw size={13} className={cn(syncing && 'animate-spin')} />
              {t('Har du redan betalat? Uppdatera status', 'Already subscribed? Refresh status')}
            </button>
          )}
        </>
      )}

      <div className="mt-6 space-y-2.5">
        {features.map(([a, b]) => (
          <div key={a} className="glass rounded-2xl p-3.5 flex items-start gap-3">
            <span className="mt-0.5 h-6 w-6 rounded-full bg-accent/15 text-accent grid place-items-center shrink-0"><Check size={14} strokeWidth={3} /></span>
            <div><p className="font-bold text-[15px]">{a}</p><p className="text-xs text-muted">{b}</p></div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-center gap-4 text-xs text-muted">
        <button onClick={() => nav('/legal/terms')} className="underline underline-offset-2">{t('Användarvillkor', 'Terms of Service')}</button>
        <span>·</span>
        <button onClick={() => nav('/legal/privacy')} className="underline underline-offset-2">{t('Integritetspolicy', 'Privacy Policy')}</button>
      </div>

      {!liveLink && <CheckoutSheet open={checkout} onClose={() => setCheckout(false)} plan={plan} />}
    </div>
  );
}

function CheckoutSheet({ open, onClose, plan }: { open: boolean; onClose: () => void; plan: 'monthly' | 'yearly' }) {
  const s = useApp();
  const t = useT();
  const [card, setCard] = useState('4242 4242 4242 4242');
  const [exp, setExp] = useState('12/28');
  const [cvc, setCvc] = useState('424');
  const [name, setName] = useState(s.profile.name || '');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);

  const digits = card.replace(/\D/g, '');
  const errs = {
    card: digits.length !== 16 ? t('Ange 16 siffror', 'Enter 16 digits') : null,
    exp: !/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp) ? t('Format MM/ÅÅ', 'Format MM/YY') : null,
    cvc: !/^\d{3,4}$/.test(cvc) ? t('3–4 siffror', '3–4 digits') : null,
    name: !name.trim() ? t('Ange namn', 'Enter name') : null,
  };
  const ok = !errs.card && !errs.exp && !errs.cvc && !errs.name;

  const pay = async () => {
    setTouched(true);
    if (!ok) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    A.activatePro(plan);
    setLoading(false);
    onClose();
    toast(t('IRON Pro aktiverat! ⚡', 'IRON Pro activated! ⚡'));
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('Stripe Test Checkout', 'Stripe Test Checkout')}>
      <div className="rounded-2xl bg-fg/[0.05] p-3.5 flex items-center justify-between">
        <div><p className="font-bold">IRON Pro · {plan === 'yearly' ? t('Årsplan', 'Yearly') : t('Månadsplan', 'Monthly')}</p><p className="text-xs text-muted">{t('7 dagar gratis, därefter', '7 days free, then')} {plan === 'yearly' ? '499 kr/år' : '79 kr/mån'}</p></div>
        <span className="text-xl font-black">0 kr</span>
      </div>
      <p className="mt-3 text-xs text-muted">{t('Testläge – inga riktiga pengar dras. Testkortet är redan ifyllt.', 'Test mode – no real charge. Test card is prefilled.')}</p>
      <div className="mt-4 space-y-3">
        <Field label={t('Kortnummer', 'Card number')} error={touched ? errs.card : null}>
          <div className="relative"><CreditCard size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <Input className="pl-11 tabular-nums tracking-wider" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" value={card} onChange={(e) => setCard(e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim())} /></div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('Utgång (MM/ÅÅ)', 'Expiry (MM/YY)')} error={touched ? errs.exp : null}><Input inputMode="numeric" autoComplete="cc-exp" placeholder="12/28" value={exp} onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 4); setExp(d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d); }} /></Field>
          <Field label="CVC" error={touched ? errs.cvc : null}><Input inputMode="numeric" autoComplete="cc-csc" placeholder="123" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 4))} /></Field>
        </div>
        <Field label={t('Namn på kortet', 'Name on card')} error={touched ? errs.name : null}><Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="cc-name" /></Field>
        <Button block size="lg" loading={loading} icon={<Lock size={17} />} onClick={pay}>{t('Starta gratis provperiod', 'Start free trial')}</Button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck size={14} />{t('Säker betalning med Stripe', 'Secure payment by Stripe')}</p>
      </div>
    </Sheet>
  );
}
