// Harbor loop geometry: centerline spline, checkpoints, boost pads, item rows, shortcut.
export const WORLD = { w: 2400, h: 1500 };
export const ROAD_HALF = 118;

const CONTROL = [
  [420, 1150], [330, 820], [430, 480], [760, 300], [1180, 360],
  [1450, 220], [1880, 300], [2080, 620], [1900, 920], [2050, 1220],
  [1650, 1330], [1220, 1180], [860, 1320],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map(i => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t +
    (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
    (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3));
}

export function buildCenterline() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    for (let s = 0; s < 24; s++) {
      const [x, y] = catmull(CONTROL[(i - 1 + n) % n], CONTROL[i], CONTROL[(i + 1) % n], CONTROL[(i + 2) % n], s / 24);
      pts.push({ x, y });
    }
  }
  let len = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    a.seg = Math.hypot(b.x - a.x, b.y - a.y); a.arc = len; len += a.seg;
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  return { pts, length: len };
}

export const TRACK = buildCenterline();

export function pointAtArc(arc, lateral = 0) {
  const L = TRACK.length;
  let a = ((arc % L) + L) % L;
  const pts = TRACK.pts;
  let lo = 0, hi = pts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (pts[mid].arc <= a) lo = mid; else hi = mid - 1; }
  const p = pts[lo], q = pts[(lo + 1) % pts.length];
  const t = p.seg ? (a - p.arc) / p.seg : 0;
  const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t;
  const nx = -Math.sin(p.angle), ny = Math.cos(p.angle);
  return { x: x + nx * lateral, y: y + ny * lateral, angle: p.angle, index: lo };
}

// Nearest centerline sample near a hint index (window search keeps progress honest).
export function nearestOnTrack(x, y, hintIndex) {
  const pts = TRACK.pts, n = pts.length;
  let best = hintIndex, bestD = Infinity;
  for (let k = -40; k <= 40; k++) {
    const i = ((hintIndex + k) % n + n) % n;
    const d = (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  const p = pts[best];
  const dx = x - p.x, dy = y - p.y;
  const lateral = -Math.sin(p.angle) * dx + Math.cos(p.angle) * dy;
  return { index: best, arc: p.arc, lateral, dist: Math.sqrt(bestD), angle: p.angle };
}

// Harbor shortcut: a paved chord cutting the south hairpin, gated by a boost pad.
export const SHORTCUT = { a: pointAtArc(TRACK.length * 0.86), b: pointAtArc(TRACK.length * 0.965) };
export function distToShortcut(x, y) {
  const { a, b } = SHORTCUT;
  const vx = b.x - a.x, vy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t));
}

export function surfaceAt(x, y, hintIndex) {
  const near = nearestOnTrack(x, y, hintIndex);
  if (Math.abs(near.lateral) <= ROAD_HALF) return { kind: 'road', near };
  if (distToShortcut(x, y) <= 78) return { kind: 'shortcut', near };
  if (Math.abs(near.lateral) <= ROAD_HALF + 46) return { kind: 'rumble', near };
  return { kind: 'offroad', near };
}

export const BOOST_PADS = [0.12, 0.31, 0.52, 0.74, 0.865].map(f => {
  const p = pointAtArc(TRACK.length * f, f === 0.865 ? 0 : (f * 997 % 1 - 0.5) * 90);
  return { ...p, arc: TRACK.length * f };
});

export const ITEM_ROWS = [0.18, 0.44, 0.66, 0.80].map(f =>
  [-72, -24, 24, 72].map(lat => ({ ...pointAtArc(TRACK.length * f, lat), taken: 0 })));

export const CHECKPOINTS = 8;
export function checkpointOf(arc) {
  return Math.floor((((arc % TRACK.length) + TRACK.length) % TRACK.length) / TRACK.length * CHECKPOINTS);
}
