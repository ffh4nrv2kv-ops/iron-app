import { motion } from 'framer-motion';
import { Dumbbell, Home as HomeIcon, LineChart, ListChecks, User, Timer, ChevronUp } from 'lucide-react';
import { Suspense, lazy, useEffect, useState } from 'react';
import { useApp } from './lib/store';
import { useRoute, nav } from './lib/router';
import { ToastHost, Skeleton } from './components/ui';
import { cn, fmtDuration } from './lib/utils';
import { runReminders } from './lib/actions';
import Home from './screens/Home';
// De fem huvudflikarna laddas direkt, så ett flikbyte aldrig visar en laddningsvy.
import Routines from './screens/Routines';
import Exercises from './screens/Exercises';
import Progress from './screens/Progress';
import Profile from './screens/Profile';

// Övriga skärmar laddas vid behov så att första laddningen blir snabb på mobil.
const ExerciseDetail = lazy(() => import('./screens/ExerciseDetail'));
const LiveWorkout = lazy(() => import('./screens/LiveWorkout'));
const Finish = lazy(() => import('./screens/Finish'));
const RoutineEditor = lazy(() => import('./screens/RoutineEditor'));
const ProgramDetail = lazy(() => import('./screens/ProgramDetail'));
const Generator = lazy(() => import('./screens/Generator'));
const Body = lazy(() => import('./screens/Body'));
const Nutrition = lazy(() => import('./screens/Nutrition'));
const Social = lazy(() => import('./screens/Social'));
const Notifications = lazy(() => import('./screens/Notifications'));
const Settings = lazy(() => import('./screens/Settings'));
const Paywall = lazy(() => import('./screens/Paywall'));
const Onboarding = lazy(() => import('./screens/Onboarding'));
const Auth = lazy(() => import('./screens/Auth'));
const History = lazy(() => import('./screens/History'));
const WorkoutDetail = lazy(() => import('./screens/WorkoutDetail'));
const FriendProfile = lazy(() => import('./screens/FriendProfile'));

const TABS = [
  { path: '/', icon: HomeIcon, sv: 'Hem', en: 'Home' },
  { path: '/routines', icon: ListChecks, sv: 'Pass', en: 'Workouts' },
  { path: '/exercises', icon: Dumbbell, sv: 'Övningar', en: 'Exercises' },
  { path: '/progress', icon: LineChart, sv: 'Framsteg', en: 'Progress' },
  { path: '/profile', icon: User, sv: 'Profil', en: 'Profile' },
];
const FULLSCREEN = ['/workout', '/onboarding', '/auth', '/paywall', '/finish'];

function ScreenFallback() {
  return (
    <div className="pt-safe-2 space-y-4" aria-busy="true" aria-label="Laddar">
      <Skeleton className="mt-3 h-10 w-40" />
      <Skeleton className="h-44 w-full rounded-[28px]" />
      <div className="grid grid-cols-2 gap-3"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

export default function App() {
  const s = useApp();
  const { root, param, path } = useRoute();

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('light', s.settings.theme === 'light');
    html.classList.toggle('dark', s.settings.theme !== 'light');
    html.lang = s.settings.lang;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s.settings.theme === 'light' ? '#F4F4F6' : '#09090B');
  }, [s.settings.theme, s.settings.lang]);

  useEffect(() => { const t = setTimeout(runReminders, 2500); return () => clearTimeout(t); }, []);
  // Förladda övriga skärmar i bakgrunden när startsidan visats, så navigering känns direkt.
  useEffect(() => {
    const t = setTimeout(() => {
      import('./screens/LiveWorkout');
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  let screen: JSX.Element;
  switch (root) {
    case '/routines': screen = <Routines />; break;
    case '/exercises': screen = <Exercises />; break;
    case '/exercise': screen = <ExerciseDetail id={param || ''} />; break;
    case '/progress': screen = <Progress />; break;
    case '/profile': screen = <Profile />; break;
    case '/workout': screen = <LiveWorkout />; break;
    case '/finish': screen = <Finish id={param || ''} />; break;
    case '/routine': screen = <RoutineEditor id={param || 'new'} />; break;
    case '/program': screen = <ProgramDetail id={param || ''} />; break;
    case '/generator': screen = <Generator />; break;
    case '/body': screen = <Body />; break;
    case '/nutrition': screen = <Nutrition />; break;
    case '/social': screen = <Social />; break;
    case '/notifications': screen = <Notifications />; break;
    case '/settings': screen = <Settings />; break;
    case '/paywall': screen = <Paywall />; break;
    case '/onboarding': screen = <Onboarding />; break;
    case '/auth': screen = <Auth />; break;
    case '/friend': screen = <FriendProfile id={param || ''} />; break;
    case '/history': screen = param ? <WorkoutDetail id={param} /> : <History />; break;
    default: screen = <Home />;
  }
  const full = FULLSCREEN.includes(root);
  const isTab = root === path.split('?')[0] && ['/', '/routines', '/exercises', '/progress', '/profile'].includes(root);
  const tabRoot = { '/exercise': '/exercises', '/routine': '/routines', '/program': '/routines', '/generator': '/routines', '/body': '/progress', '/history': '/progress', '/nutrition': '/', '/social': '/', '/notifications': '/', '/settings': '/profile', '/friend': '/' }[root] || root;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-lg relative">
      {isTab ? (
        // Huvudflikar byts direkt, utan uttoning, så skärmen aldrig hinner bli tom.
        <main key={root} className="px-4 pb-tab">
          <Suspense fallback={null}>{screen}</Suspense>
        </main>
      ) : (
        <main key={path.split('?')[0]} className={cn('px-4', full ? 'pb-safe' : 'pb-tab')}>
          <Suspense fallback={<ScreenFallback />}>{screen}</Suspense>
        </main>
      )}
      {!full && s.active && <ActiveBar startedAt={s.active.startedAt} name={s.active.name} />}
      {!full && <TabBar current={tabRoot} lang={s.settings.lang} />}
      <ToastHost />
    </div>
  );
}

function ActiveBar({ startedAt, name }: { startedAt: number; name: string }) {
  const [now, setNow] = useState(Date.now());
  const s = useApp();
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  return (
    <motion.button initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={() => nav('/workout')}
      className="fixed z-40 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[480px] bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] flex items-center gap-3 rounded-2xl bg-gradient-to-r from-accent-400 to-accent-600 px-4 h-14 text-white shadow-glow">
      <span className="relative grid place-items-center"><Timer size={20} /><span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-white animate-pulse" /></span>
      <div className="flex-1 text-left min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">{s.settings.lang === 'sv' ? 'Pågående pass' : 'Active workout'}</p>
        <p className="font-bold truncate leading-tight">{name}</p>
      </div>
      <span className="font-extrabold tabular-nums text-lg">{fmtDuration(now - startedAt)}</span>
      <ChevronUp size={20} />
    </motion.button>
  );
}

function TabBar({ current, lang }: { current: string; lang: 'sv' | 'en' }) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 mx-auto max-w-lg pointer-events-none" aria-label={lang === 'sv' ? 'Huvudmeny' : 'Main menu'}>
      <div className="pointer-events-auto mx-3 mb-[max(env(safe-area-inset-bottom),0.75rem)] rounded-[26px] glass !bg-card/80 flex h-[68px] items-stretch px-1">
        {TABS.map((t) => {
          const active = current === t.path;
          const Icon = t.icon;
          return (
            <button key={t.path} onClick={() => nav(t.path)} aria-current={active ? 'page' : undefined} className="relative flex-1 flex flex-col items-center justify-center gap-1 min-w-[44px]">
              {active && <motion.span layoutId="tabpill" className="absolute inset-x-2 inset-y-2 rounded-2xl bg-accent/12" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <Icon size={22} strokeWidth={active ? 2.4 : 2} className={cn('relative transition-colors', active ? 'text-accent' : 'text-muted')} />
              <span className={cn('relative text-[10.5px] font-semibold', active ? 'text-accent' : 'text-muted')}>{lang === 'sv' ? t.sv : t.en}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
