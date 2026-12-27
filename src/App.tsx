import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Home as HomeIcon, Dumbbell, BookOpen, TrendingUp, User, Timer, ChevronUp } from 'lucide-react';
import { useApp } from './lib/store';
import { useRoute, nav } from './lib/router';
import { ToastHost } from './components/ui';
import { fmtDuration, cn } from './lib/utils';
import { startSyncLoop } from './lib/sync';
import { runReminders } from './lib/actions';

// Huvudflikarna laddas direkt så flikbyten aldrig blinkar eller visar laddningsskärm
import Home from './screens/Home';
import Routines from './screens/Routines';
import Exercises from './screens/Exercises';
import Progress from './screens/Progress';
import Profile from './screens/Profile';

// Sekundära skärmar delas upp i egna chunks så första laddningen förblir snabb
const LiveWorkout = lazy(() => import('./screens/LiveWorkout'));
const ExerciseDetail = lazy(() => import('./screens/ExerciseDetail'));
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
const Legal = lazy(() => import('./screens/Legal'));

const FULLSCREEN = ['/workout', '/onboarding', '/auth', '/paywall', '/routine', '/legal'];
const TABS = [
  { path: '/', sv: 'Hem', en: 'Home', icon: HomeIcon },
  { path: '/routines', sv: 'Pass', en: 'Workouts', icon: Dumbbell },
  { path: '/exercises', sv: 'Övningar', en: 'Exercises', icon: BookOpen },
  { path: '/progress', sv: 'Framsteg', en: 'Progress', icon: TrendingUp },
  { path: '/profile', sv: 'Profil', en: 'Profile', icon: User },
];

function ScreenFallback() {
  return (
    <div className="pt-safe-2 space-y-4 animate-pulse" aria-busy="true">
      <div className="h-9 w-44 rounded-2xl bg-fg/[0.08]" />
      <div className="h-44 rounded-[28px] bg-fg/[0.06]" />
      <div className="grid grid-cols-3 gap-2.5"><div className="h-24 rounded-3xl bg-fg/[0.06]" /><div className="h-24 rounded-3xl bg-fg/[0.06]" /><div className="h-24 rounded-3xl bg-fg/[0.06]" /></div>
    </div>
  );
}

export default function App() {
  const s = useApp();
  const { path, root, param } = useRoute();

  useEffect(() => {
    const dark = s.settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.lang = s.settings.lang;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0A0A0B' : '#F4F4F7');
  }, [s.settings.theme, s.settings.lang]);

  useEffect(() => {
    startSyncLoop();
    const id = setTimeout(runReminders, 1500);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [path]);

  // Nya riktiga Supabase-konton som ännu inte gjort onboarding leds dit automatiskt

  useEffect(() => {
    if (s.auth.mode === 'supabase' && !s.profile.onboarded && root === '/') {
      nav('/onboarding', true);
    }
  }, [s.auth.mode, s.profile.onboarded, root]);

  let screen: React.ReactNode;
  switch (root) {
    case '/': screen = <Home />; break;
    case '/routines': screen = <Routines />; break;
    case '/exercises': screen = <Exercises />; break;
    case '/progress': screen = <Progress />; break;
    case '/profile': screen = <Profile />; break;
    case '/workout': screen = <LiveWorkout />; break;
    case '/exercise': screen = <ExerciseDetail id={param || ''} />; break;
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
    case '/legal': screen = <Legal initialTab={param === 'terms' ? 'terms' : 'privacy'} />; break;
    case '/history': screen = param ? <WorkoutDetail id={param} /> : <History />; break;
    default: screen = <Home />;
  }
  const full = FULLSCREEN.includes(root);
  const isTab = root === path.split('?')[0] && ['/', '/routines', '/exercises', '/progress', '/profile'].includes(root);
  const tabRoot = { '/exercise': '/exercises', '/routine': '/routines', '/program': '/routines', '/generator': '/routines', '/body': '/progress', '/history': '/progress', '/nutrition': '/', '/social': '/', '/notifications': '/', '/settings': '/profile', '/friend': '/' }[root] || root;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-lg relative">
      {isTab ? (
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
  const s = useApp();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return (
    <motion.button initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={() => nav('/workout')}
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.2rem)] inset-x-3 z-30 mx-auto max-w-[calc(32rem-1.5rem)] flex items-center gap-3 rounded-2xl bg-accent text-white px-4 py-3 shadow-glow">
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
              {active && <span className="absolute inset-x-2 inset-y-2 rounded-2xl bg-accent/12" />}
              <Icon size={22} strokeWidth={active ? 2.4 : 2} className={cn('relative transition-colors', active ? 'text-accent' : 'text-muted')} />
              <span className={cn('relative text-[10.5px] font-semibold', active ? 'text-accent' : 'text-muted')}>{lang === 'sv' ? t.sv : t.en}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
