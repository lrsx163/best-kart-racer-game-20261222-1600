// Tiny WebAudio synth: engine hum, drift screech, slipstream whoosh,
// style-chain chimes that rise with the chain, item jingles, countdown beeps.
let ctx = null, engineOsc = null, engineGain = null;

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator(); engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 70; engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 620;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function engineSound(speedRatio, drifting, racing) {
  if (!ctx || !engineOsc) return;
  engineOsc.frequency.value = 65 + speedRatio * 190 + (drifting ? 26 : 0);
  engineGain.gain.value = racing ? 0.028 + speedRatio * 0.03 : 0;
}

function tone(freq, dur, type = 'square', vol = 0.07, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}

export function sfx(name) {
  if (!ctx) return;
  if (name === 'count') tone(440, 0.16);
  if (name === 'go') tone(880, 0.4, 'square', 0.09);
  if (name === 'pickup') { tone(660, 0.09); setTimeout(() => tone(990, 0.12), 70); }
  if (name === 'turbo' || name === 'pad' || name === 'driftBoost') tone(300, 0.35, 'sawtooth', 0.06, 700);
  if (name === 'rocket') tone(900, 0.4, 'sawtooth', 0.05, -650);
  if (name === 'spin') tone(520, 0.45, 'triangle', 0.09, -420);
  if (name === 'blocked' || name === 'shield') tone(520, 0.2, 'sine', 0.09, 260);
  if (name === 'bump') tone(120, 0.12, 'triangle', 0.1);
  if (name === 'lap') { tone(784, 0.12); setTimeout(() => tone(1046, 0.18), 110); }
  if (name === 'slipstream') tone(240, 0.5, 'sawtooth', 0.07, 1100);
  if (name.startsWith('chain')) tone(620 + Number(name.slice(5) || 1) * 90, 0.16, 'square', 0.06);
  if (name === 'overtake') { tone(740, 0.1); setTimeout(() => tone(1108, 0.14), 80); }
  if (name === 'finish') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28), i * 150));
}
