import { useSyncExternalStore } from 'react';

const get = () => (location.hash.replace(/^#/, '') || '/');
function subscribe(cb: () => void) { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); }
export function useRoute() {
  const path = useSyncExternalStore(subscribe, get);
  const parts = path.split('?')[0].split('/').filter(Boolean);
  return { path, parts, root: '/' + (parts[0] || ''), param: parts[1], query: new URLSearchParams(path.split('?')[1] || '') };
}
let depth = 0;
export function nav(path: string, replace = false) {
  if (replace) { history.replaceState(null, '', '#' + path); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else { depth++; location.hash = path; }
  window.scrollTo({ top: 0 });
}
export function back(fallback = '/') {
  if (depth > 0) { depth--; history.back(); } else nav(fallback, true);
}
