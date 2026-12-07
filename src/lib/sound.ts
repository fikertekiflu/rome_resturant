'use client';
// Short tones made in the browser, so there's no audio file to load.
// Browsers only allow sound after the person has tapped the page once.

let ctx: AudioContext | null = null;
function audio() {
  if (typeof window === 'undefined') return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Unlock audio on the first tap anywhere.
if (typeof window !== 'undefined') {
  const unlock = () => { audio(); window.removeEventListener('pointerdown', unlock); };
  window.addEventListener('pointerdown', unlock);
}

function play(notes: number[], gap: number, volume: number) {
  const a = audio();
  if (!a) return;
  notes.forEach((f, i) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const t = a.currentTime + i * gap;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + 0.5);
  });
}

/** Kitchen: loud, three rising notes — hard to miss. */
export function orderChime() {
  play([784, 988, 1319], 0.16, 0.4);
  navigator.vibrate?.([150, 80, 150, 80, 150]);
}

/** Customer: soft two-note "ding". */
export function statusChime() {
  play([988, 1319], 0.14, 0.2);
  navigator.vibrate?.(80);
}
