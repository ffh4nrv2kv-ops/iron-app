import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Globe, Plus, Heart, MessageCircle, Send, Trophy, UserPlus, UserCheck, Flame, Medal, Target, Award, Lock, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName } from '../lib/i18n';
import { back, useRoute } from '../lib/router';
import { Avatar, Button, Card, Empty, Header, Input, Segmented, Sheet, toast } from '../components/ui';
import { allPRs, cn, finished, fmtVol, getExercise, relTime, startOfWeek, streakDays, workoutVolume, exerciseHistory, fmtBig, toUnit } from '../lib/utils';
import * as A from '../lib/actions';
import type { AppState, FeedPost } from '../lib/types';
import { canSeePost, followButtonLabel, postVisibility, relation, relationLabel } from '../lib/social';
import { PostComposer } from '../components/PostComposer';
import { nav } from '../lib/router';
import { hasSupabase, searchCloudProfiles } from '../lib/supabase';
import { refreshSocial } from '../lib/sync';
import type { Friend } from '../lib/types';

type Tab = 'feed' | 'leaderboard' | 'challenges' | 'badges' | 'friends';

export default function Social() {
  const t = useT();
  const { query } = useRoute();
  const [tab, setTab] = useState<Tab>((query.get('tab') as Tab) || 'feed');
  const qTab = query.get('tab');
  useEffect(() => { if (qTab && ['feed', 'leaderboard', 'challenges', 'badges', 'friends'].includes(qTab)) setTab(qTab as Tab); }, [qTab]);
  useEffect(() => { if (hasSupabase) { refreshSocial(); } }, []);
  return (
    <div>
      <Header title={t('Gemenskap', 'Community')} onBack={() => back('/')} />
      <div>
        <Segmented className="w-full [&_button]:px-1 [&_button]:text-[13px] [&_span]:whitespace-nowrap" value={tab} onChange={setTab} options={[
          { value: 'feed', label: t('Flöde', 'Feed') }, { value: 'leaderboard', label: t('Topplista', 'Leaders') },
          { value: 'challenges', label: t('Utmaningar', 'Challenges') }, { value: 'badges', label: t('Märken', 'Badges') }, { value: 'friends', label: t('Vänner', 'Friends') },
        ]} />
      </div>
      {tab === 'feed' && <Feed />}
      {tab === 'leaderboard' && <Leaderboard />}
      {tab === 'challenges' && <Challenges />}
      {tab === 'badges' && <Badges />}
      {tab === 'friends' && <Friends />}
    </div>
  );
}

function useUser() {
  const s = useApp();
  return (id: string) => (id === 'me' ? { name: s.profile.name || 'Du', avatar: s.profile.avatar } : s.friends.find((f) => f.id === id) || { name: '?', avatar: '' });
}

function VisibilityBadge({ v }: { v: 'public' | 'friends' }) {
  const t = useT();
  return v === 'friends'
    ? <span className="inline-flex items-center gap-1 rounded-full bg-fg/[0.08] px-2 py-0.5 text-[11px] font-bold text-muted"><Lock size={11} />{t('Bara vänner', 'Friends only')}</span>
    : <span className="inline-flex items-center gap-1 rounded-full bg-fg/[0.06] px-2 py-0.5 text-[11px] font-bold text-muted"><Globe size={11} />{t('Alla', 'Everyone')}</span>;
}

export function FeedCard({ p, onComments }: { p: FeedPost; onComments: (p: FeedPost) => void }) {
  const s = useApp();
  const t = useT();
  const user = useUser();
  const u = user(p.userId);
  const liked = p.likes.includes('me');
  const unit = s.settings.unit;
  return (
    <motion.article initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl overflow-hidden">
      <div className="flex items-center gap-3 p-3.5">
        <button className="flex flex-1 min-w-0 items-center gap-3 text-left" onClick={() => p.userId !== 'me' && nav('/friend/' + p.userId)} aria-label={u.name}>
          <Avatar src={u.avatar} name={u.name} size={40} />
          <div className="min-w-0">
            <p className="font-bold truncate leading-tight">{u.name}</p>
            <p className="text-xs text-muted truncate">{p.title} · {relTime(p.date, s.settings.lang)}</p>
          </div>
        </button>
        <VisibilityBadge v={postVisibility(p)} />
      </div>
      {p.image ? (
        <div className="relative bg-zinc-900">
          <img src={p.image} alt={p.caption || p.title} loading="lazy" decoding="async" className="block w-full object-cover bg-zinc-900" style={{ aspectRatio: '4 / 5', maxHeight: 480 }} />
          {(p.durationMin > 0 || p.volume > 0) && (
            <div className="absolute left-3 bottom-3 flex items-center gap-2 rounded-full bg-black/55 backdrop-blur px-3 py-1.5 text-xs font-bold text-white tabular-nums">
              <span className="inline-flex items-center gap-1"><Clock size={12} />{p.durationMin} min</span>
              <span>{fmtVol(p.volume, unit)}</span>
              {p.prs > 0 && <span className="inline-flex items-center gap-1 text-amber-300"><Trophy size={12} />{p.prs} PR</span>}
            </div>
          )}
        </div>
      ) : (
        <div className="mx-3.5 rounded-2xl bg-fg/[0.04] p-3">
          <div className="flex gap-4 text-sm">
            <span><b className="tabular-nums">{p.durationMin}</b> <span className="text-muted">min</span></span>
            <span><b className="tabular-nums">{fmtVol(p.volume, unit)}</b> <span className="text-muted">{t('volym', 'volume')}</span></span>
            <span><b>{p.exercises.length}</b> <span className="text-muted">{t('övningar', 'exercises')}</span></span>
            {p.prs > 0 && <span className="ml-auto inline-flex items-center gap-1 text-amber-500 font-bold"><Trophy size={13} />{p.prs} PR</span>}
          </div>
          {p.exercises.length > 0 && <p className="mt-1.5 text-sm text-muted line-clamp-2">{p.exercises.map((id) => exName(getExercise(id, s.customExercises), s.settings.lang).replace(/ \(.*\)/, '')).join(' · ')}</p>}
        </div>
      )}
      <div className="flex items-center gap-1 px-1.5 pt-1">
        <motion.button whileTap={{ scale: 0.85 }} onClick={() => A.toggleLike(p.id)} aria-pressed={liked} aria-label={t('Gilla', 'Like')} className={cn('flex items-center gap-1.5 h-11 px-3 rounded-2xl font-semibold', liked ? 'text-accent' : 'text-fg')}>
          <motion.span key={String(liked)} initial={{ scale: liked ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 12 }}><Heart size={23} fill={liked ? 'currentColor' : 'none'} /></motion.span>
          <span className="tabular-nums">{p.likes.length}</span>
        </motion.button>
        <button onClick={() => onComments(p)} className="flex items-center gap-1.5 h-11 px-3 rounded-2xl font-semibold text-fg" aria-label={t('Kommentarer', 'Comments')}><MessageCircle size={23} /><span className="tabular-nums">{p.comments.length}</span></button>
        {p.likes.length > 0 && <p className="ml-auto pr-3 text-xs text-muted truncate">{t('Gillat av', 'Liked by')} {p.likes.slice(0, 2).map((l) => user(l).name.split(' ')[0]).join(', ')}{p.likes.length > 2 ? ` +${p.likes.length - 2}` : ''}</p>}
      </div>
      {p.caption && <p className="px-4 pb-1 text-[15px] leading-snug"><b>{u.name.split(' ')[0]}</b> {p.caption}</p>}
      {p.comments.length > 0 && (
        <button onClick={() => onComments(p)} className="block px-4 pb-1 text-sm text-muted text-left">
          {p.comments.length === 1 ? t('Visa kommentaren', 'View the comment') : t(`Visa alla ${p.comments.length} kommentarer`, `View all ${p.comments.length} comments`)}
        </button>
      )}
      <div className="h-3" />
    </motion.article>
  );
}

function Feed() {
  const s = useApp();
  const t = useT();
  const [comments, setComments] = useState<FeedPost | null>(null);
  const [compose, setCompose] = useState(false);
  const [filter, setFilter] = useState<'all' | 'friends'>('all');
  const posts = s.feed.filter((p) => canSeePost(p, s.friends, filter)).sort((a, b) => b.date - a.date);
  const live = comments ? s.feed.find((p) => p.id === comments.id) || null : null;
  return (
    <div className="mt-4">
      <div className="flex items-center gap-2">
        {([['all', t('Alla', 'Everyone')], ['friends', t('Bara vänner', 'Friends only')]] as const).map(([v, label]) => (
          <button key={v} onClick={() => setFilter(v)} aria-pressed={filter === v} className={cn('h-9 px-4 rounded-full text-sm font-bold transition-colors', filter === v ? 'bg-fg text-bg' : 'bg-fg/[0.06] text-muted')}>{label}</button>
        ))}
        <Button size="sm" className="ml-auto" icon={<Plus size={16} />} onClick={() => setCompose(true)}>{t('Nytt inlägg', 'New post')}</Button>
      </div>
      {posts.length === 0 ? (
        <Empty icon={<UserPlus size={26} />} title={filter === 'friends' ? t('Inga väninlägg än', 'No friend posts yet') : t('Ditt flöde är tomt', 'Your feed is empty')} body={t('Dela ett pass eller följ vänner för att se deras inlägg här.', 'Share a workout or follow friends to see their posts here.')} />
      ) : (
        <div className="mt-4 space-y-4">
          {posts.map((p) => <FeedCard key={p.id} p={p} onComments={setComments} />)}
        </div>
      )}
      <CommentsSheet post={live} onClose={() => setComments(null)} />
      <PostComposer open={compose} onClose={() => setCompose(false)} />
    </div>
  );
}

export function CommentsSheet({ post, onClose }: { post: FeedPost | null; onClose: () => void }) {
  const s = useApp();
  const t = useT();
  const user = useUser();
  const [txt, setTxt] = useState('');
  const send = () => { if (!post || !txt.trim()) return; A.addComment(post.id, txt.trim().slice(0, 280)); setTxt(''); };
  return (
    <Sheet open={!!post} onClose={onClose} title={t('Kommentarer', 'Comments')}>
      {post && (
        <>
          {post.comments.length === 0 && <p className="py-6 text-center text-sm text-muted">{t('Bli först att peppa! 💪', 'Be the first to cheer! 💪')}</p>}
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {post.comments.map((c) => { const u = user(c.userId); return (
                <motion.div key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex gap-3">
                  <Avatar src={u.avatar} name={u.name} size={34} />
                  <div className="flex-1 rounded-2xl bg-fg/[0.05] px-3 py-2"><p className="text-sm"><b>{u.name.split(' ')[0]}</b> <span className="text-xs text-muted">{relTime(c.date, s.settings.lang)}</span></p><p className="text-[15px]">{c.text}</p></div>
                  {c.userId === 'me' && <button onClick={() => A.deleteComment(post.id, c.id)} className="h-9 w-9 grid place-items-center text-muted" aria-label={t('Ta bort', 'Delete')}><Trash2 size={15} /></button>}
                </motion.div>
              ); })}
            </AnimatePresence>
          </div>
          <div className="sticky bottom-0 mt-4 flex gap-2 bg-surface pt-2">
            <Input value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder={t('Skriv en kommentar…', 'Write a comment…')} maxLength={280} aria-label={t('Kommentar', 'Comment')} />
            <Button className="h-12 w-12 !px-0 shrink-0" disabled={!txt.trim()} onClick={send} aria-label={t('Skicka', 'Send')}><Send size={18} /></Button>
          </div>
        </>
      )}
    </Sheet>
  );
}

function myWeek(s: AppState) {
  const ws = finished(s.workouts).filter((w) => w.startedAt >= startOfWeek(Date.now()));
  return { vol: ws.reduce((a, w) => a + workoutVolume(w), 0), n: ws.length };
}

function Leaderboard() {
  const s = useApp();
  const t = useT();
  const [metric, setMetric] = useState<'vol' | 'n' | 'streak'>('vol');
  const me = myWeek(s);
  const rows = [
    { id: 'me', name: s.profile.name || t('Du', 'You'), avatar: s.profile.avatar, vol: me.vol, n: me.n, streak: streakDays(s.workouts) },
    ...s.friends.filter((f) => f.following).map((f) => ({ id: f.id, name: f.name, avatar: f.avatar, vol: f.volumeWeek, n: f.workoutsWeek, streak: f.streak })),
  ].sort((a, b) => b[metric] - a[metric]);
  return (
    <div className="mt-4">
      <Segmented value={metric} onChange={setMetric} options={[{ value: 'vol', label: t('Volym', 'Volume') }, { value: 'n', label: t('Pass', 'Workouts') }, { value: 'streak', label: 'Streak' }]} />
      <p className="mt-3 text-xs text-muted text-center">{t('Denna vecka · du och vännerna du följer', 'This week · you and friends you follow')}</p>
      <div className="mt-3 space-y-2">
        {rows.map((r, i) => (
          <motion.div key={r.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
            onClick={() => r.id !== 'me' && nav('/friend/' + r.id)} role={r.id === 'me' ? undefined : 'button'}
            className={cn('flex items-center gap-3 rounded-3xl p-3 pr-4', r.id === 'me' ? 'bg-accent/12 ring-1 ring-accent/40' : 'glass cursor-pointer')}>
            <span className={cn('w-8 text-center text-lg font-black', i === 0 ? 'text-amber-400' : i === 1 ? 'text-zinc-300' : i === 2 ? 'text-orange-400' : 'text-muted')}>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
            <Avatar src={r.avatar} name={r.name} size={42} />
            <p className="flex-1 font-bold truncate">{r.name}{r.id === 'me' && <span className="text-accent"> · {t('du', 'you')}</span>}</p>
            <p className="font-black tabular-nums">{metric === 'vol' ? fmtVol(r.vol, s.settings.unit) : metric === 'n' ? r.n : `${r.streak} d`}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Challenges() {
  const s = useApp();
  const t = useT();
  const me = myWeek(s);
  const weekWs = finished(s.workouts).filter((w) => w.startedAt >= startOfWeek(Date.now()));
  const legSets = weekWs.reduce((a, w) => a + w.exercises.filter((e) => ['quads', 'hamstrings', 'glutes', 'calves'].includes(getExercise(e.exerciseId, s.customExercises)?.primary || '')).reduce((b, e) => b + e.sets.filter((x) => x.done && x.type !== 'warmup').length, 0), 0);
  const prsWeek = allPRs(s.workouts).filter((p) => p.date >= startOfWeek(Date.now())).length;
  const daysLeft = 7 - ((new Date().getDay() + 6) % 7);
  const list = [
    { id: 'volume-50k', icon: <Flame size={22} />, sv: '50 ton-veckan', en: '50-tonne week', dSv: 'Lyft totalt 50 000 kg den här veckan.', dEn: 'Lift 50,000 kg total this week.', cur: me.vol, goal: 50000, fmt: (v: number) => fmtVol(v, s.settings.unit), joined: 1240 },
    { id: 'workouts-4', icon: <Target size={22} />, sv: 'Fyra pass', en: 'Four sessions', dSv: 'Genomför 4 pass innan söndag.', dEn: 'Complete 4 workouts before Sunday.', cur: me.n, goal: 4, fmt: (v: number) => String(v), joined: 3120 },
    { id: 'legs-30', icon: <Medal size={22} />, sv: 'Skippa inte bendagen', en: "Don't skip leg day", dSv: '30 arbetsset för ben denna vecka.', dEn: '30 working sets for legs this week.', cur: legSets, goal: 30, fmt: (v: number) => String(v), joined: 860 },
    { id: 'pr-2', icon: <Trophy size={22} />, sv: 'PR-jakten', en: 'PR hunt', dSv: 'Sätt 2 nya personliga rekord.', dEn: 'Set 2 new personal records.', cur: prsWeek, goal: 2, fmt: (v: number) => String(v), joined: 540 },
  ];
  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-muted">{t(`Veckans utmaningar · ${daysLeft} dagar kvar`, `Weekly challenges · ${daysLeft} days left`)}</p>
      {list.map((c, i) => {
        const joined = s.challengesJoined.includes(c.id);
        const pct = Math.min(1, c.cur / c.goal);
        return (
          <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className={cn(pct >= 1 && joined && 'ring-1 ring-emerald-500/50')}>
              <div className="flex items-start gap-3">
                <div className={cn('h-12 w-12 rounded-2xl grid place-items-center shrink-0', joined ? 'bg-gradient-to-br from-accent-400 to-accent-600 text-white' : 'bg-fg/[0.07] text-accent')}>{c.icon}</div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-extrabold">{t(c.sv, c.en)}</h3>
                  <p className="text-sm text-muted">{t(c.dSv, c.dEn)}</p>
                  <p className="text-xs text-muted mt-0.5">{(c.joined + (joined ? 1 : 0)).toLocaleString('sv-SE')} {t('deltar', 'joined')}</p>
                </div>
                <Button size="sm" variant={joined ? 'secondary' : 'primary'} onClick={() => { A.toggleChallenge(c.id); toast(joined ? t('Du lämnade utmaningen', 'You left the challenge') : t('Du är med! 🔥', "You're in! 🔥"), joined ? 'info' : 'ok'); }}>{joined ? t('Med', 'Joined') : t('Gå med', 'Join')}</Button>
              </div>
              {joined && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs font-semibold"><span>{c.fmt(c.cur)}</span><span className="text-muted">{c.fmt(c.goal)}</span></div>
                  <div className="mt-1 h-2.5 rounded-full bg-fg/10 overflow-hidden"><motion.div className={cn('h-full rounded-full', pct >= 1 ? 'bg-emerald-500' : 'bg-gradient-to-r from-accent-300 to-accent')} initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.9 }} /></div>
                  {pct >= 1 && <p className="mt-1.5 text-xs font-bold text-emerald-500">{t('Avklarad! 🎉', 'Completed! 🎉')}</p>}
                </div>
              )}
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

export function useBadges() {
  const s = useApp();
  return useMemo(() => {
    const fin = finished(s.workouts);
    const bench = exerciseHistory(s.workouts, 'bench-press_b');
    const squat = exerciseHistory(s.workouts, 'squat_b');
    const dl = exerciseHistory(s.workouts, 'deadlift_b');
    const maxW = (h: typeof bench) => Math.max(0, ...h.map((x) => x.maxWeight));
    const totalVol = fin.reduce((a, w) => a + workoutVolume(w), 0);
    const streak = streakDays(s.workouts);
    const prs = allPRs(s.workouts).length;
    const early = fin.some((w) => new Date(w.startedAt).getHours() < 7);
    return [
      { id: 'first', sv: 'Första passet', en: 'First workout', dSv: 'Logga ditt första pass', dEn: 'Log your first workout', emoji: '🎯', got: fin.length >= 1, p: Math.min(1, fin.length) },
      { id: '10', sv: '10 pass', en: '10 workouts', dSv: 'Genomför 10 pass', dEn: 'Complete 10 workouts', emoji: '🔟', got: fin.length >= 10, p: fin.length / 10 },
      { id: '50', sv: '50 pass', en: '50 workouts', dSv: 'Genomför 50 pass', dEn: 'Complete 50 workouts', emoji: '🏅', got: fin.length >= 50, p: fin.length / 50 },
      { id: '100', sv: '100 pass', en: '100 workouts', dSv: 'Genomför 100 pass', dEn: 'Complete 100 workouts', emoji: '💯', got: fin.length >= 100, p: fin.length / 100 },
      { id: 'bench100', sv: '100 kg bänk', en: '100 kg bench', dSv: 'Bänkpressa 100 kg', dEn: 'Bench press 100 kg', emoji: '🏋️', got: maxW(bench) >= 100, p: maxW(bench) / 100 },
      { id: 'squat140', sv: '140 kg knäböj', en: '140 kg squat', dSv: 'Knäböj med 140 kg', dEn: 'Squat 140 kg', emoji: '🦵', got: maxW(squat) >= 140, p: maxW(squat) / 140 },
      { id: 'dl150', sv: '150-klubben', en: '150 club', dSv: 'Marklyft 150 kg', dEn: 'Deadlift 150 kg', emoji: '⛓️', got: maxW(dl) >= 150, p: maxW(dl) / 150 },
      { id: 'streak7', sv: '7-dagars streak', en: '7-day streak', dSv: 'Håll streaken i 7 dagar', dEn: 'Keep a 7-day streak', emoji: '🔥', got: streak >= 7, p: streak / 7 },
      { id: 'streak30', sv: '30-dagars streak', en: '30-day streak', dSv: 'Håll streaken i 30 dagar', dEn: 'Keep a 30-day streak', emoji: '🌋', got: streak >= 30, p: streak / 30 },
      { id: 'pr10', sv: 'Rekordmaskin', en: 'PR machine', dSv: 'Sätt 10 personliga rekord', dEn: 'Set 10 personal records', emoji: '🏆', got: prs >= 10, p: prs / 10 },
      { id: 'ton', sv: 'Miljonklubben', en: 'Million club', dSv: 'Lyft 1 000 000 kg totalt', dEn: 'Lift 1,000,000 kg total', emoji: '🚀', got: totalVol >= 1e6, p: totalVol / 1e6 },
      { id: 'early', sv: 'Morgonpigg', en: 'Early bird', dSv: 'Träna före kl. 07', dEn: 'Train before 7 am', emoji: '🌅', got: early, p: early ? 1 : 0 },
    ];
  }, [s.workouts]);
}

function Badges() {
  const s = useApp();
  const t = useT();
  const badges = useBadges();
  const got = badges.filter((b) => b.got).length;
  const streak = streakDays(s.workouts);
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-3">
        <Card className="!p-4"><Flame className="text-accent" size={22} fill="currentColor" /><p className="mt-1 text-3xl font-black tabular-nums">{streak}</p><p className="text-xs text-muted">{t('dagars streak', 'day streak')}</p></Card>
        <Card className="!p-4"><Award className="text-amber-400" size={22} /><p className="mt-1 text-3xl font-black tabular-nums">{got}<span className="text-lg text-muted">/{badges.length}</span></p><p className="text-xs text-muted">{t('märken', 'badges')}</p></Card>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {badges.map((b, i) => (
          <motion.div key={b.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.03 }}
            className={cn('rounded-3xl p-3 text-center', b.got ? 'bg-gradient-to-br from-accent/20 to-amber-400/10 ring-1 ring-accent/30' : 'bg-fg/[0.04]')}>
            <div className={cn('mx-auto h-14 w-14 rounded-full grid place-items-center text-3xl', !b.got && 'grayscale opacity-40')}>{b.got ? b.emoji : <span className="relative">{b.emoji}<Lock size={14} className="absolute -bottom-1 -right-2 text-muted" /></span>}</div>
            <p className="mt-1 text-[13px] font-bold leading-tight">{t(b.sv, b.en)}</p>
            <p className="text-[10px] text-muted leading-tight mt-0.5">{t(b.dSv, b.dEn)}</p>
            {!b.got && <div className="mt-2 h-1.5 rounded-full bg-fg/10 overflow-hidden"><div className="h-full bg-accent rounded-full" style={{ width: `${Math.min(100, b.p * 100)}%` }} /></div>}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Friends() {
  const s = useApp();
  const t = useT();
  const [q, setQ] = useState('');
  const [remote, setRemote] = useState<Friend[]>([]);
  const [searching, setSearching] = useState(false);
  const isCloud = hasSupabase && s.auth.mode === 'supabase' && !!s.auth.userId;

  useEffect(() => {
    if (!isCloud || !s.auth.userId) { setRemote([]); return; }
    const trimmed = q.trim();
    if (!trimmed) { setRemote([]); return; }
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      const found = await searchCloudProfiles(trimmed, s.auth.userId!);
      if (!cancelled) {
        setRemote(found);
        setSearching(false);
      }
    }, 280);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [q, isCloud, s.auth.userId]);

  const merged = useMemo(() => {
    const byId = new Map<string, Friend>();
    for (const f of s.friends) byId.set(f.id, f);
    for (const r of remote) {
      if (!byId.has(r.id)) byId.set(r.id, r);
    }
    return Array.from(byId.values());
  }, [s.friends, remote]);

  const list = merged.filter((f) =>
    f.name.toLowerCase().includes(q.toLowerCase()) ||
    (f.username || '').toLowerCase().includes(q.toLowerCase()) ||
    f.city.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="mt-4">
      <Input placeholder={t('Sök användare eller vänner…', 'Search users or friends…')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Sök vänner', 'Search friends')} />
      {searching && <p className="mt-2 text-xs text-muted px-1">{t('Söker…', 'Searching…')}</p>}
      {!searching && list.length === 0 && (
        <p className="mt-4 text-center text-sm text-muted">
          {q.trim() ? t('Inga användare hittades.', 'No users found.') : t('Inga vänner ännu – sök efter ett namn eller bjud in en träningskompis!', 'No friends yet – search by name or invite a training buddy!')}
        </p>
      )}
      {(['friends', 'following', 'suggested'] as const).map((grp) => {
        const items = list.filter((f) => {
          const r = relation(f);
          return grp === 'friends' ? r === 'friends' : grp === 'following' ? r === 'following' : r === 'followsYou' || r === 'none';
        });
        if (!items.length) return null;
        return (
          <section key={grp} className="mt-5">
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted">{grp === 'friends' ? t('Vänner', 'Friends') : grp === 'following' ? t('Följer', 'Following') : t('Förslag', 'Suggested')} · {items.length}</h3>
            <div className="space-y-2">
              {items.map((f) => (
                <div key={f.id} className="glass rounded-3xl p-3 flex items-center gap-3">
                  <button className="flex flex-1 min-w-0 items-center gap-3 text-left" onClick={() => { A.upsertFriend(f); nav('/friend/' + f.id); }}>
                    <Avatar src={f.avatar} name={f.name} size={48} />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold truncate flex items-center gap-1.5">{f.name}{relation(f) === 'friends' && <span className="shrink-0 rounded-full bg-emerald-500/15 text-emerald-500 px-1.5 text-[10px] font-bold">{t('Vänner', 'Friends')}</span>}</p>
                      <p className="text-xs text-muted truncate">{f.city} · {f.bio}</p>
                      <p className="text-xs font-semibold"><span className="text-accent">🔥 {f.streak} {t('dagar', 'days')}</span>{relation(f) === 'followsYou' && <span className="ml-2 rounded-full bg-fg/[0.08] px-1.5 text-[10px] text-muted">{relationLabel('followsYou', s.settings.lang)}</span>}</p>
                    </div>
                  </button>
                  <FollowButton id={f.id} friend={f} />
                </div>
              ))}
            </div>
          </section>
        );
      })}
      <Card className="mt-6 text-center">
        <p className="font-bold">{t('Bjud in en träningskompis', 'Invite a training buddy')}</p>
        <p className="text-sm text-muted">{t('Det är roligare – och du tränar oftare.', "It's more fun – and you'll train more often.")}</p>
        <Button className="mt-3" variant="secondary" onClick={async () => {
          const url = location.origin + import.meta.env.BASE_URL;
          try { if (navigator.share) await navigator.share({ title: 'IRON', text: t('Träna med mig på IRON!', 'Train with me on IRON!'), url }); else { await navigator.clipboard.writeText(url); toast(t('Länk kopierad', 'Link copied')); } } catch { /* avbrutet */ }
        }}>{t('Dela inbjudan', 'Share invite')}</Button>
      </Card>
    </div>
  );
}

export function FollowButton({ id, friend, size = 'sm', block }: { id: string; friend?: Friend; size?: 'sm' | 'md' | 'lg'; block?: boolean }) {
  const s = useApp();
  const t = useT();
  const f = s.friends.find((x) => x.id === id) || friend;
  if (!f) return null;
  const r = relation(f);
  const lang = s.settings.lang;
  const label = followButtonLabel(r, lang);
  const primary = r === 'none' || r === 'followsYou';
  return (
    <Button size={size} block={block} variant={primary ? 'primary' : 'secondary'} aria-label={(f.following ? t('Sluta följa', 'Unfollow') : label) + ' ' + f.name}
      icon={f.following ? <UserCheck size={15} /> : <UserPlus size={15} />}
      onClick={(e) => {
        e.stopPropagation();
        A.upsertFriend(f);
        A.toggleFollow(f.id);
        const first = f.name.split(' ')[0];
        if (f.following) toast(t(`Slutade följa ${first}`, `Unfollowed ${first}`), 'info');
        else if (f.followsYou) toast(t(`Ni är nu vänner med ${first} 🤝`, `You and ${first} are now friends 🤝`));
        else toast(t(`Du följer nu ${first}`, `Now following ${first}`));
      }}>
      {label}
    </Button>
  );
}
