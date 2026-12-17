import { AnimatePresence, motion } from 'framer-motion';
import { Dumbbell, Home as HomeIcon, LineChart, ListChecks, User, Timer, ChevronUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from './lib/store';
import { useRoute, nav } from './lib/router';
import { ToastHost } from './components/ui';
import { cn, fmtDuration } from './lib/utils';
import { runReminders } from './lib/actions';
import Home from './screens/Home';
import Routines from './screens/Routines';
import Exercises from './screens/Exercises';
import ExerciseDetail from './screens/ExerciseDetail';
import Progress from './screens/Progress';
import Profile from './screens/Profile';
import LiveWorkout from './screens/LiveWorkout';
import Finish from './screens/Finish';
import RoutineEditor from './screens/RoutineEditor';
import ProgramDetail from './screens/ProgramDetail';
import Generator from './screens/Generator';
import Body from './screens/Body';
import Nutrition from './screens/Nutrition';
import Social from './screens/Social';
import Notifications from './screens/Notifications';
import Settings from './screens/Settings';
import Paywall from './screens/Paywall';
import Onboarding from './screens/Onboarding';
import Auth from './screens/Auth';
import History from './screens/History';
import WorkoutDetail from './screens/WorkoutDetail';

const TABS = [
  { path: '/', icon: HomeIcon, sv: 'Hem', en: 'Home' },
  { path: '/routines', icon: ListChecks, sv: 'Pass', en: 'Workouts' },
  { path: '/exercises', icon: Dumbbell, sv: 'Övningar', en: 'Exercises' },
  { path: '/progress', icon: LineChart, sv: 'Framsteg', en: 'Progress' },
  { path: '/profile', icon: User, sv: 'Profil', en: 'Profile' },
];
const FULLSCREEN = ['/workout', '/onboarding', '/auth', '/paywall', '/finish'];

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
    case '/history': screen = param ? <WorkoutDetail id={param} /> : <History />; break;
    default: screen = <Home />;
  }
  const full = FULLSCREEN.includes(root);
  const tabRoot = { '/exercise': '/exercises', '/routine': '/routines', '/program': '/routines', '/generator': '/routines', '/body': '/progress', '/history': '/progress', '/nutrition': '/', '/social': '/', '/notifications': '/', '/settings': '/profile' }[root] || root;

  return (
    <div className="mx-auto min-h-[100dvh] max-w-lg relative">
      <AnimatePresence mode="wait" initial={false}>
        <motion.main key={path.split('?')[0]} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
          className={cn('px-4', full ? 'pb-safe' : 'pb-tab')}>
          {screen}
        </motion.main>
      </AnimatePresence>
      {!full && s.active && <ActiveBar startedAt={s.active.startedAt} name={s.active.name} />}
      {!full && <TabBar current={tabRoot} lang={s.settings.lang} />}
      <ToastHost />
    </div>
  );
}

function ActiveBar({ startedAt, name }: { startedAt: number; name: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  return (
    <motion.button initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={() => nav('/workout')}
      className="fixed z-40 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[480px] bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] flex items-center gap-3 rounded-2xl bg-gradient-to-r from-accent-400 to-accent-600 px-4 h-14 text-white shadow-glow">
      <Timer size={20} />
      <div className="flex-1 text-left min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">Pågående pass</p>
        <p className="font-bold truncate leading-tight">{name}</p>
      </div>
      <span className="font-extrabold tabular-nums text-lg">{fmtDuration(now - startedAt)}</span>
      <ChevronUp size={20} />
    </motion.button>
  );
}

function TabBar({ current, lang }: { current: string; lang: 'sv' | 'en' }) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 mx-auto max-w-lg" aria-label="Huvudmeny">
      <div className="mx-3 mb-[max(env(safe-area-inset-bottom),0.75rem)] rounded-[26px] glass !bg-card/80 flex h-[68px] items-stretch px-1">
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
