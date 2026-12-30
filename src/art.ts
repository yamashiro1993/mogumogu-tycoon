// 画像アセットを使わず、すべて Canvas の図形と絵文字で描く部品集
import type { HatShape, IconSpec, Machine } from './data';

export type Ctx = CanvasRenderingContext2D;
export const INK = '#4a2a2a';
export const FONT = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI",Meiryo,sans-serif';

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export function box(c: Ctx, x: number, y: number, w: number, h: number, r: number | number[], fill: string, line = 2, ink = INK) {
  rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill();
  if (line) { c.strokeStyle = ink; c.lineWidth = line; c.stroke(); }
}
export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, line = 0, ink = INK) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
  if (line) { c.strokeStyle = ink; c.lineWidth = line; c.stroke(); }
}
export function text(c: Ctx, s: string, x: number, y: number, size: number, fill = '#fff', stroke: string | null = INK, align: CanvasTextAlign = 'center', w = 0.22) {
  c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = size * w * 1.4; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}
export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, a = Math.abs(f);
  const ch = (v: number) => Math.round(v + (t - v) * a);
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

// ---------- アイコン（一度だけ描いて使い回す） ----------
const S = 128;
const cache = new Map<string, HTMLCanvasElement>();
const keyOf = (i: IconSpec) => (typeof i === 'string' ? i : `${i.k}${i.c}${i.c2}`);

export function iconCanvas(icon: IconSpec): HTMLCanvasElement {
  const key = keyOf(icon), hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d')!;
  if (typeof icon === 'string') {
    c.font = `96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#333';
    const m = c.measureText(icon), up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent;
    const wide = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
    const k = Math.min(1, 118 / Math.max(wide, up + dn, 1));
    c.translate(S / 2, S / 2); c.scale(k, k);
    c.fillText(icon, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (up - dn) / 2);
  } else vectorFood(c, icon);
  cache.set(key, cv);
  return cv;
}
export function drawIcon(c: Ctx, icon: IconSpec, x: number, y: number, size: number, rot = 0) {
  if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(iconCanvas(icon), -size / 2, -size / 2, size, size); c.restore(); }
  else c.drawImage(iconCanvas(icon), x - size / 2, y - size / 2, size, size);
}
const urls = new Map<string, string>();
export function iconURL(icon: IconSpec): string {
  const k = keyOf(icon);
  if (!urls.has(k)) urls.set(k, iconCanvas(icon).toDataURL());
  return urls.get(k)!;
}

function vectorFood(c: Ctx, i: Exclude<IconSpec, string>) {
  const L = 5, c2 = i.c2 ?? '#fff';
  if (i.k === 'glass') {
    c.beginPath(); c.moveTo(34, 34); c.lineTo(94, 34); c.lineTo(85, 116); c.quadraticCurveTo(64, 122, 43, 116); c.closePath();
    const g = c.createLinearGradient(0, 40, 0, 116); g.addColorStop(0, i.c); g.addColorStop(1, c2);
    c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = L; c.stroke();
    c.save(); c.globalAlpha = 0.75; c.translate(54, 58); c.rotate(0.3); box(c, -9, -9, 18, 18, 4, '#fff', 0); c.translate(22, 14); c.rotate(-0.7); box(c, -8, -8, 16, 16, 4, '#fff', 0); c.restore();
    box(c, 29, 26, 70, 12, 6, '#fff', L);
    c.strokeStyle = INK; c.lineWidth = 13; c.beginPath(); c.moveTo(70, 27); c.lineTo(82, 7); c.stroke();
    c.strokeStyle = '#ff5a7a'; c.lineWidth = 6; c.stroke();
    oval(c, 36, 30, 15, 15, '#ffe14d', L); oval(c, 36, 30, 8, 8, '#fff6b0');
  } else if (i.k === 'nigiri') {
    box(c, 18, 60, 92, 42, 20, '#fffdf5', L);
    c.beginPath(); c.moveTo(12, 66); c.quadraticCurveTo(10, 32, 52, 30); c.quadraticCurveTo(112, 28, 118, 62); c.quadraticCurveTo(120, 78, 104, 74); c.quadraticCurveTo(64, 62, 28, 78); c.quadraticCurveTo(14, 80, 12, 66); c.closePath();
    c.fillStyle = i.c; c.fill(); c.save(); c.clip();
    c.strokeStyle = c2; c.lineWidth = 6; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(24 + k * 22, 82); c.quadraticCurveTo(40 + k * 22, 54, 36 + k * 22, 24); c.stroke(); }
    c.restore(); c.strokeStyle = INK; c.lineWidth = L; c.stroke();
    c.beginPath(); c.moveTo(12, 66); c.quadraticCurveTo(10, 32, 52, 30); c.quadraticCurveTo(112, 28, 118, 62); c.quadraticCurveTo(120, 78, 104, 74); c.quadraticCurveTo(64, 62, 28, 78); c.quadraticCurveTo(14, 80, 12, 66); c.stroke();
  } else if (i.k === 'gunkan') {
    box(c, 20, 56, 88, 50, 18, '#24382f', L); box(c, 28, 64, 26, 6, 3, '#4b6a5b', 0);
    for (const [x, y] of [[34, 52], [52, 44], [72, 44], [92, 52], [43, 36], [63, 30], [83, 36], [62, 54]]) { oval(c, x, y, 13, 13, i.c, 4); oval(c, x - 4, y - 4, 4, 4, c2); }
  } else if (i.k === 'egg') {
    c.save(); c.translate(64, 66); c.rotate(-0.25); oval(c, 0, 0, 40, 50, c2, L); oval(c, 0, 0, 34, 44, '#fffdf8'); oval(c, 0, 8, 23, 23, i.c, 0); oval(c, -7, 0, 7, 7, '#ffd27a'); c.restore();
  } else {
    oval(c, 64, 60, 46, 36, i.c, L);
    for (const [x, y, k] of [[40, 48, 0], [60, 38, 1], [80, 50, 0], [54, 58, 2], [74, 64, 1], [92, 62, 2]] as const) box(c, x - 5, y - 4, 11, 8, 3, [c2, '#6cbf4b', '#fff6d8'][k], 0);
    c.beginPath(); c.moveTo(12, 66); c.lineTo(116, 66); c.quadraticCurveTo(108, 114, 64, 114); c.quadraticCurveTo(20, 114, 12, 66); c.closePath(); c.fillStyle = '#e8483b'; c.fill(); c.strokeStyle = INK; c.lineWidth = L; c.stroke();
    c.strokeStyle = '#ffd98a'; c.lineWidth = 6; c.beginPath(); c.moveTo(26, 82); c.quadraticCurveTo(64, 96, 102, 82); c.stroke();
  }
}

// ---------- 調理マシン ----------
/** x,y = 底辺中央。幅およそ30 */
export function machine(c: Ctx, kind: Machine, x: number, y: number, t: number, on: boolean, tier: number, col: string) {
  const body = ['#aeb8c4', '#c4956a', '#dbe4ee', '#ffd24d', '#ff8f6b', '#9be8ff', '#e2a6ff', '#fff2a8', '#ffd0ea', '#ffffff'][tier];
  const j = on ? Math.sin(t * 40) * 0.7 : 0;
  c.save(); c.translate(x + j, y);
  switch (kind) {
    case 'dispenser':
      box(c, -11, -7, 22, 8, 2, body); box(c, -10, -33, 20, 26, 5, '#f2fbff');
      { const h = 18 + Math.sin(t * 2) * 0.8; box(c, -8, -8 - h, 16, h - 1, 3, col, 0); if (on) for (let i = 0; i < 3; i++) oval(c, -4 + i * 4, -10 - ((t * 24 + i * 7) % h), 1.4, 1.4, '#ffffffcc'); }
      box(c, -12, -37, 24, 6, 3, body); box(c, -3, -8, 6, 5, 1, '#777', 1.5); break;
    case 'oven':
      box(c, -14, -28, 28, 29, 4, body); box(c, -10, -20, 20, 15, 3, on ? '#ff9a2e' : '#5b4540');
      if (on) box(c, -7, -17 + Math.sin(t * 9), 14, 8, 3, '#ffe28a', 0);
      for (const i of [-7, 0, 7]) oval(c, i, -24, 1.7, 1.7, INK); break;
    case 'grill':
      box(c, -15, -13, 30, 14, 3, body); box(c, -13, -19, 26, 8, 3, '#4d4a52');
      for (const i of [-7, 5]) oval(c, i, -17 + (on ? Math.sin(t * 14 + i) : 0), 5.5, 3.4, col, 1.5);
      if (on) flame(c, 0, 0, t, 0.6); break;
    case 'fryer':
      box(c, -14, -21, 28, 22, 4, body); box(c, -11, -20, 22, 7, 2, '#ffb52e');
      for (let i = 0; i < 4; i++) oval(c, -8 + i * 5.4, -17 - (on ? Math.abs(Math.sin(t * 8 + i * 2)) * 4 : 0), 2.6, 2.6, col, 1);
      c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(9, -20); c.lineTo(17, -31); c.stroke(); break;
    case 'pot':
      if (on) flame(c, 0, 1, t, 0.7);
      box(c, -14, -21, 28, 18, [3, 3, 9, 9], body); oval(c, 0, -21, 14, 4.5, col, 2); box(c, -18, -17, 5, 5, 2, INK, 0); box(c, 13, -17, 5, 5, 2, INK, 0); break;
    case 'wok': {
      if (on) flame(c, 0, 1, t, 1);
      const r = on ? Math.sin(t * 9) * 0.14 : 0; c.translate(0, -10); c.rotate(r);
      if (on) for (let i = 0; i < 5; i++) { const q = (t * 1.6 + i / 5) % 1; oval(c, -9 + i * 4.5, -4 - Math.sin(q * Math.PI) * 17, 2, 2, i % 2 ? col : '#fff3c0', 0.8); }
      c.beginPath(); c.arc(0, -4, 15, 0, Math.PI); c.closePath(); c.fillStyle = tier > 2 ? body : '#454a55'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      oval(c, 0, -4, 15, 4, col, 2); c.lineWidth = 4; c.beginPath(); c.moveTo(14, -5); c.lineTo(23, -11); c.stroke(); break;
    }
    case 'coffee':
      box(c, -13, -33, 26, 34, 4, body); box(c, -9, -18, 18, 14, 2, '#3d302e', 1.5); box(c, -5, -11, 10, 7, [1, 1, 4, 4], '#fff', 1.5);
      if (on) { c.strokeStyle = '#7b4a2b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, -10); c.stroke(); }
      oval(c, -7, -26, 2.4, 2.4, on ? '#ff5252' : '#fff', 1.2); oval(c, 0, -26, 2.4, 2.4, '#ffd23f', 1.2); break;
    case 'board': {
      box(c, -15, -9, 30, 9, 3, tier > 1 ? body : '#e2ae72'); oval(c, -3, -9, 8, 4.5, col, 1.6); oval(c, -6, -10.5, 2.4, 1.3, '#ffffffaa');
      const k = on ? Math.abs(Math.sin(t * 13)) * 8 : 2;
      c.translate(8, -10 - k); box(c, -5, -4, 5, 11, [1, 1, 1, 4], '#eef4fa', 1.5); box(c, -4.5, -11, 4, 8, 2, '#7a4327', 1.2); break;
    }
    case 'blender':
      box(c, -10, -9, 20, 10, 3, body); c.beginPath(); c.moveTo(-11, -34); c.lineTo(11, -34); c.lineTo(8, -9); c.lineTo(-8, -9); c.closePath(); c.fillStyle = '#eefaff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      { const w = on ? Math.sin(t * 22) * 3 : 0; c.beginPath(); c.moveTo(-9, -24 + w); c.quadraticCurveTo(0, -24 - w * 2, 9, -24 - w); c.lineTo(7, -10); c.lineTo(-7, -10); c.closePath(); c.fillStyle = col; c.fill(); }
      box(c, -12, -38, 24, 6, 3, body); break;
    case 'bottles':
      box(c, -15, -5, 30, 6, 2, body);
      for (let i = -1; i < 2; i++) { const h = 20 + (i === 0 ? 6 : 0) + (on && i === 0 ? Math.abs(Math.sin(t * 8)) * 3 : 0); box(c, i * 9.5 - 4, -5 - h * 0.65, 8, h * 0.65, 2.5, i ? col : body, 1.6); box(c, i * 9.5 - 2, -5 - h, 4, h * 0.4, 1, i ? shade(col.length === 7 ? col : '#999999', 0.3) : '#fff', 1.3); }
      break;
  }
  c.restore();
}
function flame(c: Ctx, x: number, y: number, t: number, s: number) {
  for (let i = -1; i < 2; i++) {
    const h = (9 + Math.sin(t * 20 + i * 2) * 3) * s, px = x + i * 7;
    c.fillStyle = '#ff6a1f'; c.beginPath(); c.moveTo(px - 4, y); c.quadraticCurveTo(px - 3, y - h * 0.7, px, y - h); c.quadraticCurveTo(px + 3, y - h * 0.7, px + 4, y); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(px - 2, y); c.quadraticCurveTo(px, y - h * 0.8, px + 2, y); c.fill();
  }
}

// ---------- キャラクター ----------
export type Species = 'human' | 'cat' | 'bear' | 'bunny' | 'dog' | 'frog' | 'panda' | 'alien';
export interface Look {
  sp: Species; skin: string; hair: string; shirt: string; style: number;
  apron?: string; hat?: { shape: HatShape; color: string } | null; stripes?: boolean; crown?: boolean; shades?: boolean;
}
/** x,y = 足元。face: 左右, back: 後ろ向き */
export function chibi(c: Ctx, x: number, y: number, L: Look, o: { walk: number; moving: boolean; face: number; back: boolean; t: number; happy?: boolean; arms?: 'up' | 'cook' | null; scale?: number }) {
  const s = o.scale ?? 1, sw = o.moving ? Math.sin(o.walk * 0.17) : 0;
  const bob = o.moving ? Math.abs(sw) * 2.6 : Math.sin(o.t * 2.6 + x) * 0.7 + (o.happy ? Math.abs(Math.sin(o.t * 12)) * 6 : 0);
  oval(c, x, y, 13 * s, 4.5 * s, '#0000002e');
  c.save(); c.translate(x, y); c.scale(s * (o.face < 0 ? -1 : 1), s);
  // 足
  for (const k of [-1, 1]) { const f = Math.max(0, sw * k) * 4; box(c, k * 5 - 4, -7 - f, 8, 7, 3, L.sp === 'human' ? '#5b3b36' : shade(L.skin, -0.25), 1.8); }
  c.translate(0, -bob); c.rotate(sw * 0.05);
  // しっぽ・羽
  if (L.sp === 'cat') { c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(-19, -12, -17, -22 + Math.sin(o.t * 4) * 2); c.stroke(); c.strokeStyle = L.skin; c.lineWidth = 3; c.stroke(); }
  // 体
  box(c, -10.5, -22, 21, 18, [7, 7, 8, 8], L.shirt, 2.2);
  if (L.stripes) { c.save(); rr(c, -9.5, -21, 19, 16, 6); c.clip(); c.fillStyle = '#ffffffcc'; for (let i = 0; i < 3; i++) c.fillRect(-11, -19 + i * 6, 22, 2.6); c.restore(); }
  if (L.apron && !o.back) { box(c, -7, -17, 14, 13, [2, 2, 5, 5], L.apron, 1.4); box(c, -3.5, -11, 7, 4, 1.5, shade(L.shirt.length === 7 ? L.shirt : '#888888', 0.15), 0.8); }
  if (L.apron && o.back) { c.strokeStyle = L.apron; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-9, -12); c.lineTo(9, -12); c.stroke(); oval(c, -3, -11, 3, 2, L.apron, 1); oval(c, 3, -11, 3, 2, L.apron, 1); }
  // 腕
  const arm = (k: number, dx: number, dy: number) => oval(c, k * 11 + dx, -13 + dy, 3.8, 3.8, L.skin, 1.8);
  if (o.arms === 'up') { arm(-1, 0, -13); arm(1, 0, -13); }
  else if (o.arms === 'cook') { const q = Math.sin(o.t * 15) * 3; arm(-1, 2, -3 + q); arm(1, -2, -3 - q); }
  else { arm(-1, 0, sw * 2.5); arm(1, 0, -sw * 2.5); }
  // 耳
  const inner = '#ffb3b8';
  if (L.sp === 'cat') for (const k of [-1, 1]) { tri(c, k * 5, -43, k * 14, -52, k * 14.5, -37, L.skin); if (!o.back) tri(c, k * 7.5, -43, k * 12.5, -48, k * 12.5, -40, inner, 0); }
  if (L.sp === 'bear' || L.sp === 'panda') for (const k of [-1, 1]) { oval(c, k * 11, -45, 5.5, 5.5, L.sp === 'panda' ? '#38323a' : L.skin, 2); if (!o.back) oval(c, k * 11, -44.5, 2.7, 2.7, L.sp === 'panda' ? '#5a525c' : inner); }
  if (L.sp === 'bunny') for (const k of [-1, 1]) { c.save(); c.translate(k * 6, -46); c.rotate(k * (0.15 + sw * 0.08)); oval(c, 0, -8, 4.4, 11, L.skin, 2); if (!o.back) oval(c, 0, -8, 2, 7.5, inner); c.restore(); }
  if (L.sp === 'frog') for (const k of [-1, 1]) { oval(c, k * 8, -47, 5.6, 5.6, L.skin, 2); if (!o.back) { oval(c, k * 8, -48, 3.8, 3.8, '#fff'); oval(c, k * 8 + 1, -48, 2.1, 2.1, '#2c1b1b'); } }
  if (L.sp === 'alien') for (const k of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(k * 5, -46); c.lineTo(k * 9, -54); c.stroke(); oval(c, k * 9, -55, 3, 3, '#ffe14d', 1.5); }
  // 頭
  box(c, -15, -48, 30, 27, 13, L.skin, 2.2);
  if (L.sp === 'dog') for (const k of [-1, 1]) { c.save(); c.translate(k * 14, -42); c.rotate(k * -0.15); oval(c, 0, 5, 4.6, 9, shade(L.skin, -0.3), 2); c.restore(); }
  if (L.sp === 'human') hair(c, L, o.back);
  if (!o.back) {
    const blink = (o.t + x * 0.01) % 3.4 < 0.12, ey = -33;
    if (L.sp === 'panda') for (const k of [-1, 1]) oval(c, k * 6 + 1.5, ey, 4.4, 5, '#38323a');
    if (L.shades) { box(c, -10, -37, 9.5, 7, 3, '#2b2530', 0); box(c, 2.5, -37, 9.5, 7, 3, '#2b2530', 0); c.fillStyle = '#2b2530'; c.fillRect(-2, -36, 6, 2); c.fillStyle = '#ffffff88'; c.fillRect(-7, -36, 3, 2); c.fillRect(5.5, -36, 3, 2); }
    else if (L.sp !== 'frog') for (const k of [-1, 1]) {
      const ex = k * 6 + 1.5;
      if (o.happy || blink) { c.strokeStyle = L.sp === 'panda' ? '#fff' : '#2c1b1b'; c.lineWidth = 2; c.beginPath(); c.arc(ex, ey + 1, 2.6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else { oval(c, ex, ey, 2.4, 3.1, L.sp === 'panda' ? '#fff' : '#2c1b1b'); oval(c, ex + 0.7, ey - 1.2, 0.95, 0.95, L.sp === 'panda' ? '#2c1b1b' : '#fff'); }
    }
    for (const k of [-1, 1]) oval(c, k * 10 + 1.5, -28.5, 2.6, 1.7, '#ff7d8a99');
    if (L.sp !== 'human' && L.sp !== 'alien' && L.sp !== 'frog') { oval(c, 1.5, -28.5, 4.8, 3.5, '#ffffffb0'); oval(c, 1.5, -30, 1.9, 1.3, '#4a2a2a'); }
    c.strokeStyle = '#6b3030'; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath();
    if (o.happy) { c.arc(1.5, -28, 3.6, 0, Math.PI); c.fillStyle = '#d8434e'; c.closePath(); c.fill(); } else c.arc(1.5, -28.6, 2.6, 0.25, Math.PI - 0.25);
    c.stroke();
  }
  if (L.crown) hat(c, 'crown', '#ffcc22', o.t);
  if (L.hat) hat(c, L.hat.shape, L.hat.color, o.t);
  c.restore();
}
function tri(c: Ctx, a: number, b: number, d: number, e: number, f: number, g: number, fill: string, line = 2) {
  c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); c.closePath(); c.fillStyle = fill; c.lineJoin = 'round'; c.fill(); if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(); }
}
function hair(c: Ctx, L: Look, back: boolean) {
  c.fillStyle = L.hair; c.strokeStyle = INK; c.lineWidth = 2;
  if (back) { box(c, -15, -49, 30, 24, [14, 14, 9, 9], L.hair, 2.2); if (L.style === 1) { oval(c, -15, -30, 4.5, 6.5, L.hair, 2); oval(c, 15, -30, 4.5, 6.5, L.hair, 2); } return; }
  if (L.style === 1) for (const k of [-1, 1]) oval(c, k * 16, -31, 4.5, 7, L.hair, 2);
  if (L.style === 2) oval(c, 0, -52, 6, 6, L.hair, 2);
  c.beginPath(); c.moveTo(-15.5, -33); c.quadraticCurveTo(-17, -50, 0, -50.5); c.quadraticCurveTo(17, -50, 15.5, -33);
  if (L.style === 3) { c.lineTo(11, -41); c.lineTo(6, -36); c.lineTo(1, -42); c.lineTo(-5, -36); c.lineTo(-10, -41); } else { c.quadraticCurveTo(12, -40, 4, -40.5); c.quadraticCurveTo(-6, -38, -10, -39); }
  c.closePath(); c.fill(); c.stroke();
}
function hat(c: Ctx, k: HatShape, col: string, t: number) {
  switch (k) {
    case 'band': box(c, -16, -43, 32, 6, 3, col, 2); box(c, -4, -44, 3, 8, 1, '#e8472b', 0); tri(c, 14, -41, 23, -47, 22, -38, col); break;
    case 'cap': box(c, -15.5, -51, 31, 12, [12, 12, 2, 2], col, 2.2); box(c, 2, -42, 20, 5, [2, 5, 5, 2], shade(col, -0.2), 2); break;
    case 'straw': oval(c, 0, -42, 23, 6, col, 2.2); box(c, -12, -54, 24, 12, [9, 9, 1, 1], col, 2.2); box(c, -12, -45.5, 24, 4, 0, '#e8472b', 0); break;
    case 'chef': box(c, -11, -50, 22, 9, 2, col, 2.2); for (const [x, y, r] of [[-8, -56, 7], [8, -56, 7], [0, -59, 8]]) oval(c, x, y, r, r, col, 2.2); oval(c, 0, -55, 9, 6, col); break;
    case 'beret': oval(c, -3, -48, 18, 7.5, col, 2.2); box(c, -4, -59, 3, 6, 1, INK, 0); break;
    case 'cat': for (const q of [-1, 1]) { tri(c, q * 4, -46, q * 14, -57, q * 15, -40, col); tri(c, q * 7, -47, q * 12.5, -53, q * 12.5, -44, '#ffb3b8', 0); } break;
    case 'crown': c.beginPath(); c.moveTo(-11, -45); c.lineTo(-13, -59); c.lineTo(-6, -52); c.lineTo(0, -62); c.lineTo(6, -52); c.lineTo(13, -59); c.lineTo(11, -45); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke(); oval(c, 0, -50, 2.4, 2.4, '#ff4f6d', 1); break;
    case 'helmet': c.globalAlpha = 0.45; oval(c, 0, -36, 21, 19, '#bfeaff'); c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -36, 21, 19, 0, 0, 7); c.stroke(); c.strokeStyle = col; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = '#ffffffcc'; c.lineWidth = 3; c.beginPath(); c.arc(-3, -37, 15, 3.5, 4.4); c.stroke(); break;
    case 'pirate': c.beginPath(); c.moveTo(-22, -42); c.quadraticCurveTo(-15, -52, -10, -54); c.quadraticCurveTo(0, -65, 10, -54); c.quadraticCurveTo(15, -52, 22, -42); c.quadraticCurveTo(0, -47, -22, -42); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke(); oval(c, 0, -52, 4, 3.6, '#fff'); oval(c, -1.5, -52, 1, 1.1, INK); oval(c, 1.5, -52, 1, 1.1, INK); break;
    case 'wizard': tri(c, -12, -46, 5, -75, 12, -46, col, 2.2); oval(c, 0, -45, 21, 5.5, col, 2.2); oval(c, 1, -57, 2.4, 2.4, '#ffe14d'); oval(c, -4, -51, 1.7, 1.7, '#ffe14d'); break;
    case 'halo': c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.ellipse(0, -57 + Math.sin(t * 3), 12, 4, 0, 0, 7); c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); break;
  }
}

const SKINS = ['#ffe0c2', '#ffd3ad', '#eab98d', '#b97f57'];
const HAIRS = ['#4b2e2a', '#8c5230', '#e6a93a', '#2f2b3d', '#d9576b', '#6a5acd'];
const SHIRTS = ['#ff6b6b', '#4db6ff', '#ffc93c', '#5fd08a', '#b487ff', '#ff9a4d', '#38c6c0', '#ff8fc0'];
export function customerLook(seed: number, vip: boolean, space: boolean): Look {
  const sp = (space && seed % 3 === 0 ? 'alien' : (['human', 'human', 'cat', 'bear', 'bunny', 'dog', 'frog', 'panda'] as Species[])[seed % 8]) as Species;
  const p = <T,>(a: T[], k: number) => a[Math.floor(seed / k) % a.length];
  const skin = {
    human: p(SKINS, 9), cat: p(['#ffb65c', '#c9ccd6', '#fff1df'], 9), bear: p(['#b57b4a', '#d9a066'], 9), bunny: p(['#fff', '#ffdbe4'], 9).padEnd(7, 'f'),
    dog: p(['#f1d0a0', '#fff3e0', '#c99566'], 9), frog: '#86d15a', panda: '#ffffff', alien: '#8df0a8',
  }[sp];
  return { sp, skin, hair: p(HAIRS, 11), shirt: vip ? '#8b3fd9' : p(SHIRTS, 13), style: Math.floor(seed / 17) % 4, crown: vip, shades: vip && sp !== 'frog' };
}
export function staffLook(id: number, accent: string): Look {
  const sp: Species[] = ['human', 'cat', 'bear', 'bunny', 'dog', 'human', 'panda'];
  const s = sp[(id - 1) % sp.length];
  return {
    sp: s, skin: { human: '#ffd3ad', cat: '#c9ccd6', bear: '#c08a57', bunny: '#ffffff', dog: '#f1d0a0', panda: '#ffffff', frog: '#86d15a', alien: '#8df0a8' }[s],
    hair: HAIRS[id % 6], shirt: accent, style: id % 4, apron: '#ffffff', hat: s === 'human' ? { shape: 'cap', color: accent } : null,
  };
}

const faces = new Map<string, string>();
/** 図鑑用の似顔絵 */
export function lookURL(key: string, L: Look): string {
  if (!faces.has(key)) { const cv = document.createElement('canvas'); cv.width = cv.height = 160; chibi(cv.getContext('2d')!, 80, 150, L, { walk: 0, moving: false, face: 1, back: false, t: 1, scale: 2 }); faces.set(key, cv.toDataURL()); }
  return faces.get(key)!;
}
