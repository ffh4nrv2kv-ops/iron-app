import type { Friend } from './types';

export type Relation = 'friends' | 'following' | 'followsYou' | 'none';

/** Ömsesidig vänskap som på TikTok/Instagram: vänner först när båda följer varandra. */
export function relation(f: Pick<Friend, 'following' | 'followsYou'>): Relation {
  const they = !!f.followsYou;
  if (f.following && they) return 'friends';
  if (f.following) return 'following';
  if (they) return 'followsYou';
  return 'none';
}

export const isMutual = (f: Pick<Friend, 'following' | 'followsYou'>) => relation(f) === 'friends';

export function relationLabel(r: Relation, lang: 'sv' | 'en') {
  const sv = { friends: 'Vänner', following: 'Följer', followsYou: 'Följer dig', none: '' }[r];
  const en = { friends: 'Friends', following: 'Following', followsYou: 'Follows you', none: '' }[r];
  return lang === 'sv' ? sv : en;
}

export function followButtonLabel(r: Relation, lang: 'sv' | 'en') {
  const sv = { friends: 'Vänner', following: 'Följer', followsYou: 'Följ tillbaka', none: 'Följ' }[r];
  const en = { friends: 'Friends', following: 'Following', followsYou: 'Follow back', none: 'Follow' }[r];
  return lang === 'sv' ? sv : en;
}
