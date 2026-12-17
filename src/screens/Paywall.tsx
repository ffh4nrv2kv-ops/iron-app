import { motion } from 'framer-motion';
import { Check, X, Sparkles, Lock, CreditCard, ShieldCheck, ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../lib/store';
import { useT } from '../lib/i18n';
import { nav, back } from '../lib/router';
import { Button, Confetti, Confirm, Field, Input, Segmented, Sheet, toast } from '../components/ui';
import { cn, fmtDate, unsplash } from '../lib/utils';
import * as A from '../lib/actions';

const PRICES = { monthly: 79, yearly: 599 };
const LINKS = { monthly: import.meta.env.VITE_STRIPE_PAYMENT_LINK_MONTHLY as string | undefined, yearly: import.meta.env.VITE_STRIPE_PAYMENT_LINK_YEARLY as string | undefined };

export default function Paywall() {
  const s = useApp();
  const t = useT();
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [checkout, setCheckout] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [fire, setFire] = useState(0);
  const rows: [string, string, boolean | string, boolean | string][] = [
    ['Obegränsad passloggning', 'Unlimited workout logging', true, true],
    ['300+ övningar & instruktioner', '300+ exercises & guides', true, true],
    ['Vilotimer, platt- & 1RM-kalkylator', 'Rest timer, plate & 1RM calculators', true, true],
    ['Rutiner', 'Routines', t('Max 5', 'Up to 5'), t('Obegränsat', 'Unlimited')],
    ['Smart programgenerator', 'Smart program generator', false, true],
    ['Avancerad analys & muskelkarta', 'Advanced analytics & muscle heatmap', false, true],
    ['Progressbilder & jämförelse', 'Progress photos & comparison', false, true],
    ['Prioriterad synk mellan enheter', 'Priority cross-device sync', false, true],
  ];
  if (s.pro.active) {
    return (
      <div className="pt-safe-2 pb-10">
        <Confetti fire={fire} />
        <button className="mt-2 h-11 w-11 grid place-items-center rounded-2xl bg-fg/[0.06]" onClick={() => back('/profile')} aria-label={t('Tillbaka', 'Back')}><ChevronLeft size={22} /></button>
        <div className="mt-6 text-center">
          <div className="mx-auto h-20 w-20 rounded-[28px] bg-gradient-to-br from-accent-400 to-accent-600 grid place-items-center shadow-glow"><Sparkles size={36} className="text-white" /></div>
          <h1 className="mt-4 text-3xl font-black">IRON Pro {t('är aktivt', 'is active')}</h1>
          <p className="mt-1 text-muted">{s.pro.plan === 'yearly' ? t('Årsplan', 'Yearly plan') : t('Månadsplan', 'Monthly plan')} · {PRICES[s.pro.plan || 'yearly']} kr</p>
          {s.pro.trialEndsAt && s.pro.trialEndsAt > Date.now() && <p className="mt-2 inline-block rounded-full bg-emerald-500/15 text-emerald-500 px-3 py-1 text-sm font-semibold">{t('Provperiod till', 'Trial until')} {fmtDate(s.pro.trialEndsAt, s.settings.lang, { day: 'numeric', month: 'long' })}</p>}
        </div>
        <div className="mt-8 space-y-2">{rows.filter((r) => r[3] === true || typeof r[3] === 'string').map((r) => <p key={r[0]} className="flex items-center gap-3 rounded-2xl bg-fg/[0.04] p-3 font-semibold"><Check size={18} className="text-accent" />{t(r[0], r[1])}</p>)}</div>
        <Button className="mt-6" block size="lg" onClick={() => nav('/', true)}>{t('Börja träna', 'Start training')}</Button>
        <Button className="mt-2" variant="ghost" block onClick={() => setCancel(true)}>{t('Avsluta prenumeration', 'Cancel subscription')}</Button>
        <Confirm open={cancel} onClose={() => setCancel(false)} danger title={t('Avsluta IRON Pro?', 'Cancel IRON Pro?')} body={t('Du förlorar tillgång till Pro-funktionerna direkt (testläge).', 'You lose access to Pro features immediately (test mode).')} confirm={t('Avsluta', 'Cancel plan')} cancel={t('Behåll', 'Keep')} onConfirm={() => { A.cancelPro(); toast(t('Prenumerationen avslutad', 'Subscription cancelled'), 'info'); }} />
      </div>
    );
  }
  return (
    <div className="-mx-4 pb-10">
      <Confetti fire={fire} />
      <div className="relative h-64">
        <img src={unsplash('1532029837206-abbe2b7620e3', 1000)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-bg/60 to-bg" />
        <div className="absolute top-0 inset-x-0 pt-safe px-4"><button className="mt-2 h-11 w-11 grid place-items-center rounded-2xl bg-black/40 text-white backdrop-blur" onClick={() => back('/')} aria-label={t('Stäng', 'Close')}><X size={20} /></button></div>
        <div className="absolute bottom-2 inset-x-0 text-center px-6">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-accent/20 text-accent px-3 py-1 text-xs font-black tracking-widest"><Sparkles size={13} />IRON PRO</p>
          <h1 className="mt-2 text-[34px] font-black leading-[1.05] tracking-tight">{t('Träna smartare.\nVäx snabbare.', 'Train smarter.\nGrow faster.').split('\n').map((l, i) => <span key={i} className="block">{l}</span>)}</h1>
        </div>
      </div>
      <div className="px-4">
        <div className="mt-4 rounded-3xl glass overflow-hidden">
          <div className="grid grid-cols-[1fr_64px_64px] px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted border-b border-line"><span>{t('Funktion', 'Feature')}</span><span className="text-center">{t('Gratis', 'Free')}</span><span className="text-center text-accent">Pro</span></div>
          {rows.map((r) => (
            <div key={r[0]} className="grid grid-cols-[1fr_64px_64px] items-center px-4 py-3 text-sm border-b border-line last:border-0">
              <span className="font-medium pr-2">{t(r[0], r[1])}</span>
              <span className="grid place-items-center text-xs text-muted">{r[2] === true ? <Check size={18} className="text-fg/70" /> : r[2] === false ? <Lock size={15} className="text-muted/60" /> : r[2]}</span>
              <span className="grid place-items-center text-xs font-bold text-accent">{r[3] === true ? <Check size={18} /> : r[3]}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {(['monthly', 'yearly'] as const).map((p) => (
            <motion.button key={p} whileTap={{ scale: 0.97 }} onClick={() => setPlan(p)} aria-pressed={plan === p}
              className={cn('relative rounded-3xl p-4 text-left border-2 transition-colors', plan === p ? 'border-accent bg-accent/10' : 'border-line bg-fg/[0.03]')}>
              {p === 'yearly' && <span className="absolute -top-2.5 right-3 rounded-full bg-accent px-2 py-0.5 text-[10px] font-black text-white">{t('SPARA 37 %', 'SAVE 37%')}</span>}
              <p className="font-bold">{p === 'monthly' ? t('Månadsvis', 'Monthly') : t('Årsvis', 'Yearly')}</p>
              <p className="mt-1 text-2xl font-black tabular-nums">{PRICES[p]} kr</p>
              <p className="text-xs text-muted">{p === 'monthly' ? t('per månad', 'per month') : t('≈ 50 kr/mån', '≈ 50 kr/mo')}</p>
            </motion.button>
          ))}
        </div>
        <Button className="mt-5" block size="xl" onClick={() => setCheckout(true)}>{t('Starta 7 dagar gratis', 'Start 7-day free trial')}</Button>
        <p className="mt-2 text-center text-xs text-muted">{t(`Därefter ${PRICES[plan]} kr/${plan === 'monthly' ? 'mån' : 'år'}. Avsluta när som helst.`, `Then ${PRICES[plan]} kr/${plan === 'monthly' ? 'mo' : 'yr'}. Cancel anytime.`)}</p>
      </div>
      <Checkout open={checkout} plan={plan} onClose={() => setCheckout(false)} onDone={() => { A.activatePro(plan); setCheckout(false); setFire((f) => f + 1); toast(t('Välkommen till IRON Pro! ⚡', 'Welcome to IRON Pro! ⚡')); }} />
    </div>
  );
}

const luhn = (n: string) => { let sum = 0; let alt = false; for (let i = n.length - 1; i >= 0; i--) { let d = parseInt(n[i]); if (alt) { d *= 2; if (d > 9) d -= 9; } sum += d; alt = !alt; } return n.length >= 13 && sum % 10 === 0; };

function Checkout({ open, plan, onClose, onDone }: { open: boolean; plan: 'monthly' | 'yearly'; onClose: () => void; onDone: () => void }) {
  const s = useApp();
  const t = useT();
  const [email, setEmail] = useState(s.profile.email);
  const [card, setCard] = useState('');
  const [exp, setExp] = useState('');
  const [cvc, setCvc] = useState('');
  const [name, setName] = useState(s.profile.name);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const digits = card.replace(/\D/g, '');
  const [mm, yy] = exp.split('/').map((x) => parseInt(x));
  const now = new Date();
  const expOk = mm >= 1 && mm <= 12 && yy >= 0 && (2000 + yy > now.getFullYear() || (2000 + yy === now.getFullYear() && mm >= now.getMonth() + 1));
  const errs = {
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? t('Ogiltig e-post', 'Invalid email') : null,
    card: !luhn(digits) ? t('Ogiltigt kortnummer', 'Invalid card number') : null,
    exp: !expOk ? t('Ogiltigt datum', 'Invalid date') : null,
    cvc: !/^\d{3,4}$/.test(cvc) ? t('3–4 siffror', '3–4 digits') : null,
    name: !name.trim() ? t('Ange namn', 'Enter name') : null,
  };
  const pay = async () => {
    setTouched(true);
    if (Object.values(errs).some(Boolean)) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1400));
    setLoading(false);
    if (digits === '4000000000000002') { toast(t('Kortet nekades (testkort). Prova 4242 4242 4242 4242.', 'Card declined (test card). Try 4242 4242 4242 4242.'), 'err'); return; }
    onDone();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('Betalning', 'Checkout')}>
      <div className="rounded-2xl bg-amber-400/10 border border-amber-400/30 px-3 py-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
        {t('Stripe testläge – inga riktiga pengar dras. Använd 4242 4242 4242 4242, valfritt framtida datum och CVC.', 'Stripe test mode – no real charges. Use 4242 4242 4242 4242, any future date and CVC.')}
      </div>
      <div className="mt-3 rounded-2xl bg-fg/[0.04] p-3 flex justify-between text-sm"><span className="font-semibold">IRON Pro · {plan === 'monthly' ? t('månad', 'monthly') : t('år', 'yearly')}</span><span><s className="text-muted mr-2">{PRICES[plan]} kr</s><b>0 kr {t('idag', 'today')}</b></span></div>
      <div className="mt-4 space-y-3">
        <Field label={t('E-post', 'Email')} error={touched ? errs.email : null}><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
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
        {LINKS[plan] && <Button block variant="outline" onClick={() => { location.href = LINKS[plan]!; }}>{t('Betala via Stripe Checkout', 'Pay with Stripe Checkout')}</Button>}
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck size={14} />{t('Säker betalning med Stripe', 'Secure payment by Stripe')}</p>
      </div>
    </Sheet>
  );
}
