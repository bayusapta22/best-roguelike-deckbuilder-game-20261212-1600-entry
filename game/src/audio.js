// Tiny WebAudio bell-and-bleep synth. No audio files, no network: every sound
// is a few oscillators shaped like a struck bell or a splash.
let ctx = null;
function audioCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}
export function playBell() { tone(622, 1.0, 'sine', 0.16); tone(933, 0.65, 'sine', 0.07); tone(1244, 0.4, 'triangle', 0.05); }
export function playCard() { tone(520, 0.14, 'triangle', 0.1, 780); }
export function playHit() { tone(180, 0.2, 'square', 0.09, 70); tone(90, 0.26, 'sine', 0.14, 45); }
export function playBlock() { tone(300, 0.16, 'triangle', 0.1, 210); }
export function playCoin() { tone(1240, 0.12, 'sine', 0.09); setTimeout(() => tone(1660, 0.2, 'sine', 0.09), 70); }
export function playHeal() { tone(440, 0.3, 'sine', 0.09, 660); }
export function playHurt() { tone(220, 0.3, 'sawtooth', 0.08, 110); }
export function playVictory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.12), i * 140)); }
export function playDefeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'triangle', 0.11), i * 190)); }
