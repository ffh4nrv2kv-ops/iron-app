import { AnimatePresence, animate, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { ChevronLeft, Lock, X, Check, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/utils';
import { tick } from '../lib/audio';

/* ---------- Card ---------- */
export function Card({ children, className, onClick, as = 'div' }: { children: ReactNode; className?: string; onClick?: () => void; as?: 'div' | 'button' }) {
  const Comp = as === 'button' || onClick ? motion.button : motion.div;
  return (
    <Comp
      {...(onClick ? { whileTap: { scale: 0.98 }, onClick, type: 'button' as const } : {})}
      className={cn('glass rounded-3xl p-4 text-left w-full block', onClick && 'active:opacity-90 transition-opacity', className)}
    >
      {children}
    </Comp>
  );
}

/* ---------- Button ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'; size?: 'sm' | 'md' | 'lg' | 'xl'; icon?: ReactNode; loading?: boolean; block?: boolean };
export function Button({ variant = 'primary', size = 'md', icon, loading, block, className, children, disabled, onClick, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-gradient-to-br from-accent-400 to-accent-600 text-white shadow-glow',
    secondary: 'bg-fg/[0.08] text-fg hover:bg-fg/[0.12]',
    ghost: 'bg-transparent text-fg hover:bg-fg/[0.06]',
    danger: 'bg-red-500/15 text-red-500 hover:bg-red-500/25',
    outline: 'border border-line text-fg hover:bg-fg/[0.05]',
  }[variant];
  const s = { sm: 'h-9 px-3 text-sm rounded-xl', md: 'h-11 px-4 text-[15px] rounded-2xl', lg: 'h-14 px-6 text-base rounded-2xl', xl: 'h-16 px-8 text-lg rounded-3xl' }[size];
  return (
    <motion.button
      whileTap={{ scale: disabled ? 1 : 0.96 }}
      className={cn('inline-flex items-center justify-center gap-2 font-semibold select-none transition-colors disabled:opacity-40 disabled:pointer-events-none', v, s, block && 'w-full', className)}
      disabled={disabled || loading}
      onClick={(e) => { tick(); onClick?.(e); }}
      {...(rest as object)}
    >
      {loading ? <span className="h-5 w-5 rounded-full border-2 border-current border-t-transparent animate-spin" /> : icon}
      {children}
    </motion.button>
  );
}

export function IconButton({ children, onClick, label, className, active }: { children: ReactNode; onClick?: () => void; label: string; className?: string; active?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.88 }} type="button" aria-label={label} title={label} onClick={onClick}
      className={cn('h-11 w-11 shrink-0 rounded-2xl grid place-items-center transition-colors', active ? 'bg-accent/15 text-accent' : 'bg-fg/[0.06] text-fg hover:bg-fg/[0.1]', className)}>
      {children}
    </motion.button>
  );
}

/* ---------- Header ---------- */
export function Header({ title, subtitle, onBack, right, large = true }: { title: string; subtitle?: string; onBack?: () => void; right?: ReactNode; large?: boolean }) {
  return (
    <header className="sticky top-0 z-30 -mx-4 px-4 pb-3 pt-safe bg-bg/80 backdrop-blur-xl">
      <div className="flex items-center gap-2 pt-2 min-h-[48px]">
        {onBack && (
          <IconButton label="Tillbaka" onClick={onBack} className="-ml-1"><ChevronLeft size={22} /></IconButton>
        )}
        <div className="flex-1 min-w-0">
          {subtitle && <p className="text-xs font-semibold uppercase tracking-wider text-accent">{subtitle}</p>}
          <h1 className={cn('font-extrabold tracking-tight truncate', large ? 'text-[28px] leading-tight' : 'text-lg')}>{title}</h1>
        </div>
        {right && <div className="flex items-center gap-2">{right}</div>}
      </div>
    </header>
  );
}

/* ---------- Sheet ---------- */
export function Sheet({ open, onClose, title, children, full }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; full?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className={cn('absolute inset-x-0 bottom-0 mx-auto max-w-lg rounded-t-[28px] bg-surface border-t border-line flex flex-col', full ? 'h-[92dvh]' : 'max-h-[88dvh]')}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_: unknown, i: PanInfo) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose(); }}
          >
            <div className="pt-3 pb-1 grid place-items-center cursor-grab"><div className="h-1.5 w-10 rounded-full bg-fg/20" /></div>
            <div className="flex items-center justify-between px-5 pb-2">
              <h2 className="text-lg font-bold">{title}</h2>
              <IconButton label="Stäng" onClick={onClose} className="h-9 w-9 rounded-xl"><X size={18} /></IconButton>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 pb-safe-6 flex-1" onPointerDown={(e) => e.stopPropagation()}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Confirm dialog ---------- */
export function Confirm({ open, title, body, confirm, cancel, danger, onConfirm, onClose }: { open: boolean; title: string; body?: string; confirm: string; cancel: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] grid place-items-center p-6" role="alertdialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div className="relative w-full max-w-sm rounded-3xl bg-surface border border-line p-6 shadow-soft" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}>
            <h3 className="text-lg font-bold">{title}</h3>
            {body && <p className="mt-2 text-sm text-muted">{body}</p>}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={onClose}>{cancel}</Button>
              <Button variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose(); }}>{confirm}</Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Progress ring ---------- */
export function Ring({ value, size = 120, stroke = 12, children, color = 'url(#ringGrad)', track = 'rgb(var(--fg) / 0.08)' }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string; track?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(v * 100)} %`}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#FFB088" /><stop offset="50%" stopColor="#FF5A1F" /><stop offset="100%" stopColor="#E23E0A" /></linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} initial={false} animate={{ strokeDashoffset: c * (1 - v) }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/* ---------- Animated counter ---------- */
export function Counter({ value, decimals = 0, className, suffix = '' }: { value: number; decimals?: number; className?: string; suffix?: string }) {
  // Starta på rätt värde direkt, så siffror inte räknar upp från 0 varje gång en flik visas.
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => v.toLocaleString('sv-SE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix);
  useEffect(() => { const c = animate(mv, value, { duration: 0.6, ease: [0.22, 1, 0.36, 1] }); return c.stop; }, [value, mv]);
  return <motion.span className={cn('tabular-nums', className)}>{text}</motion.span>;
}

export function Skeleton({ className }: { className?: string }) { return <div className={cn('skeleton rounded-2xl', className)} />; }

/* ---------- Toggle / Segmented ---------- */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => { tick(); onChange(!checked); }}
      className={cn('relative h-8 w-[52px] shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-fg/15')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 35 }} className={cn('absolute top-1 h-6 w-6 rounded-full bg-white shadow', checked ? 'right-1' : 'left-1')} />
    </button>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  const id = useRef('seg' + Math.random().toString(36).slice(2)).current;
  return (
    <div className={cn('flex rounded-2xl bg-fg/[0.06] p-1', className)} role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} type="button" onClick={() => { tick(); onChange(o.value); }}
          className={cn('relative flex-1 h-9 rounded-xl text-sm font-semibold transition-colors px-2', value === o.value ? 'text-fg' : 'text-muted')}>
          {value === o.value && <motion.span layoutId={id} className="absolute inset-0 rounded-xl bg-card shadow-soft" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span className="relative z-10 inline-flex items-center gap-1">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Inputs ---------- */
export function Field({ label, error, hint, children }: { label: string; error?: string | null; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-muted">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs font-medium text-red-500" role="alert">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}
export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cn('h-12 w-full rounded-2xl bg-fg/[0.06] border border-transparent px-4 text-[16px] text-fg placeholder:text-muted/70 outline-none focus:border-accent/60 focus:bg-fg/[0.08] transition', className)} />;
}

export function Chip({ active, onClick, children, className }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={() => { tick(); onClick?.(); }} aria-pressed={active}
      className={cn('h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold transition-colors whitespace-nowrap', active ? 'bg-accent text-white' : 'bg-fg/[0.07] text-fg/80 hover:bg-fg/[0.12]', className)}>
      {children}
    </motion.button>
  );
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center text-center py-10 px-6">
      <div className="h-16 w-16 rounded-3xl bg-accent/12 text-accent grid place-items-center mb-4">{icon}</div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1 text-sm text-muted max-w-xs">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

export function Avatar({ src, name, size = 40 }: { src?: string; name: string; size?: number }) {
  const [err, setErr] = useState(false);
  const initials = name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'I';
  return src && !err ? (
    <img src={src} alt={name} onError={() => setErr(true)} className="rounded-full object-cover shrink-0 bg-fg/10" style={{ width: size, height: size }} loading="lazy" />
  ) : (
    <div className="rounded-full grid place-items-center font-bold text-white bg-gradient-to-br from-accent-400 to-accent-600 shrink-0" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials}</div>
  );
}

export function Section({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('mt-7', className)}>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-[19px] font-bold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ProLock({ locked, onUnlock, label, children }: { locked: boolean; onUnlock: () => void; label: string; children: ReactNode }) {
  if (!locked) return <>{children}</>;
  return (
    <div className="relative overflow-hidden rounded-3xl">
      <div className="pointer-events-none select-none blur-[6px] opacity-60" aria-hidden>{children}</div>
      <div className="absolute inset-0 grid place-items-center bg-bg/30">
        <div className="text-center px-6">
          <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-accent/15 text-accent grid place-items-center"><Lock size={22} /></div>
          <p className="font-bold">{label}</p>
          <Button className="mt-3" size="sm" icon={<Sparkles size={16} />} onClick={onUnlock}>IRON Pro</Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Toast ---------- */
type ToastT = { id: number; text: string; tone: 'ok' | 'err' | 'info' };
let pushToast: (t: Omit<ToastT, 'id'>) => void = () => {};
export const toast = (text: string, tone: ToastT['tone'] = 'ok') => pushToast({ text, tone });
export function ToastHost() {
  const [items, setItems] = useState<ToastT[]>([]);
  useEffect(() => {
    pushToast = (t) => { const id = Date.now() + Math.random(); setItems((x) => [...x, { ...t, id }]); setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 2600); };
  }, []);
  return (
    <div className="fixed inset-x-0 top-0 z-[90] flex flex-col items-center gap-2 pt-safe-2 pointer-events-none" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div key={t.id} initial={{ y: -40, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -30, opacity: 0 }}
            className="mt-2 flex items-center gap-2 rounded-2xl bg-card/95 border border-line px-4 py-3 text-sm font-semibold shadow-soft backdrop-blur-xl">
            <span className={cn('h-6 w-6 rounded-full grid place-items-center text-white', t.tone === 'err' ? 'bg-red-500' : t.tone === 'info' ? 'bg-sky-500' : 'bg-emerald-500')}>
              {t.tone === 'err' ? <X size={14} /> : <Check size={14} />}
            </span>
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Confetti ---------- */
export function Confetti({ fire }: { fire: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!fire || !ref.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = ref.current; const ctx = c.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    const colors = ['#FF5A1F', '#FF9A6E', '#FFD166', '#FFFFFF', '#F97316', '#22C55E'];
    const parts = Array.from({ length: 160 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 80, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 16 - 6,
      r: Math.random() * 6 + 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, color: colors[Math.floor(Math.random() * colors.length)], shape: Math.random() > 0.5,
    }));
    let frame = 0; let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach((p) => {
        p.vy += 0.38; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, 1 - frame / 170);
        if (p.shape) ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); else { ctx.beginPath(); ctx.arc(0, 0, p.r / 2.5, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      });
      frame++;
      if (frame < 180) raf = requestAnimationFrame(loop); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [fire]);
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[100] h-full w-full" aria-hidden />;
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-fg/[0.05] p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 text-xl font-extrabold tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}
