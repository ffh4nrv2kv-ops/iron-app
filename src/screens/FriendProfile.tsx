import { motion } from 'framer-motion';
import { Heart, Lock, MessageCircle, Trophy, UserX, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../lib/store';
import { useT, exName } from '../lib/i18n';
import { back, nav } from '../lib/router';
import { Avatar, Empty, Header, Segmented } from '../components/ui';
import { cn, fmtDate, fmtVol, fmtW, getExercise, relTime } from '../lib/utils';
import { isMutual, postVisibility, relation, relationLabel } from '../lib/social';
import { FeedCard } from './Social';
import { CommentsSheet, FollowButton } from './Social';
import * as A from '../lib/actions';
import type { FeedPost } from '../lib/types';

// Demodata saknar vännernas set i detalj, så vi bygger realistiska set utifrån inläggets övningar och volym.
function demoSets(post: FeedPost, exIndex: number, bodyweight: boolean) {
  const seed = [...post.id].reduce((a, c) => a + c.charCodeAt(0), 0) + exIndex * 7;
  const count = 3 + (seed % 2);
  const base = bodyweight ? 0 : [40, 60, 50, 80, 30, 70, 45, 55][(seed + exIndex) % 8];
  return Array.from({ length: count }, (_, i) => ({
    w: bodyweight ? 0 : base + (i === count - 1 && post.prs > 0 && exIndex === 0 ? 2.5 : 0),
    r: bodyweight ? 8 + ((seed + i) % 6) : [10, 8, 8, 12, 6][(seed + i) % 5],
  }));
}

const FOLLOWERS: Record<string, number> = { elin: 312, oskar: 188, amira: 141, viktor: 64, sara: 227, johan: 19 };
const TOTALS: Record<string, number> = { elin: 214, oskar: 167, amira: 98, viktor: 41, sara: 133, johan: 12 };

export default function FriendProfile({ id }: { id: string }) {
  const s = useApp();
  const t = useT();
  const lang = s.settings.lang;
  const unit = s.settings.unit;
  const f = s.friends.find((x) => x.id === id);
  const [tab, setTab] = useState<'posts' | 'workouts'>('posts');
  const [comments, setComments] = useState<FeedPost | null>(null);
  const friendRef = s.friends.find((x) => x.id === id);
  const locked = !!friendRef?.isPrivate && !(friendRef && isMutual(friendRef));
  const posts = useMemo(() => s.feed.filter((p) => p.userId === id && (mutualOf(s.friends, id) || postVisibility(p) === 'public')).sort((a, b) => b.date - a.date), [s.feed, s.friends, id]);
  const live = comments ? s.feed.find((p) => p.id === comments.id) || null : null;
  const user = (uid: string) => (uid === 'me' ? { name: s.profile.name || 'Du', avatar: s.profile.avatar } : s.friends.find((x) => x.id === uid) || { name: '?', avatar: '' });

  if (!f) return <><Header title={t('Profil', 'Profile')} onBack={() => back('/social')} /><Empty icon={<UserX size={26} />} title={t('Användaren finns inte', 'User not found')} body="" /></>;

  const rel = relation(f);
  const mutual = isMutual(f);
  const isCloud = s.auth.mode === 'supabase';
  const friendsCount = isCloud ? (mutual ? 1 : 0) : Math.max(1, Math.round((FOLLOWERS[f.id] ?? 80) * 0.42));
  const totalWorkouts = isCloud ? posts.length : (TOTALS[f.id] ?? posts.length);
  const followersCount = isCloud ? (f.following ? 1 : 0) : (FOLLOWERS[f.id] ?? 80);
  const statusTone = rel === 'friends' ? 'bg-emerald-500/15 text-emerald-500' : rel === 'followsYou' ? 'bg-accent/15 text-accent' : 'bg-fg/[0.08] text-muted';

  return (
    <div>
      <Header title={f.name} onBack={() => back('/social?tab=friends')} large={false} />
      <section className="glass rounded-[28px] p-5">
        <div className="flex items-center gap-4">
          <Avatar src={f.avatar} name={f.name} size={76} />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold leading-tight truncate">{f.name}</h2>
            <p className="text-sm text-muted">@{f.username || f.id.slice(0, 8)}{f.city ? ` · ${f.city}` : ''}</p>
            {f.isPrivate && <span className="mt-2 mr-1.5 inline-flex items-center gap-1 rounded-full bg-fg/[0.08] px-2.5 py-0.5 text-xs font-bold text-muted"><Lock size={12} />{t('Privat konto', 'Private account')}</span>}
            {rel !== 'none' && <span className={cn('mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold', statusTone)}>{rel === 'friends' && <Users size={12} />}{relationLabel(rel, lang)}</span>}
          </div>
        </div>
        <p className="mt-3 text-sm">{f.bio}</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-fg/[0.05] py-2.5"><p className="text-lg font-black tabular-nums">{totalWorkouts}</p><p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{t('Pass', 'Workouts')}</p></div>
          <div className="rounded-2xl bg-fg/[0.05] py-2.5"><p className="text-lg font-black tabular-nums">{f.streak}</p><p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Streak</p></div>
          <div className="rounded-2xl bg-fg/[0.05] py-2.5"><p className="text-lg font-black tabular-nums">{mutual ? friendsCount : followersCount}</p><p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{mutual ? t('Vänner', 'Friends') : t('Följare', 'Followers')}</p></div>
        </div>
        <div className="mt-4"><FollowButton id={f.id} size="md" block /></div>
        <p className="mt-2 text-center text-xs text-muted">
          {mutual ? t('Ni följer varandra – ni är vänner och ser varandras pass.', 'You follow each other – you are friends and can see each other’s workouts.')
            : rel === 'followsYou' ? t(`${f.name.split(' ')[0]} följer dig. Följ tillbaka så blir ni vänner.`, `${f.name.split(' ')[0]} follows you. Follow back to become friends.`)
            : rel === 'following' ? t('Du följer, men ni blir vänner först när ni följer varandra.', 'You follow them, but you become friends only when you follow each other.')
            : t('Följ varandra för att bli vänner.', 'Follow each other to become friends.')}
        </p>
      </section>

      {locked ? (
        <div className="mt-5 glass rounded-[28px] px-6 py-10 text-center">
          <div className="mx-auto h-16 w-16 rounded-full border-2 border-fg/20 grid place-items-center"><Lock size={28} /></div>
          <h3 className="mt-4 text-lg font-extrabold">{t('Det här kontot är privat', 'This account is private')}</h3>
          <p className="mt-1 text-sm text-muted">{t('Det här kontot är privat — följ varandra för att se pass och inlägg', 'This account is private — follow each other to see workouts and posts')}</p>
        </div>
      ) : (
      <>
      <Segmented className="mt-5" value={tab} onChange={setTab} options={[{ value: 'posts', label: `${t('Inlägg', 'Posts')} · ${posts.length}` }, { value: 'workouts', label: t('Senaste pass', 'Recent workouts') }]} />

      {tab === 'posts' && (
        <div className="mt-4 space-y-4">
          {posts.length === 0 && <Empty icon={<MessageCircle size={26} />} title={t('Inga inlägg än', 'No posts yet')} body={t('När personen delar ett pass dyker det upp här.', 'Shared workouts show up here.')} />}
          {posts.map((p) => <FeedCard key={p.id} p={p} onComments={setComments} />)}
        </div>
      )}

      {tab === 'workouts' && (
        <div className="mt-4 space-y-3">
          {!mutual && (
            <div className="rounded-3xl border border-accent/25 bg-accent/10 p-4 flex gap-3">
              <Lock size={20} className="text-accent shrink-0 mt-0.5" />
              <p className="text-sm">{t('Set och vikter visas när ni är vänner, alltså när ni följer varandra.', 'Sets and weights are shown once you are friends, meaning you follow each other.')}</p>
            </div>
          )}
          {posts.length === 0 && <Empty icon={<Trophy size={26} />} title={t('Inga pass än', 'No workouts yet')} body="" />}
          {posts.map((p) => (
            <article key={p.id} className="glass rounded-3xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-extrabold truncate">{p.title}</h3>
                  <p className="text-xs text-muted">{fmtDate(p.date, lang, { weekday: 'short', day: 'numeric', month: 'short' })} · {p.durationMin} min</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-black tabular-nums">{fmtVol(p.volume, unit)}</p>
                  {p.prs > 0 && <p className="text-xs font-bold text-amber-500 inline-flex items-center gap-1"><Trophy size={11} />{p.prs} PR</p>}
                </div>
              </div>
              <ul className="mt-3 space-y-2">
                {p.exercises.map((eid, i) => {
                  const ex = getExercise(eid, s.customExercises);
                  const cardio = !!ex && ex.pattern === 'cardio';
                  const bw = !!ex && ex.equipment === 'w' && !cardio;
                  const realEx = p.workoutExercises?.[i];
                  const sets = realEx?.sets?.length
                    ? realEx.sets.filter((x) => x.done).map((x) => ({ w: x.weight, r: x.reps }))
                    : demoSets(p, i, bw || cardio);
                  return (
                    <li key={eid + i} className="rounded-2xl bg-fg/[0.04] px-3 py-2">
                      <p className="text-sm font-semibold">{exName(ex, lang)}</p>
                      {mutual ? (
                        <p className="mt-0.5 text-xs text-muted tabular-nums">{cardio ? `${8 + (i % 3) * 4} min` : sets.map((x) => (x.w ? `${fmtW(x.w, unit)} × ${x.r}` : `${x.r} reps`)).join('  ·  ')}</p>
                      ) : (
                        <p className="mt-0.5 text-xs text-muted">{sets.length} set</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      )}
      </>
      )}
      <CommentsSheet post={live} onClose={() => setComments(null)} />
    </div>
  );
}

function mutualOf(friends: { id: string; following: boolean; followsYou?: boolean }[], id: string) {
  const f = friends.find((x) => x.id === id);
  return !!f && f.following && !!f.followsYou;
}
