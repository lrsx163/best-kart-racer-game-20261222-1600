// Kart physics: throttle, steering, 3-tier drift charge, slipstream draft,
// boost, spin-out, rival AI racing lines with personalities.
import { TRACK, pointAtArc, surfaceAt } from './track.js';

export const RACERS = [
  { name: 'YOU', color: '#ffd23f', dark: '#b8860b', skill: 1 },
  { name: 'MIRA', color: '#ff4d6d', dark: '#a4133c', skill: 0.985 },
  { name: 'JUNO', color: '#4cc9f0', dark: '#4361ee', skill: 0.975 },
  { name: 'PICO', color: '#80ed99', dark: '#2b9348', skill: 0.965 },
  { name: 'VESK', color: '#c77dff', dark: '#7b2cbf', skill: 0.955 },
  { name: 'ORLA', color: '#ff9e00', dark: '#dc2f02', skill: 0.945 },
  { name: 'TAM', color: '#f1fa8c', dark: '#9a8c00', skill: 0.935 },
  { name: 'NIX', color: '#e0e1dd', dark: '#5a6c7d', skill: 0.925 },
];

export function makeGrid() {
  return RACERS.map((r, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const arc = TRACK.length - 60 - row * 86;
    const p = pointAtArc(arc, col === 0 ? -52 : 52);
    return {
      ...r, id: i, isPlayer: i === 0,
      x: p.x, y: p.y, angle: p.angle, vx: 0, vy: 0, speed: 0,
      hint: p.index, arc, lap: 1, checkpoint: 7, progress: arc - TRACK.length,
      drift: 0, drifting: false, boost: 0, spin: 0, shield: 0, draft: 0,
      item: null, itemRoll: 0, finished: 0, finishTime: 0,
      aiLane: (i % 3 - 1) * 46, aiPhase: i * 1.7, offroad: false,
    };
  });
}

export function kartProgress(k) { return (k.lap - 1) * TRACK.length + k.arc; }

function wrapAngle(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

export function driveKart(k, input, dt, race) {
  const surf = surfaceAt(k.x, k.y, k.hint);
  k.hint = surf.near.index; k.arc = surf.near.arc; k.offroad = surf.kind === 'offroad';
  const fwdX = Math.cos(k.angle), fwdY = Math.sin(k.angle);
  let fSpeed = k.vx * fwdX + k.vy * fwdY;
  let latSpeed = -k.vx * Math.sin(k.angle) + k.vy * Math.cos(k.angle);

  if (k.spin > 0) {
    k.spin -= dt; k.angle += dt * 11;
    k.vx *= Math.pow(0.12, dt); k.vy *= Math.pow(0.12, dt);
  } else {
    const maxSpeed = (k.boost > 0 ? 640 : 452) * (k.offroad ? 0.42 : surf.kind === 'rumble' ? 0.8 : 1);
    if (input.throttle) fSpeed += (k.boost > 0 ? 520 : 330) * dt;
    if (input.brake) fSpeed -= (fSpeed > 30 ? 520 : 190) * dt;
    fSpeed -= fSpeed * (input.throttle ? 0.16 : 0.55) * dt;
    fSpeed = Math.max(-150, Math.min(maxSpeed, fSpeed));

    k.drifting = !!input.drift && Math.abs(input.steer) > 0.1 && fSpeed > 210;
    if (k.drifting) {
      k.drift = Math.min(1, k.drift + dt / 1.15);
      k.angle += input.steer * 2.55 * dt * Math.min(1, fSpeed / 300);
    } else {
      if (k.drift >= 0.45) {
        // Tier 1 blue / tier 2 orange / tier 3 purple MAX: longer, stronger boost.
        const tier = k.drift >= 0.92 ? 3 : k.drift >= 0.68 ? 2 : 1;
        k.boost = Math.max(k.boost, 0.55 + k.drift * 0.9 + (tier === 3 ? 0.55 : 0));
        race.events.push({ type: 'driftBoost', kart: k, tier });
      }
      k.drift = 0;
      k.angle += input.steer * 1.72 * dt * Math.min(1, Math.abs(fSpeed) / 260) * Math.sign(fSpeed || 1);
    }
    const grip = k.drifting ? 2.1 : 7.5;
    latSpeed *= Math.exp(-grip * dt);
  }
  if (k.boost > 0) k.boost -= dt;
  if (k.shield > 0) k.shield -= dt;

  const nfX = Math.cos(k.angle), nfY = Math.sin(k.angle);
  k.vx = nfX * fSpeed - nfY * latSpeed;
  k.vy = nfY * fSpeed + nfX * latSpeed;
  k.x += k.vx * dt; k.y += k.vy * dt;
  k.speed = Math.hypot(k.vx, k.vy);

  // Harbor wall: soft bounce back inside the world.
  k.x = Math.max(46, Math.min(2354, k.x)); k.y = Math.max(46, Math.min(1454, k.y));

  // Lap + checkpoint bookkeeping (checkpoints stop shortcut lap-skipping).
  const cp = Math.floor(k.arc / TRACK.length * 8);
  if (cp !== k.checkpoint) {
    if (k.checkpoint === 7 && cp === 0 && k.arc < TRACK.length * 0.2) {
      k.lap += 1;
      race.events.push({ type: 'lap', kart: k });
      if (k.lap > race.laps && !k.finished) { k.finished = race.finishOrder.length + 1; k.finishTime = race.time; race.finishOrder.push(k); }
    }
    k.checkpoint = cp;
  }
  k.progress = kartProgress(k);
}

// AI: chase a point on the racing line, ease off for corners, mild rubber-banding.
export function aiInput(k, race) {
  const player = race.karts[0];
  const gap = k.progress - player.progress;
  const rubber = Math.max(0.93, Math.min(1.06, 1 - gap / 9000));
  const look = 190 + k.speed * 0.55;
  const lane = k.aiLane + Math.sin(race.time * 0.35 + k.aiPhase) * 26;
  const target = pointAtArc(k.arc + look, lane);
  const want = Math.atan2(target.y - k.y, target.x - k.x);
  const diff = wrapAngle(want - k.angle);
  const corner = Math.abs(wrapAngle(pointAtArc(k.arc + 420).angle - pointAtArc(k.arc + 60).angle));
  const targetSpeed = 452 * k.skill * rubber * (corner > 0.85 ? 0.66 : corner > 0.5 ? 0.8 : 1);
  return {
    throttle: k.speed < targetSpeed, brake: k.speed > targetSpeed + 70,
    steer: Math.max(-1, Math.min(1, diff * 2.4)),
    drift: Math.abs(diff) > 0.62 && k.speed > 300,
    useItem: !!k.item && race.time > k.itemAt + 1.2 && (k.item !== 'rocket' || gap < 500),
  };
}

export function bumpKarts(karts, race) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 52) {
      const push = (52 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) { a.vx += nx * rel * 0.6; a.vy += ny * rel * 0.6; b.vx -= nx * rel * 0.6; b.vy -= ny * rel * 0.6; race.events.push({ type: 'bump', kart: a }); }
    }
  }
}

// Slipstream: sit in a rival's wake (ahead, close, aligned) to charge a burst.
export function updateSlipstream(race, dt) {
  const p = race.karts[0];
  let best = null;
  if (p.speed > 240 && p.spin <= 0) {
    for (const rival of race.karts.slice(1)) {
      const dx = rival.x - p.x, dy = rival.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 95 || dist > 275) continue;
      const align = Math.abs(wrapAngle(Math.atan2(dy, dx) - p.angle));
      if (align < 0.34 && (!best || dist < best.dist)) best = { rival, dist };
    }
  }
  p.draftTarget = best ? best.rival : null;
  if (best) {
    p.draft = Math.min(1, p.draft + dt / 1.5);
    if (p.draft >= 1) {
      p.draft = 0;
      p.boost = Math.max(p.boost, 1.45);
      race.events.push({ type: 'slipstream', kart: p, target: best.rival });
    }
  } else {
    p.draft = Math.max(0, p.draft - dt / 2.2);
  }
}

export function rankKarts(karts) {
  return [...karts].sort((a, b) =>
    (a.finished && b.finished ? a.finished - b.finished : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress));
}
