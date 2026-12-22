// Neon Harbor Kart GP — race state machine: title, grid countdown, racing,
// pause, finish. Style chain: drift boosts, pads, slipstream bursts, item
// hits and overtakes inside a 6s window multiply your score.
import { TRACK, pointAtArc } from './track.js';
import { makeGrid, driveKart, aiInput, bumpKarts, rankKarts, updateSlipstream } from './karts.js';
import { updateItems, useItem } from './items.js';
import { bindInput, playerInput } from './input.js';
import { initAudio, engineSound, sfx } from './audio.js';
import { VIEW, drawWorld, drawHUD, drawTitle, drawCountdown, drawPause, drawFinish } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let rngState = Number(params.get('seed') || 7) >>> 0 || 7;
function rng() { rngState = (rngState * 1664525 + 1013904223) >>> 0; return rngState / 4294967296; }

export function newRace() {
  return {
    state: 'title', time: 0, countdown: 3.2, laps: 3,
    karts: makeGrid(), rockets: [], slicks: [], particles: [], events: [],
    finishOrder: [], banner: '', bannerUntil: 0, lapStart: 0, lastLap: 0, bestLap: 0,
    chain: 0, chainUntil: 0, score: 0, lastPos: 8, overtakes: 0,
    cam: { x: 1200, y: 750, zoom: 0.52 }, countBeep: 4,
  };
}
let race = newRace();

function banner(msg, secs = 2.2) { race.banner = msg; race.bannerUntil = race.time + secs; }

// One stylish move: grow the chain, bank points at the new multiplier.
function styleMove(label, basePoints) {
  race.chain = race.time < race.chainUntil ? race.chain + 1 : 1;
  race.chainUntil = race.time + 6;
  race.score += basePoints * race.chain;
  banner(race.chain > 1 ? `${label}  CHAIN x${race.chain}!` : label, 1.5);
  sfx(`chain${Math.min(8, race.chain)}`);
}

function spawnParticles(x, y, color, n, speed, size = 6, life = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = speed * (0.3 + rng());
    race.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, size: size * (0.6 + rng()), life, maxLife: life });
  }
}

function handleEvents() {
  for (const e of race.events) {
    const p = race.karts[0];
    if (e.type === 'lap' && e.kart.isPlayer) {
      race.lastLap = race.time - race.lapStart; race.lapStart = race.time;
      if (!race.bestLap || race.lastLap < race.bestLap) race.bestLap = race.lastLap;
      if (e.kart.lap === race.laps) banner('FINAL LAP!');
      else if (e.kart.lap <= race.laps) banner(`LAP ${e.kart.lap} / ${race.laps}`);
      sfx('lap');
    }
    if (e.kart && e.kart.isPlayer) {
      if (e.type === 'pickup') sfx('pickup');
      if (e.type === 'gotItem') { banner(`${e.kart.item.toUpperCase()} READY — press E`, 1.6); sfx('pickup'); }
      if (e.type === 'driftBoost') { styleMove(e.tier === 3 ? 'MAX DRIFT BOOST!' : 'DRIFT BOOST!', 40 * e.tier); sfx('driftBoost'); }
      if (e.type === 'pad') { styleMove('BOOST PAD!', 30); sfx('pad'); }
      if (e.type === 'slipstream') { styleMove('SLIPSTREAM BURST!', 90); sfx('slipstream'); }
      if (e.type === 'spin') { race.chain = 0; race.chainUntil = 0; banner(e.source === 'rocket' ? 'ROCKET HIT — SPIN OUT!' : 'OIL SLICK — SPIN OUT!'); sfx('spin'); }
      if (e.type === 'blocked') { styleMove('SHIELD BLOCK!', 60); sfx('blocked'); }
    }
    // Your rocket/oil connected: credit the hit to the chain.
    if (e.type === 'spin' && e.attackerId === 0 && !e.kart.isPlayer) {
      styleMove(e.source === 'rocket' ? 'ROCKET HIT!' : 'OIL TRAP!', 110);
      spawnParticles(e.kart.x, e.kart.y, '#ff4d6d', 22, 300, 8, 0.7);
    }
    if (e.type === 'rocket' && e.target && e.target.isPlayer) banner('⚠ ROCKET INCOMING!', 1.6);
    if (e.type === 'spin') spawnParticles(e.kart.x, e.kart.y, '#ffe66d', 16, 220, 7, 0.6);
    if (e.type === 'bump' && Math.hypot(e.kart.x - p.x, e.kart.y - p.y) < 300) sfx('bump');
  }
  race.events.length = 0;
}

export function stepRace(dt) {
  if (race.state === 'countdown') {
    race.countdown -= dt;
    const n = Math.ceil(race.countdown);
    if (n < race.countBeep && n >= 1) { race.countBeep = n; sfx('count'); }
    if (race.countdown <= 0) { race.state = 'racing'; race.time = 0; race.lapStart = 0; banner('GO!', 1.2); sfx('go'); }
    return;
  }
  if (race.state !== 'racing') return;
  race.time += dt;

  const p = race.karts[0];
  driveKart(p, playerInput(), dt, race);
  for (const k of race.karts.slice(1)) {
    const input = aiInput(k, race);
    if (input.useItem) useItem(k, race);
    driveKart(k, input, dt, race);
  }
  bumpKarts(race.karts, race);
  updateItems(race, dt, rng);
  updateSlipstream(race, dt);
  if (race.chain && race.time >= race.chainUntil) race.chain = 0;

  // Overtake callouts feed the chain too.
  const pos = rankKarts(race.karts).indexOf(p) + 1;
  if (pos < race.lastPos && race.time > 3 && !p.finished) {
    race.overtakes += 1;
    styleMove(`OVERTAKE — P${pos}!`, 70);
    sfx('overtake');
  }
  race.lastPos = pos;

  // Wind streaks while drafting in a rival's wake.
  if (p.draftTarget && p.draft > 0.08) {
    spawnParticles(p.x + Math.cos(p.angle) * 46, p.y + Math.sin(p.angle) * 46, '#caf0f8', 2, 60, 5, 0.32);
  }

  for (const k of race.karts) {
    if (k.drifting) spawnParticles(k.x - Math.cos(k.angle) * 30, k.y - Math.sin(k.angle) * 30,
      k.drift >= 0.92 ? '#e040fb' : k.drift >= 0.68 ? '#ff8500' : k.drift >= 0.45 ? '#ffb703' : '#4cc9f0', 2, 90, 6, 0.4);
    if (k.boost > 0) spawnParticles(k.x - Math.cos(k.angle) * 44, k.y - Math.sin(k.angle) * 44, '#ffd60a', 1, 60, 8, 0.3);
    if (k.offroad && k.speed > 120) spawnParticles(k.x, k.y + 16, '#7f5539', 1, 70, 7, 0.5);
  }
  for (const pt of race.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
  race.particles = race.particles.filter(pt => pt.life > 0);
  handleEvents();

  if (p.finished && race.state === 'racing') {
    race.state = 'finished'; sfx('finish');
    spawnParticles(p.x, p.y, '#ffd23f', 60, 380, 8, 1.1);
  }
  engineSound(Math.min(1, p.speed / 560), p.drifting, true);
}

function updateCamera(dt) {
  const p = race.karts[0];
  let tx, ty, tz;
  if (race.state === 'title') { tx = 1200; ty = 750; tz = 0.52; }
  else if (race.shotZoom) { tx = race.shotZoom.x; ty = race.shotZoom.y; tz = race.shotZoom.zoom; }
  else {
    tx = p.x + p.vx * 0.32; ty = p.y + p.vy * 0.32;
    tz = p.boost > 0 ? 0.92 : 1.02;
  }
  const k = Math.min(1, dt * 4.5);
  race.cam.x += (tx - race.cam.x) * k;
  race.cam.y += (ty - race.cam.y) * k;
  race.cam.zoom += (tz - race.cam.zoom) * k;
}

function draw() {
  ctx.fillStyle = '#0b5e7a'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  if (race.state === 'title') { drawTitle(ctx, race); return; }
  drawWorld(ctx, race, race.cam);
  if (race.state !== 'finished') drawHUD(ctx, race);
  if (race.state === 'countdown') drawCountdown(ctx, race);
  if (race.state === 'paused') drawPause(ctx);
  if (race.state === 'finished') drawFinish(ctx, race);
}

function startRace() {
  const keepShot = race.shotZoom;
  race = newRace();
  race.shotZoom = keepShot;
  race.state = 'countdown';
  initAudio();
}

function resetToTrack() {
  const p = race.karts[0];
  const spot = pointAtArc(p.arc, 0);
  p.x = spot.x; p.y = spot.y; p.angle = spot.angle; p.vx = 0; p.vy = 0; p.spin = 0;
  banner('BACK ON TRACK', 1.2);
}

bindInput(code => {
  initAudio();
  if ((code === 'Enter' || code === 'Space') && (race.state === 'title' || race.state === 'finished')) startRace();
  else if (code === 'KeyP' || code === 'Escape') {
    if (race.state === 'racing') race.state = 'paused';
    else if (race.state === 'paused') race.state = 'racing';
  }
  else if (code === 'KeyR' && race.state !== 'title') startRace();
  else if (code === 'Backspace' && race.state === 'racing') resetToTrack();
  else if ((code === 'KeyE' || code === 'Enter') && race.state === 'racing') useItem(race.karts[0], race);
});
canvas.addEventListener('pointerdown', () => {
  initAudio();
  if (race.state === 'title' || race.state === 'finished') startRace();
});

// Deterministic screenshot staging: real game state, posed mid-action.
function stageShot(name) {
  race = newRace();
  race.state = 'racing'; race.time = 28.6; race.lapStart = 16.2; race.lastLap = 12.4;
  const place = (k, frac, lat, speed, lap) => {
    const spot = pointAtArc(TRACK.length * frac, lat);
    k.x = spot.x; k.y = spot.y; k.angle = spot.angle; k.hint = spot.index;
    k.arc = TRACK.length * frac; k.lap = lap; k.checkpoint = Math.floor(frac * 8);
    k.vx = Math.cos(spot.angle) * speed; k.vy = Math.sin(spot.angle) * speed; k.speed = speed;
    k.progress = (lap - 1) * TRACK.length + k.arc;
  };
  if (name === 'cover') {
    // Whole harbor loop, pack mid-race on lap 2: player slipstreaming in 3rd,
    // rocket already flying at the leader, chain x4 on the HUD.
    const fracs = [0.585, 0.604, 0.595, 0.566, 0.548, 0.53, 0.512, 0.494];
    race.karts.forEach((k, i) => place(k, fracs[i], (i % 3 - 1) * 48, 430, 2));
    const p = race.karts[0];
    p.boost = 1.2; p.item = 'rocket'; p.drift = 0.7; p.draft = 0.78; p.draftTarget = race.karts[2];
    race.karts[3].shield = 5; race.karts[1].item = 'oil'; race.karts[2].item = 'turbo';
    race.chain = 4; race.chainUntil = 99; race.score = 2850; race.overtakes = 5;
    race.rockets.push({ x: p.x + 150, y: p.y - 130, angle: p.angle - 0.5, target: race.karts[1], owner: 0, age: 0 });
    spawnParticles(p.x - 30, p.y + 30, '#ff8500', 22, 140, 7, 0.9);
    spawnParticles(p.x + 40, p.y - 20, '#caf0f8', 16, 90, 6, 0.9);
    banner('SLIPSTREAM CHARGING…', 99);
    race.shotZoom = { x: 1200, y: 750, zoom: 0.52 };
  } else if (name === 'grid') {
    race.state = 'countdown'; race.countdown = 2.4; race.time = 0; race.lastLap = 0;
    race.shotZoom = { x: race.karts[0].x + 60, y: race.karts[0].y - 40, zoom: 1.0 };
  } else if (name === 'drift') {
    const fracs = [0.545, 0.565, 0.528, 0.51, 0.492, 0.474, 0.456, 0.438];
    race.karts.forEach((k, i) => place(k, fracs[i], (i % 3 - 1) * 52, 440, 2));
    const p = race.karts[0];
    p.drifting = true; p.drift = 0.96; p.item = 'turbo'; p.angle += 0.42;
    p.draft = 0.9; p.draftTarget = race.karts[1];
    race.chain = 5; race.chainUntil = 99; race.score = 4120; race.overtakes = 6;
    race.karts[2].shield = 5;
    spawnParticles(p.x - 30, p.y + 24, '#e040fb', 30, 160, 9, 0.9);
    spawnParticles(p.x - 58, p.y + 52, '#ff8500', 18, 120, 8, 0.9);
    spawnParticles(p.x + 46, p.y - 10, '#caf0f8', 18, 90, 6, 0.9);
    race.rockets.push({ x: p.x + 190, y: p.y - 60, angle: p.angle, target: race.karts[1], owner: 0, age: 0 });
    race.slicks.push({ x: p.x - 170, y: p.y + 90, owner: 3, age: 3 });
    race.shotZoom = { x: p.x + 40, y: p.y, zoom: 1.05 };
    banner('MAX DRIFT — RELEASE!', 99);
  } else if (name === 'finish') {
    const fracs = [0.995, 0.97, 0.945, 0.92, 0.895, 0.87, 0.845, 0.82];
    race.karts.forEach((k, i) => place(k, fracs[i], (i % 3 - 1) * 44, 400, 3));
    race.state = 'finished';
    race.chain = 6; race.score = 5340; race.overtakes = 7; race.bestLap = 11.8;
    race.karts.forEach((k, i) => { if (i < 5) { k.finished = i + 1; k.finishTime = 38.4 + i * 1.3; } });
    for (const c of ['#ffd23f', '#ff4d6d', '#4cc9f0', '#80ed99']) spawnParticles(640, 300, c, 26, 360, 8, 1.4);
    race.finishOrder = race.karts.slice(0, 5);
    race.shotZoom = { x: 1200, y: 750, zoom: 0.52 };
  }
  race.cam = race.shotZoom ? { ...race.shotZoom } : race.cam;
  for (let i = 0; i < 3; i++) draw();
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else if (params.get('autotest')) {
  // Headless full-race check: AI drives the player kart too.
  startRace(); race.state = 'racing';
  window.__autotest = () => {
    const p = race.karts[0];
    for (let t = 0; t < 60 * 240 && !p.finished; t++) {
      const input = aiInput(p, race);
      if (input.useItem) useItem(p, race);
      driveKart(p, input, 1 / 60, race);
      race.time += 1 / 60;
      for (const k of race.karts.slice(1)) {
        const ai = aiInput(k, race);
        if (ai.useItem) useItem(k, race);
        driveKart(k, ai, 1 / 60, race);
      }
      bumpKarts(race.karts, race);
      updateItems(race, 1 / 60, rng);
      race.events.length = 0;
    }
    const ranked = rankKarts(race.karts);
    return { finished: !!p.finished, place: ranked.indexOf(p) + 1, time: race.time, lap: p.lap,
             score: race.score, overtakes: race.overtakes };
  };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) { stepRace(dt); updateCamera(dt); }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__race = () => race;
