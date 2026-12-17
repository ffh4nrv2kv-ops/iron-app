let ctx: AudioContext | null = null;
function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function unlockAudio() { getCtx(); }
export function beep(times = 3) {
  const c = getCtx();
  if (!c) return;
  for (let i = 0; i < times; i++) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = i === times - 1 ? 1320 : 880;
    const t = c.currentTime + i * 0.22;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.2);
  }
}
export function vibrate(pattern: number | number[] = [200, 100, 200]) {
  try { navigator.vibrate?.(pattern); } catch { /* ignore */ }
}
export function tick() { vibrate(12); }
