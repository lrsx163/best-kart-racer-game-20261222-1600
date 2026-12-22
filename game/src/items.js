// Items that create comebacks: turbo, homing rocket, shield bubble, oil slick.
// Roll weights favour the tail; hits credit the attacker for style-chain scoring.
import { BOOST_PADS, ITEM_ROWS } from './track.js';
import { rankKarts } from './karts.js';

export const ITEM_DEFS = {
  turbo: { label: 'TURBO', icon: '»', color: '#ff9e00' },
  rocket: { label: 'ROCKET', icon: '▲', color: '#ff4d6d' },
  shield: { label: 'SHIELD', icon: '◎', color: '#4cc9f0' },
  oil: { label: 'OIL SLICK', icon: '●', color: '#c77dff' },
};

export function rollItem(kart, race, rng) {
  const pos = rankKarts(race.karts).indexOf(kart) + 1;
  const r = rng();
  // Comeback weighting: leaders mostly get defense, tail-enders get rockets.
  if (pos <= 2) return r < 0.45 ? 'shield' : r < 0.8 ? 'oil' : 'turbo';
  if (pos >= 6) return r < 0.5 ? 'rocket' : r < 0.85 ? 'turbo' : 'shield';
  return r < 0.3 ? 'turbo' : r < 0.58 ? 'rocket' : r < 0.82 ? 'shield' : 'oil';
}

export function useItem(kart, race) {
  if (!kart.item || kart.spin > 0) return;
  const item = kart.item; kart.item = null;
  if (item === 'turbo') { kart.boost = Math.max(kart.boost, 1.7); race.events.push({ type: 'turbo', kart }); }
  if (item === 'shield') { kart.shield = 7; race.events.push({ type: 'shield', kart }); }
  if (item === 'oil') {
    race.slicks.push({ x: kart.x - Math.cos(kart.angle) * 46, y: kart.y - Math.sin(kart.angle) * 46, owner: kart.id, age: 0 });
    race.events.push({ type: 'oil', kart });
  }
  if (item === 'rocket') {
    const ranked = rankKarts(race.karts);
    const idx = ranked.indexOf(kart);
    const target = idx > 0 ? ranked[idx - 1] : ranked[1];
    race.rockets.push({ x: kart.x + Math.cos(kart.angle) * 40, y: kart.y + Math.sin(kart.angle) * 40, angle: kart.angle, target, owner: kart.id, age: 0 });
    race.events.push({ type: 'rocket', kart, target });
  }
}

export function hitKart(kart, race, source, attackerId = -1) {
  if (kart.shield > 0) { kart.shield = 0; race.events.push({ type: 'blocked', kart, attackerId }); return false; }
  if (kart.spin > 0) return false;
  kart.spin = 1.15; kart.boost = 0; kart.drift = 0; kart.draft = 0;
  race.events.push({ type: 'spin', kart, source, attackerId });
  return true;
}

export function updateItems(race, dt, rng) {
  for (const row of ITEM_ROWS) for (const box of row) {
    if (box.taken > 0) box.taken -= dt;
  }
  for (const kart of race.karts) {
    if (kart.itemRoll > 0) {
      kart.itemRoll -= dt;
      if (kart.itemRoll <= 0) { kart.item = rollItem(kart, race, rng); kart.itemAt = race.time; race.events.push({ type: 'gotItem', kart }); }
    }
    for (const pad of BOOST_PADS) {
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 58 && kart.boost < 0.9) {
        kart.boost = 1.05; race.events.push({ type: 'pad', kart });
      }
    }
    if (!kart.item && kart.itemRoll <= 0) {
      for (const row of ITEM_ROWS) for (const box of row) {
        if (box.taken <= 0 && Math.hypot(kart.x - box.x, kart.y - box.y) < 46) {
          box.taken = 6; kart.itemRoll = 0.8; race.events.push({ type: 'pickup', kart });
        }
      }
    }
    for (const slick of race.slicks) {
      if (slick.owner !== kart.id && slick.age > 0.6 && Math.hypot(kart.x - slick.x, kart.y - slick.y) < 40) {
        if (hitKart(kart, race, 'oil', slick.owner)) slick.age = 999;
      }
    }
  }
  race.slicks = race.slicks.filter(s => (s.age += dt) < 24);
  for (const rocket of race.rockets) {
    rocket.age += dt;
    const t = rocket.target;
    const want = Math.atan2(t.y - rocket.y, t.x - rocket.x);
    let diff = want - rocket.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    rocket.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
    rocket.x += Math.cos(rocket.angle) * 640 * dt;
    rocket.y += Math.sin(rocket.angle) * 640 * dt;
    if (Math.hypot(rocket.x - t.x, rocket.y - t.y) < 44) { hitKart(t, race, 'rocket', rocket.owner); rocket.age = 99; }
  }
  race.rockets = race.rockets.filter(r => r.age < 6);
}
