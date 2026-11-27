// Turkey Run: tiny WebAudio sound kit. No audio files, no network:
// every effect is a short oscillator/envelope phrase synthesized on the fly.

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, durationMs, type, volume, delayMs = 0) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delayMs / 1000;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + durationMs / 1000);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationMs / 1000);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + durationMs / 1000 + 0.05);
}

export const sfx = {
  jump() { tone(420, 760, 150, 'sine', 0.16); },
  flap() { tone(520, 900, 120, 'triangle', 0.13); },
  corn() { tone(880, 880, 70, 'sine', 0.14); tone(1318, 1318, 90, 'sine', 0.12, 60); },
  feather() { tone(660, 660, 80, 'sine', 0.14); tone(990, 990, 80, 'sine', 0.14, 70); tone(1320, 1320, 140, 'sine', 0.13, 140); },
  hit() { tone(220, 70, 260, 'sawtooth', 0.22); tone(140, 55, 300, 'square', 0.12, 20); },
  gobble() {
    // A three-note gobble: the turkey's own war cry.
    tone(300, 210, 90, 'square', 0.1);
    tone(340, 230, 90, 'square', 0.1, 95);
    tone(300, 180, 130, 'square', 0.1, 190);
  },
  escaped() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, n, 220, 'triangle', 0.16, i * 130));
  },
  caught() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => tone(n, n * 0.94, 260, 'triangle', 0.15, i * 170));
  },
  click() { tone(700, 700, 40, 'sine', 0.08); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
