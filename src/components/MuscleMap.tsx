import type { Muscle } from '../lib/types';
import { MUSCLES } from '../data/exercises';

type Shape = { m: Muscle; d?: string; e?: [number, number, number, number, number?] };
const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${200 - Number(x)} ${y}`);
const pair = (m: Muscle, d: string): Shape[] => [{ m, d }, { m, d: mirror(d) }];
const pairE = (m: Muscle, cx: number, cy: number, rx: number, ry: number, rot = 0): Shape[] => [{ m, e: [cx, cy, rx, ry, rot] }, { m, e: [200 - cx, cy, rx, ry, -rot] }];

const FRONT: Shape[] = [
  ...pair('traps', 'M80 70 L92 60 L93 74 Z'),
  ...pairE('shoulders', 63, 88, 15, 13, -20),
  ...pair('chest', 'M99 78 L76 80 Q66 92 71 108 Q84 120 99 114 Z'),
  ...pairE('biceps', 55, 123, 9, 19, 12),
  ...pairE('forearms', 46, 168, 8, 23, 12),
  { m: 'abs', d: 'M87 120 Q100 116 113 120 L112 186 Q100 194 88 186 Z' },
  ...pair('obliques', 'M85 122 L74 118 Q70 152 80 186 L86 186 Z'),
  ...pairE('quads', 83, 250, 15, 42, 4),
  ...pair('adductors', 'M97 206 Q91 232 95 262 L99 262 L99 206 Z'),
  ...pairE('calves', 82, 340, 9, 28, 2),
];
const BACK: Shape[] = [
  { m: 'traps', d: 'M100 58 L76 77 L100 92 L124 77 Z' },
  ...pairE('shoulders', 63, 88, 15, 13, -20),
  { m: 'upperback', d: 'M80 82 L100 95 L120 82 L119 112 L100 121 L81 112 Z' },
  ...pair('lats', 'M79 114 Q70 142 88 172 L99 166 L99 124 Z'),
  ...pairE('triceps', 55, 121, 9, 19, 12),
  ...pairE('forearms', 46, 168, 8, 23, 12),
  { m: 'lowerback', d: 'M89 168 L111 168 L112 196 L88 196 Z' },
  ...pairE('glutes', 86, 214, 15, 17, 0),
  ...pairE('hamstrings', 84, 266, 13, 34, 3),
  ...pairE('calves', 82, 336, 11, 28, 2),
];

function Silhouette() {
  return (
    <g className="muscle-silhouette">
      <circle cx="100" cy="34" r="20" />
      <rect x="91" y="50" width="18" height="16" rx="6" />
      <path d="M72 68 Q100 58 128 68 L140 82 Q122 120 118 196 L82 196 Q78 120 60 82 Z" />
      <path d="M50 78 Q38 120 38 190 L52 192 Q58 140 70 96 Z" />
      <path d="M150 78 Q162 120 162 190 L148 192 Q142 140 130 96 Z" />
      <ellipse cx="44" cy="202" rx="8" ry="11" />
      <ellipse cx="156" cy="202" rx="8" ry="11" />
      <path d="M82 192 L99 196 L98 300 Q94 360 92 392 L74 392 Q70 330 68 298 Q64 240 82 192 Z" />
      <path d="M118 192 L101 196 L102 300 Q106 360 108 392 L126 392 Q130 330 132 298 Q136 240 118 192 Z" />
      <ellipse cx="82" cy="400" rx="12" ry="6" />
      <ellipse cx="118" cy="400" rx="12" ry="6" />
    </g>
  );
}

const color = (v: number) => {
  if (v <= 0) return 'rgb(var(--fg) / 0.10)';
  const a = 0.25 + Math.min(1, v) * 0.75;
  return `rgba(255, 90, 31, ${a.toFixed(2)})`;
};

export function MuscleMap({ values, side = 'both', onSelect, selected, height = 300, labels = true, lang = 'sv' }: {
  values: Partial<Record<Muscle, number>>; side?: 'front' | 'back' | 'both'; onSelect?: (m: Muscle) => void; selected?: Muscle | null; height?: number; labels?: boolean; lang?: 'sv' | 'en';
}) {
  const render = (shapes: Shape[], label: string) => (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 200 410" style={{ height }} role="img" aria-label={label}>
        <Silhouette />
        {shapes.map((s, i) => {
          const v = values[s.m] || 0;
          const common = {
            fill: color(v),
            stroke: selected === s.m ? '#FF5A1F' : 'rgb(var(--bg) / 0.6)',
            strokeWidth: selected === s.m ? 2.5 : 1,
            className: onSelect ? 'cursor-pointer transition-[fill] duration-500 hover:brightness-125' : 'transition-[fill] duration-500',
            onClick: onSelect ? () => onSelect(s.m) : undefined,
            role: onSelect ? 'button' : undefined,
            'aria-label': MUSCLES[s.m][lang],
            tabIndex: onSelect && i % 2 === 0 ? 0 : undefined,
            onKeyDown: onSelect ? (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') onSelect(s.m); } : undefined,
          };
          return s.e ? <ellipse key={i} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} transform={`rotate(${s.e[4] || 0} ${s.e[0]} ${s.e[1]})`} {...common}><title>{MUSCLES[s.m][lang]}</title></ellipse>
            : <path key={i} d={s.d} {...common}><title>{MUSCLES[s.m][lang]}</title></path>;
        })}
      </svg>
      {labels && <figcaption className="mt-1 text-xs font-semibold text-muted">{label}</figcaption>}
    </figure>
  );
  return (
    <div className="flex justify-center gap-2">
      {side !== 'back' && render(FRONT, lang === 'sv' ? 'Framsida' : 'Front')}
      {side !== 'front' && render(BACK, lang === 'sv' ? 'Baksida' : 'Back')}
    </div>
  );
}

export function sideFor(m: Muscle): 'front' | 'back' {
  return ['traps', 'upperback', 'lats', 'triceps', 'lowerback', 'glutes', 'hamstrings'].includes(m) ? 'back' : 'front';
}
