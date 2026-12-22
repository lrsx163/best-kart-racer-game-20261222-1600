// Canvas rendering: sunset harbor track (lighthouse, sailboats, grandstand,
// tire walls), karts with tiered drift sparks, chain/slipstream HUD, minimap.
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

// Infield harbor town: lighthouse with rotating beam, houses, grandstand
// crowd by the finish, sailboats on the water, drifting cloud shadows.
export function drawHarborScenery(ctx, race) {
  // Sailboats top + bottom water.
  for (const [x, y, c] of [[330, 42, '#ff4d6d'], [1250, 36, '#ffd23f'], [2080, 46, '#4cc9f0'], [760, 1458, '#80ed99'], [1780, 1464, '#ff9e00']]) {
    ctx.fillStyle = '#7f5539'; ctx.beginPath(); ctx.moveTo(x - 44, y); ctx.lineTo(x + 44, y); ctx.lineTo(x + 28, y + 20); ctx.lineTo(x - 28, y + 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 58); ctx.lineTo(x, y - 4); ctx.lineTo(x + 38, y - 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 4, y - 48); ctx.lineTo(x - 4, y - 4); ctx.lineTo(x - 32, y - 4); ctx.closePath(); ctx.fill();
  }
  // Houses with colored roofs in the infield.
  for (const [x, y, c] of [[880, 560, '#e76f51'], [980, 520, '#4361ee'], [1420, 640, '#f72585'], [1520, 760, '#2a9d8f'], [760, 760, '#e9c46a'], [1330, 920, '#9b5de5']]) {
    ctx.fillStyle = '#f1faee'; rr(ctx, x, y, 84, 62, 6); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 8, y + 4); ctx.lineTo(x + 42, y - 34); ctx.lineTo(x + 92, y + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 14, y + 20, 18, 18); ctx.fillRect(x + 50, y + 20, 18, 18);
  }
  // Lighthouse, beam sweeping with race time.
  const lx = 1180, ly = 700;
  ctx.save(); ctx.translate(lx, ly); ctx.rotate(race.time * 0.7);
  ctx.fillStyle = 'rgba(255,240,170,.20)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(430, -62); ctx.lineTo(430, 62); ctx.closePath(); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#e63946' : '#f8f9fa'; ctx.fillRect(lx - 30 + i * 3, ly - i * 38, 60 - i * 6, 38); }
  ctx.fillStyle = '#14213d'; rr(ctx, lx - 24, ly - 186, 48, 36, 8); ctx.fill();
  ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(lx, ly - 168, 13, 0, 7); ctx.fill();
  // Grandstand + crowd dots inside the finish corner.
  ctx.fillStyle = '#4361ee'; rr(ctx, 560, 860, 300, 96, 12); ctx.fill();
  ctx.fillStyle = '#ffd23f'; rr(ctx, 560, 860, 300, 22, 10); ctx.fill();
  const crowd = ['#ff4d6d', '#ffd23f', '#4cc9f0', '#80ed99', '#fff', '#ff9e00'];
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = crowd[i % crowd.length];
    ctx.beginPath(); ctx.arc(578 + (i * 37) % 266, 898 + (i * 23) % 48, 7, 0, 7); ctx.fill();
  }
  text(ctx, 'HARBOR GP', 710, 871, 21, '#14213d', 'center', 900);
  // Cloud shadows drifting over the island.
  ctx.fillStyle = 'rgba(6,30,50,.13)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 700 + race.time * 26) % 2800) - 200, cy = 260 + i * 320;
    ctx.beginPath(); ctx.ellipse(cx, cy, 230, 74, 0.2, 0, 7); ctx.fill();
  }
}

// Tire stacks + pennant flags hugging the road edge.
export function drawTracksideFurniture(ctx) {
  const pts = TRACK.pts;
  for (let i = 0; i < pts.length; i += 14) {
    const p = pts[i], side = (i / 14) % 2 ? 1 : -1;
    const nx = -Math.sin(p.angle), ny = Math.cos(p.angle);
    const x = p.x + nx * side * (ROAD_HALF + 34), y = p.y + ny * side * (ROAD_HALF + 34);
    ctx.fillStyle = (i / 14) % 2 ? '#e63946' : '#f8f9fa';
    ctx.beginPath(); ctx.arc(x, y, 19, 0, 7); ctx.fill();
    ctx.fillStyle = '#22223b'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
  }
  for (let i = 7; i < pts.length; i += 28) {
    const p = pts[i], nx = -Math.sin(p.angle), ny = Math.cos(p.angle);
    const x = p.x + nx * (ROAD_HALF + 26), y = p.y + ny * (ROAD_HALF + 26);
    ctx.strokeStyle = '#f8f9fa'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 64); ctx.stroke();
    ctx.fillStyle = ['#ffd23f', '#ff4d6d', '#4cc9f0'][(i / 28 | 0) % 3];
    ctx.beginPath(); ctx.moveTo(x, y - 64); ctx.lineTo(x + 44, y - 50); ctx.lineTo(x, y - 36); ctx.closePath(); ctx.fill();
  }
}

export function drawWorld(ctx, race, cam) {
  ctx.save();
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  // Harbor water at sunset + island grass.
  const sea = ctx.createLinearGradient(0, 0, 0, 1500);
  sea.addColorStop(0, '#0a4d68'); sea.addColorStop(0.55, '#0b6e8c'); sea.addColorStop(1, '#12809e');
  ctx.fillStyle = sea; ctx.fillRect(cam.x - 1400, cam.y - 1000, 2800, 2000);
  ctx.fillStyle = 'rgba(255,183,3,.20)';
  for (let i = 0; i < 22; i++) ctx.fillRect((i * 449) % 2400, 24 + (i * 67) % 60, 90, 7);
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
  drawHarborScenery(ctx, race);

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
  drawTracksideFurniture(ctx);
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
  // Slipstream wind lines from the drafting player to the rival ahead.
  if (k.isPlayer && k.draftTarget && k.draft > 0.05) {
    ctx.strokeStyle = 'rgba(202,240,248,.85)'; ctx.lineWidth = 6; ctx.setLineDash([26, 20]);
    ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.draftTarget.x, k.draftTarget.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.save(); ctx.translate(k.x, k.y); ctx.scale(1.14, 1.14);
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

  // Style chain + score: the multiplier every stylish move feeds.
  panel(ctx, 18, 266, 300, 104);
  const chainLeft = Math.max(0, race.chainUntil - race.time);
  text(ctx, race.chain > 1 ? `CHAIN x${race.chain}` : 'CHAIN x1', 38, 294, 30,
    race.chain >= 4 ? '#e040fb' : race.chain > 1 ? '#ffd23f' : '#8fa8c8', 'left', 900);
  text(ctx, `${race.score} PTS`, 300, 294, 22, '#7bf1a8', 'right', 900);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, 38, 324, 262, 13, 6); ctx.fill();
  if (race.chain) {
    ctx.fillStyle = '#e040fb';
    rr(ctx, 38, 324, 262 * Math.min(1, chainLeft / 6), 13, 6); ctx.fill();
  }
  text(ctx, 'DRIFT·DRAFT·HIT·PASS = CHAIN', 38, 354, 17, '#8fa8c8');

  // Speed + drift tier + slipstream charge.
  panel(ctx, VIEW.w - 330, VIEW.h - 178, 312, 160);
  const kmh = Math.round(player.speed * 0.36);
  text(ctx, `${kmh}`, VIEW.w - 196, VIEW.h - 132, 64, player.boost > 0 ? '#ff9e00' : '#fff', 'right');
  text(ctx, 'km/h', VIEW.w - 178, VIEW.h - 118, 30, '#bcd3f5');
  const driftLabel = player.boost > 0 ? 'BOOST!' : player.drift >= 0.92 ? 'MAX DRIFT!' :
    player.drifting ? 'DRIFTING…' : 'DRIFT = BOOST';
  text(ctx, driftLabel, VIEW.w - 306, VIEW.h - 82, 27,
    player.drift >= 0.92 ? '#e040fb' : player.drifting || player.boost > 0 ? '#ffd23f' : '#8fa8c8');
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, VIEW.w - 306, VIEW.h - 68, 264, 14, 7); ctx.fill();
  ctx.fillStyle = player.drift >= 0.92 ? '#e040fb' : player.drift >= 0.68 ? '#ff8500' : '#4cc9f0';
  if (player.drift > 0) { rr(ctx, VIEW.w - 306, VIEW.h - 68, 264 * player.drift, 14, 7); ctx.fill(); }
  text(ctx, player.draftTarget ? 'SLIPSTREAM…' : 'DRAFT A RIVAL = BURST', VIEW.w - 306, VIEW.h - 36, 24,
    player.draft > 0.05 ? '#caf0f8' : '#8fa8c8');
  ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, VIEW.w - 306, VIEW.h - 22, 264, 12, 6); ctx.fill();
  if (player.draft > 0) {
    ctx.fillStyle = '#caf0f8';
    rr(ctx, VIEW.w - 306, VIEW.h - 22, 264 * player.draft, 12, 6); ctx.fill();
  }

  // Item slot.
  panel(ctx, 18, VIEW.h - 178, 250, 160);
  text(ctx, 'ITEM  [E]', 38, VIEW.h - 148, 27, '#bcd3f5');
  if (player.itemRoll > 0) {
    const names = Object.values(ITEM_DEFS);
    const d = names[Math.floor(race.time * 14) % names.length];
    text(ctx, `${d.icon} ${d.label}`, 38, VIEW.h - 84, 40, d.color);
  } else if (player.item) {
    const d = ITEM_DEFS[player.item];
    text(ctx, `${d.icon} ${d.label}`, 38, VIEW.h - 84, 40, d.color);
  } else text(ctx, '— empty —', 38, VIEW.h - 84, 34, '#8fa8c8');
  text(ctx, '? = ROCKET·TURBO·SHIELD·OIL', 38, VIEW.h - 38, 18, '#8fa8c8');

  // Live standings (top centre): gap to leader + held item per rival.
  if (race.state !== 'countdown') {
  panel(ctx, 352, 18, 286, 8 * 31 + 16);
  const leaderProgress = ranked[0].progress;
  ranked.forEach((k, i) => {
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(378, 42 + i * 31, 10, 0, 7); ctx.fill();
    text(ctx, `${i + 1} ${k.name}`, 398, 42 + i * 31, 26, k.isPlayer ? '#ffd23f' : '#e8eef7');
    if (k.finished) text(ctx, '🏁', 618, 42 + i * 31, 24, '#fff', 'center');
    else if (i > 0) text(ctx, `+${((leaderProgress - k.progress) / 450).toFixed(1)}`, 618, 42 + i * 31, 22, '#bcd3f5', 'right');
    if (k.item) text(ctx, ITEM_DEFS[k.item].icon, 540, 42 + i * 31, 24, ITEM_DEFS[k.item].color, 'center', 900);
    if (k.shield > 0) text(ctx, '◎', 540, 42 + i * 31, 24, '#4cc9f0', 'center', 900);
  });
  }

  drawMinimap(ctx, race);
  if (race.banner && race.time < race.bannerUntil) {
    ctx.fillStyle = 'rgba(10,18,38,.85)'; rr(ctx, VIEW.w / 2 - 300, VIEW.h - 118, 600, 84, 22); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, race.banner, VIEW.w / 2, VIEW.h - 76, 38, '#ffd23f', 'center', 900);
  }
  if (player.offroad && race.state === 'racing') text(ctx, 'OFF-ROAD — SLOW!', VIEW.w / 2, VIEW.h - 44, 38, '#ff8fa3', 'center', 900);
}

export function drawTitle(ctx, race) {
  drawWorld(ctx, race, { x: 1200, y: 750, zoom: 0.52 });
  ctx.fillStyle = 'rgba(6,12,28,.42)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 190, 104, 900, 560);
  text(ctx, 'NEON HARBOR', VIEW.w / 2, 216, 92, '#ffd23f', 'center', 900);
  text(ctx, 'KART GP', VIEW.w / 2, 306, 92, '#4cc9f0', 'center', 900);
  text(ctx, '8 karts · 3 laps · items · drift boost · harbor shortcut', VIEW.w / 2, 372, 34, '#e8eef7', 'center');
  // Feature badges: every depth system named up front.
  const badges = [['SLIPSTREAM', '#caf0f8'], ['CHAIN x SCORE', '#e040fb'], ['MAX DRIFT', '#ff8500'], ['ROCKETS', '#ff4d6d']];
  badges.forEach(([label, color], i) => {
    const x = VIEW.w / 2 - 392 + i * 200;
    ctx.fillStyle = 'rgba(255,255,255,.10)'; rr(ctx, x, 398, 184, 46, 23); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, label, x + 92, 422, 23, color, 'center', 900);
  });
  text(ctx, 'WASD / Arrows — drive      SHIFT — drift      E — use item', VIEW.w / 2, 482, 33, '#7bf1a8', 'center');
  text(ctx, 'Draft a rival for a slipstream burst — chain stylish moves for score!', VIEW.w / 2, 522, 29, '#ffb3c1', 'center');
  ctx.fillStyle = '#e63946'; rr(ctx, VIEW.w / 2 - 240, 552, 480, 82, 20); ctx.fill();
  text(ctx, '▶  PRESS ENTER TO RACE', VIEW.w / 2, 594, 40, '#fff', 'center', 900);
}

export function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  // Start lights: three reds fill, then green GO.
  panel(ctx, VIEW.w / 2 - 170, 196, 340, 92);
  for (let i = 0; i < 3; i++) {
    const lit = race.countdown <= 0.15 || n <= 3 - i;
    ctx.fillStyle = race.countdown <= 0.15 ? '#2ee66b' : lit ? '#e63946' : 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(VIEW.w / 2 - 104 + i * 104, 242, 36, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 4; ctx.stroke();
  }
  text(ctx, race.countdown > 0.15 ? String(Math.min(3, n)) : 'GO!', 1010, 470, 190, race.countdown > 0.15 ? '#ffd23f' : '#7bf1a8', 'center', 900);
  ctx.fillStyle = 'rgba(10,18,38,.82)'; rr(ctx, VIEW.w / 2 - 300, 306, 600, 76, 20); ctx.fill();
  text(ctx, 'ON THE GRID — 8 KARTS', VIEW.w / 2, 344, 44, '#fff', 'center', 900);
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
  panel(ctx, 260, 70, 760, 668);
  text(ctx, pos === 1 ? '🏆 YOU WIN!' : `FINISHED ${['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][pos - 1]}`, VIEW.w / 2, 138, 72, pos <= 3 ? '#ffd23f' : '#fff', 'center', 900);
  text(ctx, `STYLE SCORE ${race.score} PTS · ${race.overtakes} OVERTAKES${race.bestLap ? ` · BEST LAP ${fmtTime(race.bestLap)}` : ''}`,
    VIEW.w / 2, 192, 30, '#e040fb', 'center', 900);
  const points = [10, 8, 6, 5, 4, 3, 2, 1];
  ranked.forEach((k, i) => {
    const y = 246 + i * 50;
    if (k.isPlayer) { ctx.fillStyle = 'rgba(255,210,63,.22)'; rr(ctx, 300, y - 23, 680, 46, 12); ctx.fill(); }
    if (i < 3) text(ctx, ['🥇', '🥈', '🥉'][i], 338, y, 34, '#fff', 'center');
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(392, y, 15, 0, 7); ctx.fill();
    text(ctx, `${i + 1}.  ${k.name}`, 428, y, 38, k.isPlayer ? '#ffd23f' : '#e8eef7');
    text(ctx, k.finishTime ? fmtTime(k.finishTime) : 'racing…', 848, y, 34, '#bcd3f5', 'right');
    text(ctx, `+${points[i]} PTS`, 980, y, 30, '#7bf1a8', 'right', 900);
  });
  text(ctx, 'ENTER — race again', VIEW.w / 2, 676, 38, '#7bf1a8', 'center', 900);
}
