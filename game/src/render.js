// Canvas rendering: harbor track, karts with drift sparks, HUD, minimap, screens.
import { TRACK, ROAD_HALF, BOOST_PADS, ITEM_ROWS, SHORTCUT, pointAtArc } from './track.js';
import { ITEM_DEFS } from './items.js';
import { rankKarts } from './karts.js';

export const VIEW = { w: 1280, h: 800 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, color = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(s, x + 2, y + 3);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}

function tracePath(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath();
}

export function drawWorld(ctx, race, cam) {
  ctx.save();
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // Harbor water + island grass.
  ctx.fillStyle = '#0b5e7a'; ctx.fillRect(cam.x - 1400, cam.y - 1000, 2800, 2000);
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 4;
  for (let i = 0; i < 26; i++) {
    const x = (i * 373) % 2400, y = (i * 521) % 1500;
    ctx.beginPath(); ctx.arc(x, y, 34 + (i % 4) * 16, 0.2, 2.4); ctx.stroke();
  }
  ctx.fillStyle = '#2e9e5b';
  rr(ctx, 90, 70, 2220, 1360, 190); ctx.fill();
  ctx.fillStyle = '#35b267';
  for (let i = 0; i < 90; i++) {
    const x = 140 + (i * 613) % 2120, y = 120 + (i * 389) % 1260;
    ctx.beginPath(); ctx.arc(x, y, 26 + (i % 5) * 9, 0, 7); ctx.fill();
  }
  // Trees + harbor crates as landmarks.
  for (let i = 0; i < 46; i++) {
    const x = 170 + (i * 719) % 2060, y = 150 + (i * 449) % 1200;
    ctx.fillStyle = '#1d6b3c'; ctx.beginPath(); ctx.arc(x, y, 21, 0, 7); ctx.fill();
    ctx.fillStyle = '#27a35c'; ctx.beginPath(); ctx.arc(x - 6, y - 7, 14, 0, 7); ctx.fill();
  }
  const crates = [[1010, 760, '#e76f51'], [1090, 800, '#2a9d8f'], [1050, 690, '#e9c46a'], [620, 980, '#4361ee'], [1740, 560, '#f72585']];
  for (const [x, y, c] of crates) { ctx.fillStyle = c; rr(ctx, x, y, 92, 52, 6); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 4; ctx.stroke(); }

  // Shortcut chord (paved, signed) under the main road.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#8d99ae'; ctx.lineWidth = 156;
  ctx.beginPath(); ctx.moveTo(SHORTCUT.a.x, SHORTCUT.a.y); ctx.lineTo(SHORTCUT.b.x, SHORTCUT.b.y); ctx.stroke();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 7; ctx.setLineDash([26, 22]);
  ctx.beginPath(); ctx.moveTo(SHORTCUT.a.x, SHORTCUT.a.y); ctx.lineTo(SHORTCUT.b.x, SHORTCUT.b.y); ctx.stroke();
  ctx.setLineDash([]);
  const mid = { x: (SHORTCUT.a.x + SHORTCUT.b.x) / 2, y: (SHORTCUT.a.y + SHORTCUT.b.y) / 2 };

  // Road: red/white edge, asphalt, center dashes.
  tracePath(ctx, TRACK.pts);
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = ROAD_HALF * 2 + 34; ctx.stroke();
  ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = ROAD_HALF * 2 + 18; ctx.setLineDash([54, 54]); ctx.stroke();
  ctx.setLineDash([]);
  tracePath(ctx, TRACK.pts);
  ctx.strokeStyle = '#3a4152'; ctx.lineWidth = ROAD_HALF * 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = ROAD_HALF * 2 - 60; ctx.stroke();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 7; ctx.setLineDash([34, 40]); ctx.stroke();
  ctx.setLineDash([]);
  // Shortcut sign sits on the grass inside the chord so the road never hides it.
  ctx.fillStyle = '#14213d'; rr(ctx, mid.x - 132, mid.y - 128, 264, 62, 14); ctx.fill();
  text(ctx, 'SHORTCUT ↓', mid.x, mid.y - 96, 36, '#ffd23f', 'center', 900);

  // Start/finish checker band.
  const s0 = pointAtArc(0);
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(s0.angle);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff';
    ctx.fillRect(-24 + r * 16, -ROAD_HALF + c * (ROAD_HALF * 2 / 8), 16, ROAD_HALF * 2 / 8);
  }
  ctx.restore();
  const gantry = pointAtArc(30);
  ctx.fillStyle = '#14213d'; rr(ctx, gantry.x - 170, gantry.y - ROAD_HALF - 74, 340, 52, 14); ctx.fill();
  text(ctx, '★ FINISH ★', gantry.x, gantry.y - ROAD_HALF - 48, 36, '#ffd23f', 'center');

  // Boost pads: glowing chevrons.
  for (const pad of BOOST_PADS) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    ctx.fillStyle = '#ff9e00'; rr(ctx, -44, -52, 88, 104, 16); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    for (const off of [-24, 4, 32]) {
      ctx.beginPath(); ctx.moveTo(off - 14, -34); ctx.lineTo(off + 16, 0); ctx.lineTo(off - 14, 34);
      ctx.lineTo(off - 2, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // Item boxes: spinning gold cubes with ?.
  for (const row of ITEM_ROWS) for (const box of row) {
    if (box.taken > 0) continue;
    const bob = Math.sin(race.time * 4 + box.x) * 5;
    ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(Math.sin(race.time * 2.4 + box.y) * 0.25);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 30, 30, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd23f'; rr(ctx, -30, -30, 60, 60, 12); ctx.fill();
    ctx.strokeStyle = '#ff8500'; ctx.lineWidth = 6; ctx.stroke();
    text(ctx, '?', 0, 2, 44, '#9a3412', 'center', 900);
    ctx.restore();
  }

  // Oil slicks + rockets.
  for (const s of race.slicks) {
    ctx.fillStyle = 'rgba(20,16,40,.88)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 40, 27, s.x, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(160,120,255,.5)';
    ctx.beginPath(); ctx.ellipse(s.x - 10, s.y - 7, 15, 8, 0, 0, 7); ctx.fill();
  }
  for (const r of race.rockets) {
    ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.angle);
    ctx.fillStyle = '#ff8500'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-14, -11); ctx.lineTo(-14, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e63946'; rr(ctx, -16, -12, 44, 24, 11); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(16, 0, 7, 0, 7); ctx.fill();
    ctx.restore();
  }

  // Particles (drift sparks, boost flames, splashes).
  for (const p of race.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const kart of race.karts) drawKart(ctx, kart, race);
  ctx.restore();
}

export function drawKart(ctx, k, race) {
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(4, 10, 40, 24, 0, 0, 7); ctx.fill();
  if (k.isPlayer) {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(0, 4, 52, 38, 0, 0, 7); ctx.stroke();
    const bounce = Math.sin(race.time * 6) * 5;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.moveTo(0, -66 + bounce); ctx.lineTo(-15, -92 + bounce); ctx.lineTo(15, -92 + bounce); ctx.closePath(); ctx.fill();
  }
  ctx.rotate(k.angle);
  if (k.boost > 0) {
    const flick = 26 + Math.sin(race.time * 40 + k.id) * 12;
    ctx.fillStyle = '#ff8500';
    ctx.beginPath(); ctx.moveTo(-34, -13); ctx.lineTo(-34 - flick, 0); ctx.lineTo(-34, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath(); ctx.moveTo(-34, -7); ctx.lineTo(-34 - flick * 0.6, 0); ctx.lineTo(-34, 7); ctx.closePath(); ctx.fill();
  }
  // Wheels.
  ctx.fillStyle = '#14161c';
  for (const [wx, wy] of [[24, -27], [24, 27], [-24, -28], [-24, 28]]) { rr(ctx, wx - 13, wy - 9, 26, 18, 6); ctx.fill(); }
  // Body + nose + seat + driver helmet.
  ctx.fillStyle = k.color; rr(ctx, -38, -26, 78, 52, 18); ctx.fill();
  ctx.strokeStyle = k.dark; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = k.dark;
  ctx.beginPath(); ctx.moveTo(40, -16); ctx.lineTo(58, 0); ctx.lineTo(40, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f8f9fa'; rr(ctx, -30, -17, 34, 34, 10); ctx.fill();
  ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(-8, 0, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#14213d'; rr(ctx, 0, -12, 13, 24, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(-38, -5, 76, 10);
  ctx.restore();
  if (k.shield > 0) {
    ctx.strokeStyle = 'rgba(76,201,240,.9)'; ctx.lineWidth = 6;
    ctx.fillStyle = 'rgba(76,201,240,.18)';
    ctx.beginPath(); ctx.arc(k.x, k.y, 58, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (k.spin > 0) text(ctx, '✦ ✦', k.x, k.y - 62, 34, '#ffe66d', 'center', 900);
  text(ctx, k.name, k.x, k.y + 56, k.isPlayer ? 27 : 23, k.isPlayer ? '#ffd23f' : '#ffffff', 'center', 900);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,18,38,.82)'; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.stroke();
}

export function drawMinimap(ctx, race) {
  const x = VIEW.w - 356, y = 18, w = 338, h = 226;
  panel(ctx, x, y, w, h);
  const sx = v => x + 16 + v / 2400 * (w - 32), sy = v => y + 14 + v / 1500 * (h - 28);
  ctx.strokeStyle = '#e8eef7'; ctx.lineWidth = 13; ctx.lineJoin = 'round';
  ctx.beginPath();
  TRACK.pts.forEach((p, i) => i % 4 === 0 && (i ? ctx.lineTo(sx(p.x), sy(p.y)) : ctx.moveTo(sx(p.x), sy(p.y))));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(sx(SHORTCUT.a.x), sy(SHORTCUT.a.y)); ctx.lineTo(sx(SHORTCUT.b.x), sy(SHORTCUT.b.y)); ctx.stroke();
  ctx.setLineDash([]);
  for (const k of race.karts) {
    ctx.fillStyle = k.color; ctx.strokeStyle = k.isPlayer ? '#fff' : '#14213d'; ctx.lineWidth = k.isPlayer ? 4 : 2;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.isPlayer ? 11 : 8, 0, 7); ctx.fill(); ctx.stroke();
  }
  text(ctx, 'HARBOR MAP', x + w / 2, y + h - 4, 1, 'rgba(0,0,0,0)', 'center');
}

export function fmtTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function drawHUD(ctx, race) {
  const player = race.karts[0];
  const ranked = rankKarts(race.karts);
  const pos = ranked.indexOf(player) + 1;
  const ord = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][pos - 1];

  panel(ctx, 18, 18, 300, 132);
  text(ctx, `POS ${ord}/8`, 38, 58, 54, pos <= 3 ? '#ffd23f' : '#fff');
  text(ctx, `LAP ${Math.min(player.lap, race.laps)}/${race.laps}`, 38, 116, 40, '#7bf1a8');

  panel(ctx, 18, 162, 300, 92);
  text(ctx, 'TIME', 38, 188, 25, '#bcd3f5');
  if (race.lastLap) text(ctx, `LAST ${fmtTime(race.lastLap)}`, 300, 188, 25, '#ffd23f', 'right');
  text(ctx, fmtTime(race.time), 38, 230, 42, '#fff');

  // Speed + drift charge.
  panel(ctx, VIEW.w - 330, VIEW.h - 150, 312, 132);
  const kmh = Math.round(player.speed * 0.36);
  text(ctx, `${kmh}`, VIEW.w - 196, VIEW.h - 102, 66, player.boost > 0 ? '#ff9e00' : '#fff', 'right');
  text(ctx, 'km/h', VIEW.w - 178, VIEW.h - 88, 30, '#bcd3f5');
  text(ctx, player.boost > 0 ? 'BOOST!' : player.drifting ? 'DRIFTING…' : 'DRIFT = BOOST', VIEW.w - 306, VIEW.h - 48, 27, player.drifting || player.boost > 0 ? '#ffd23f' : '#8fa8c8');
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, VIEW.w - 306, VIEW.h - 34, 264, 14, 7); ctx.fill();
  ctx.fillStyle = player.drift >= 0.45 ? '#ff8500' : '#4cc9f0';
  if (player.drift > 0) { rr(ctx, VIEW.w - 306, VIEW.h - 34, 264 * player.drift, 14, 7); ctx.fill(); }

  // Item slot.
  panel(ctx, 18, VIEW.h - 150, 250, 132);
  text(ctx, 'ITEM  [E]', 38, VIEW.h - 122, 27, '#bcd3f5');
  if (player.itemRoll > 0) {
    const names = Object.values(ITEM_DEFS);
    const d = names[Math.floor(race.time * 14) % names.length];
    text(ctx, `${d.icon} ${d.label}`, 38, VIEW.h - 66, 40, d.color);
  } else if (player.item) {
    const d = ITEM_DEFS[player.item];
    text(ctx, `${d.icon} ${d.label}`, 38, VIEW.h - 66, 40, d.color);
  } else text(ctx, '— empty —', 38, VIEW.h - 66, 34, '#8fa8c8');

  // Live standings strip (top centre, big readable rows).
  panel(ctx, 352, 18, 250, 8 * 31 + 16);
  ranked.forEach((k, i) => {
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(378, 42 + i * 31, 10, 0, 7); ctx.fill();
    text(ctx, `${i + 1} ${k.name}`, 398, 42 + i * 31, 26, k.isPlayer ? '#ffd23f' : '#e8eef7');
    if (k.finished) text(ctx, '🏁', 572, 42 + i * 31, 24, '#fff', 'center');
  });

  drawMinimap(ctx, race);
  if (race.banner && race.time < race.bannerUntil) {
    ctx.fillStyle = 'rgba(10,18,38,.82)'; rr(ctx, VIEW.w / 2 - 360, VIEW.h - 118, 720, 84, 22); ctx.fill();
    text(ctx, race.banner, VIEW.w / 2, VIEW.h - 76, 44, '#ffd23f', 'center', 900);
  }
  if (player.offroad && race.state === 'racing') text(ctx, 'OFF-ROAD — SLOW!', VIEW.w / 2, VIEW.h - 44, 38, '#ff8fa3', 'center', 900);
}

export function drawTitle(ctx, race) {
  drawWorld(ctx, race, { x: 1200, y: 750, zoom: 0.52 });
  ctx.fillStyle = 'rgba(6,12,28,.42)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 190, 120, 900, 520);
  text(ctx, 'NEON HARBOR', VIEW.w / 2, 216, 92, '#ffd23f', 'center', 900);
  text(ctx, 'KART GP', VIEW.w / 2, 306, 92, '#4cc9f0', 'center', 900);
  text(ctx, '8 karts · 3 laps · items · drift boost · harbor shortcut', VIEW.w / 2, 378, 34, '#e8eef7', 'center');
  text(ctx, 'WASD / Arrows — drive      SHIFT — drift      E — use item', VIEW.w / 2, 438, 33, '#7bf1a8', 'center');
  text(ctx, 'Grab ? boxes: ROCKET · TURBO · SHIELD · OIL — last place gets rockets!', VIEW.w / 2, 492, 30, '#ffb3c1', 'center');
  ctx.fillStyle = '#e63946'; rr(ctx, VIEW.w / 2 - 240, 528, 480, 82, 20); ctx.fill();
  text(ctx, '▶  PRESS ENTER TO RACE', VIEW.w / 2, 570, 40, '#fff', 'center', 900);
}

export function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  text(ctx, race.countdown > 0.15 ? String(Math.min(3, n)) : 'GO!', 1010, 470, 190, race.countdown > 0.15 ? '#ffd23f' : '#7bf1a8', 'center', 900);
  ctx.fillStyle = 'rgba(10,18,38,.82)'; rr(ctx, VIEW.w / 2 - 300, 282, 600, 76, 20); ctx.fill();
  text(ctx, 'ON THE GRID — 8 KARTS', VIEW.w / 2, 320, 44, '#fff', 'center', 900);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6,12,28,.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 390, 250, 500, 300);
  text(ctx, 'PAUSED', VIEW.w / 2, 330, 76, '#ffd23f', 'center', 900);
  text(ctx, 'P / Esc — resume', VIEW.w / 2, 420, 36, '#e8eef7', 'center');
  text(ctx, 'R — restart race', VIEW.w / 2, 472, 36, '#e8eef7', 'center');
}

export function drawFinish(ctx, race) {
  ctx.fillStyle = 'rgba(6,12,28,.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const ranked = rankKarts(race.karts);
  const pos = ranked.indexOf(race.karts[0]) + 1;
  panel(ctx, 300, 84, 680, 640);
  text(ctx, pos === 1 ? '🏆 YOU WIN!' : `FINISHED ${['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][pos - 1]}`, VIEW.w / 2, 152, 72, pos <= 3 ? '#ffd23f' : '#fff', 'center', 900);
  ranked.forEach((k, i) => {
    const y = 228 + i * 52;
    if (k.isPlayer) { ctx.fillStyle = 'rgba(255,210,63,.22)'; rr(ctx, 340, y - 24, 600, 48, 12); ctx.fill(); }
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(392, y, 15, 0, 7); ctx.fill();
    text(ctx, `${i + 1}.  ${k.name}`, 428, y, 38, k.isPlayer ? '#ffd23f' : '#e8eef7');
    text(ctx, k.finishTime ? fmtTime(k.finishTime) : 'racing…', 940, y, 34, '#bcd3f5', 'right');
  });
  text(ctx, 'ENTER — race again', VIEW.w / 2, 676, 38, '#7bf1a8', 'center', 900);
}
