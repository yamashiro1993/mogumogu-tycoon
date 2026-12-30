// 相棒ペットの描画
import type { PetId } from './data';
import { box, type Ctx, INK, oval } from './art';

const COL: Record<PetId, [body: string, belly: string, ear: string]> = {
  ham: ['#f0b26a', '#fff6e6', '#ffb3b8'], cat: ['#ffb14d', '#fff1df', '#ffb3b8'], dog: ['#d9a066', '#fff3e0', '#a5673a'], rabbit: ['#ffffff', '#ffeaf0', '#ffb3c4'],
  penguin: ['#3f5b8c', '#ffffff', '#ffb52e'], fox: ['#ff8a3d', '#fff6e8', '#5b3326'], dragon: ['#6fd08c', '#fff3b8', '#ff8a5a'],
};

function shape(c: Ctx, pts: number[], fill: string, line = 2) {
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 4) c.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
  c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = INK; c.lineWidth = line; c.lineJoin = 'round'; c.stroke(); }
}

/** x,y = 足元の中央。右向きで描き、face<0 で反転 */
export function drawPet(c: Ctx, id: PetId, x: number, y: number, o: { walk: number; moving: boolean; face: number; t: number; scale?: number; happy?: boolean }) {
  const [body, belly, ear] = COL[id], s = o.scale ?? 1, st = o.moving ? Math.sin(o.walk * 0.24) : 0, t = o.t;
  const hop = o.moving ? Math.abs(st) * (id === 'rabbit' ? 7 : 2.5) : o.happy ? Math.abs(Math.sin(t * 10)) * 5 : Math.sin(t * 3) * 0.5;
  oval(c, x, y, 13 * s, 4 * s, '#0000002e');
  c.save(); c.translate(x, y); c.scale(s * (o.face < 0 ? -1 : 1), s);
  const foot = id === 'penguin' ? ear : body;
  for (const k of [-1, 1]) oval(c, k * 5 - 1, -2.5 - Math.max(0, st * k) * 3, 3.6, 2.8, foot, 1.7);
  c.translate(0, -hop);
  const wag = Math.sin(t * (o.moving ? 16 : 7)) * 3;
  // しっぽ・羽
  if (id === 'cat') { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-9, -8); c.quadraticCurveTo(-19, -9, -16 + wag * 0.6, -21); c.stroke(); c.strokeStyle = body; c.lineWidth = 3; c.stroke(); }
  if (id === 'dog') shape(c, [-8, -10, -18, -12, -16 + wag, -20, -12, -16, -7, -5], body);
  if (id === 'fox') { shape(c, [-6, -5, -20, -2, -23 + wag, -17, -12, -20, -6, -12], body); shape(c, [-18 + wag * 0.7, -10, -21, -10, -23 + wag, -17, -17 + wag * 0.6, -17, -18 + wag * 0.7, -10], belly, 0); }
  if (id === 'rabbit') oval(c, -11, -8, 4, 4, '#fff', 1.8);
  if (id === 'dragon') {
    shape(c, [-6, -4, -18, -2, -21 + wag * 0.5, -10, -14, -9, -7, -11], body);
    const f = Math.sin(t * 9) * 4; shape(c, [-4, -14, -10, -26 - f, -20, -24 - f, -15, -19, -17, -15 - f * 0.5, -11, -15, -4, -9], ear);
  }
  // 体
  oval(c, -1, -9, 10.5, 8, body, 2);
  oval(c, 2, -7.5, 6, 5.2, belly);
  if (id === 'penguin') { oval(c, -8, -10 + st, 3, 6, body, 1.7); }
  // 耳（頭のうしろ）
  if (id === 'ham') for (const k of [-3, 9]) { oval(c, k, -27.5, 3.8, 3.8, body, 1.8); oval(c, k, -27.2, 1.8, 1.8, ear); }
  if (id === 'cat' || id === 'fox') { for (const k of [-1, 1]) { shape(c, [3 + k * 2, -25, 3 + k * 7, -31, 3 + k * 9.5, -34, 3 + k * 11, -28, 3 + k * 10.5, -21], id === 'fox' ? ear : body); } }
  if (id === 'rabbit') for (const k of [-1, 1]) { c.save(); c.translate(2 + k * 4, -26); c.rotate(k * 0.18 - st * 0.18); oval(c, 0, -7, 3.6, 9, body, 1.8); oval(c, 0, -7, 1.6, 6, ear); c.restore(); }
  if (id === 'dragon') for (const k of [-3, 8]) shape(c, [k - 2, -25, k - 2, -31, k - 1, -33, k + 2, -30, k + 2.5, -25], '#fff3b8', 1.8);
  // 頭
  box(c, -9, -28, 24, 19, 9.5, body, 2);
  if (id === 'dog') for (const k of [-8.5, 14]) { c.save(); c.translate(k, -23); c.rotate((k < 0 ? 0.25 : -0.25) + st * 0.15); oval(c, 0, 4, 3.6, 7, ear, 1.8); c.restore(); }
  oval(c, 5, -14, id === 'ham' ? 9 : 7, 4.4, belly);
  if (id === 'penguin') { oval(c, 0.5, -19, 5.5, 5.5, belly); oval(c, 9, -19, 5.5, 5.5, belly); }
  if (id === 'cat') { c.strokeStyle = '#c9761f'; c.lineWidth = 2; for (const k of [0, 4, 8]) { c.beginPath(); c.moveTo(k, -26.5); c.lineTo(k, -23); c.stroke(); } }
  const blink = o.happy || (t + x * 0.01) % 3 < 0.13;
  for (const k of [0, 10]) {
    if (blink) { c.strokeStyle = '#2c1b1b'; c.lineWidth = 1.8; c.beginPath(); c.arc(k, -17.5, 2.2, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else { oval(c, k, -18.5, 2, 2.6, '#2c1b1b'); oval(c, k + 0.6, -19.5, 0.8, 0.8, '#fff'); }
    oval(c, k + (k ? 2.5 : -2.5), -14.5, 2, 1.3, '#ff7d8a99');
  }
  if (id === 'penguin') shape(c, [2, -16, 5, -18, 8, -16, 5, -11.5, 2, -16], ear, 1.5);
  else { oval(c, 5, -15.8, 1.6, 1.1, '#4a2a2a'); c.strokeStyle = '#4a2a2a'; c.lineWidth = 1.2; c.beginPath(); c.arc(3.4, -14, 1.6, 0.2, 2.9); c.moveTo(8.2, -13.7); c.arc(6.6, -14, 1.6, 0.2, 2.9); c.stroke(); }
  c.restore();
}

const urls = new Map<string, string>();
export function petURL(id: PetId): string {
  if (!urls.has(id)) { const cv = document.createElement('canvas'); cv.width = cv.height = 160; drawPet(cv.getContext('2d')!, id, 80, 146, { walk: 0, moving: false, face: 1, t: 1, scale: 3.3 }); urls.set(id, cv.toDataURL()); }
  return urls.get(id)!;
}
