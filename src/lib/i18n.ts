import { useApp } from './store';
import type { Exercise, Lang, Muscle } from './types';
import { MUSCLES, EQUIP } from '../data/exercises';
import type { Equip } from './types';

export function useLang(): Lang { return useApp().settings.lang; }
export function useT() {
  const lang = useLang();
  return (sv: string, en: string) => (lang === 'sv' ? sv : en);
}
export const exName = (ex: Exercise | undefined, lang: Lang) => (ex ? (lang === 'sv' ? ex.sv : ex.en) : '–');
export const muscleName = (m: Muscle, lang: Lang) => MUSCLES[m][lang];
export const equipName = (e: Equip, lang: Lang) => EQUIP[e][lang];

export const QUOTES: { sv: string; en: string }[] = [
  { sv: 'Disciplin är att välja det du vill ha mest framför det du vill ha nu.', en: 'Discipline is choosing what you want most over what you want now.' },
  { sv: 'Varje rep räknas. Även de tunga dagarna.', en: 'Every rep counts. Especially on the hard days.' },
  { sv: 'Du blir inte starkare av att tänka på det. Lyft.', en: "Thinking about it won't make you stronger. Lift." },
  { sv: 'Små framsteg varje vecka blir stora resultat varje år.', en: 'Small wins every week become big results every year.' },
  { sv: 'Motivation får dig att börja. Vana får dig att fortsätta.', en: 'Motivation gets you started. Habit keeps you going.' },
  { sv: 'Järnet ljuger aldrig.', en: 'The iron never lies.' },
  { sv: 'Den bästa träningen är den du faktiskt gör.', en: 'The best workout is the one you actually do.' },
  { sv: 'Starkare än igår – det är hela målet.', en: 'Stronger than yesterday – that is the whole goal.' },
];
