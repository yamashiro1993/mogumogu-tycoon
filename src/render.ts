import { CRITIC_WAIT, DECOR_BY_ID, type DecorSlot, heartsOf, ITEM_BY_ID, type StageDef } from './data';
import { fmt } from './format';
import { COUNTER_Y, type Customer, type FloorTip, type Game, spotOffset, type Station, type Worker, WORLD_H, WORLD_W } from './game';
import { drawPet } from './pets';
import { box, chibi, type Ctx, customerLook, drawIcon, INK, type Look, machine, oval, rr, shade, staffLook, text } from './art';

interface Part { x: number; y: number; vx: number; vy: number; g: number; t: number; life: number; size: number; color: string; kind: 'dot' | 'coin' | 'star' | 'fly' | 'heart' | 'rect' | 'ring'; rot: number; vr: number }
interface Float { x: number; y: number; t: number; s: string; color: string; size: number }

export type Hit = { kind: 'station'; k: number } | { kind: 'worker'; w: Worker } | { kind: 'fly' } | { kind: 'tip'; tip: FloorTip } | { kind: 'pet' } | { kind: 'thief' } | { kind: 'cust'; c: Customer } | null;

export class Renderer {
  c: Ctx; scale = 1; ox = 0; oy = 0; w = 0; h = 0; dpr = 1;
  selected = -1; hint = -1; shake = 0;
  private bg = document.createElement('canvas'); private bgKey = '';
  private parts: Part[] = []; private floats: Float[] = []; private ambientT = 0; private looks = new Map<number, Look>();
  /** HUDの所持金の位置（コインが飛んでいく先）。ワールド座標で更新される */
  coinTarget = { x: 40, y: 20 };

  constructor(private cv: HTMLCanvasElement, private g: Game) { this.c = cv.getContext('2d')!; }

  resize() {
    const r = this.cv.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.w = r.width; this.h = r.height;
    this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
    const top = 34;
    this.scale = Math.min(this.w / WORLD_W, (this.h - top) / WORLD_H, 1.7);
    this.ox = (this.w - WORLD_W * this.scale) / 2; this.oy = top + (this.h - top - WORLD_H * this.scale) / 2;
    this.bgKey = '';
  }
  toScreen(x: number, y: number) { return { x: this.ox + x * this.scale, y: this.oy + y * this.scale }; }
  toWorld(x: number, y: number) { return { x: (x - this.ox) / this.scale, y: (y - this.oy) / this.scale }; }

  hit(sx: number, sy: number): Hit {
    const { x, y } = this.toWorld(sx, sy), g = this.g;
    if (g.fly && Math.hypot(g.fly.x - x, g.fly.y - y) < 42) return { kind: 'fly' };
    if (g.thief && Math.hypot(g.thief.x - x, g.thief.y - 16 - y) < 40) return { kind: 'thief' };
    for (const tip of g.tips) if (!tip.claimed && Math.hypot(tip.x - x, tip.y - y) < 22) return { kind: 'tip', tip };
    if (g.pet && Math.abs(g.pet.x - x) < 16 && y > g.pet.y - 34 && y < g.pet.y + 6) return { kind: 'pet' };
    for (const w of g.workers) if (Math.abs(w.x - x) < 15 && y > w.y - 48 && y < w.y + 6 && y > g.stations[0].y - 200) {
      const onSt = g.stations.some((s) => Math.abs(s.x - x) < 48 && y > s.y - 40 && y < s.y + 12);
      if (!onSt) return { kind: 'worker', w };
    }
    for (const s of g.stations) if (Math.abs(s.x - x) < 54 && y > s.y - 92 && y < s.y + 24) return { kind: 'station', k: s.k };
    for (const c of g.customers) if ((c.st === 'wait' || c.st === 'enter') && Math.abs(c.x - x) < 24 && y > c.y - 104 && y < c.y + 8) return { kind: 'cust', c };
    return null;
  }

  // ---------- エフェクト ----------
  float(x: number, y: number, s: string, color = '#fff', size = 17) { this.floats.push({ x, y, t: 0, s, color, size }); if (this.floats.length > 40) this.floats.shift(); }
  private add(p: Partial<Part> & { x: number; y: number }) {
    if (this.parts.length > 420) this.parts.shift();
    this.parts.push({ vx: 0, vy: 0, g: 0, t: 0, life: 1, size: 4, color: '#fff', kind: 'dot', rot: Math.random() * 6, vr: 0, ...p });
  }
  coins(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) this.add({ x, y, vx: (Math.random() - 0.5) * 130, vy: -110 - Math.random() * 120, g: 420, life: 0.85 + Math.random() * 0.3, size: 6.5, kind: 'fly', color: '#ffcc22' });
  }
  burst(x: number, y: number, n: number, colors: string[], kind: Part['kind'] = 'star', power = 160) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = power * (0.35 + Math.random() * 0.8); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 260, life: 0.6 + Math.random() * 0.6, size: 4 + Math.random() * 4, color: colors[i % colors.length], kind, vr: (Math.random() - 0.5) * 12 }); }
  }
  ring(x: number, y: number, color: string) { this.add({ x, y, life: 0.5, size: 62, color, kind: 'ring' }); }
  confetti() { for (let i = 0; i < 130; i++) this.add({ x: Math.random() * 560 - 70, y: -60 - Math.random() * 260, vx: (Math.random() - 0.5) * 60, vy: 130 + Math.random() * 130, g: 60, life: 3.2, size: 5 + Math.random() * 4, color: ['#ff5b6e', '#ffce3a', '#4dc3ff', '#6ddc7f', '#c17bff'][i % 5], kind: 'rect', vr: 6 }); }
  clear() { this.parts = []; this.floats = []; this.selected = -1; this.looks.clear(); }

  // ---------- 1フレーム ----------
  draw(dt: number) {
    const { c, g } = this, t = g.time, def = g.info.def;
    if (this.w < 2) return;
    this.drawBackground(def);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.bg, 0, 0);
    this.petJoy = Math.max(0, this.petJoy - dt);
    this.shake = Math.max(0, this.shake - dt * 3);
    const k = this.scale * this.dpr, sh = this.shake * 5;
    c.setTransform(k, 0, 0, k, (this.ox + (Math.random() - 0.5) * sh) * this.dpr, (this.oy + (Math.random() - 0.5) * sh) * this.dpr);

    this.ambient(def, dt);
    const list: { y: number; f: () => void }[] = [];
    for (const s of g.stations) list.push({ y: s.y + 8, f: () => this.station(s, def, t) });
    for (const w of g.workers) list.push({ y: w.y, f: () => this.worker(w, t) });
    if (g.pet) list.push({ y: g.pet.y + 0.5, f: () => this.pet(t) });
    list.push({ y: COUNTER_Y + 22, f: () => this.counter(def) });
    for (const p of g.customers) list.push({ y: p.y, f: () => this.customer(p, t) });
    if (g.thief) list.push({ y: g.thief.y, f: () => this.thief(t) });
    list.sort((a, b) => a.y - b.y);
    for (const e of list) e.f();
    for (const q of g.tips) this.tip(q, t);
    // 吹き出し・ゲージは必ず手前
    for (const p of g.customers) this.bubble(p, t);
    for (const s of g.stations) this.stationTag(s, t);
    for (const w of g.workers) this.gauge(w);
    this.particles(dt);
    if (g.fly) this.drawFly(g.fly.x, g.fly.y, t);
    for (const f of this.floats) {
      f.t += dt;
      const q = Math.min(1, f.t / 0.18), pop = q < 1 ? 0.4 + q * 0.9 : 1.3 - Math.min(0.3, (f.t - 0.18) * 2);
      const hop = Math.abs(Math.sin(Math.min(f.t * 5, Math.PI))) * 14;
      c.globalAlpha = Math.max(0, Math.min(1, (1.3 - f.t) * 3));
      text(c, f.s, f.x, f.y - f.t * 26 - hop, f.size * pop, f.color);
    }
    c.globalAlpha = 1;
    this.floats = this.floats.filter((f) => f.t < 1.3);
    if (g.s.fever > 0) this.feverGlow(t);
  }

  private feverGlow(t: number) {
    const { c } = this;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const pulse = 0.4 + Math.sin(t * 8) * 0.12;
    const gr = c.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.35, this.w / 2, this.h / 2, Math.hypot(this.w, this.h) / 2);
    gr.addColorStop(0, 'rgba(255,150,0,0)'); gr.addColorStop(1, `hsla(${(t * 120) % 360},100%,58%,${pulse})`);
    c.fillStyle = gr; c.fillRect(0, 0, this.w, this.h);
  }

  // ---------- 背景（サイズかステージが変わった時だけ描き直す） ----------
  private drawBackground(def: StageDef) {
    const key = `${this.cv.width}x${this.cv.height}:${this.g.s.stage}:${JSON.stringify(this.g.s.deco)}`;
    if (key === this.bgKey) return;
    this.bgKey = key;
    this.bg.width = this.cv.width; this.bg.height = this.cv.height;
    const c = this.bg.getContext('2d')!, k = this.scale * this.dpr, p = def.pal;
    c.setTransform(k, 0, 0, k, this.ox * this.dpr, this.oy * this.dpr);
    const L = -this.ox / this.scale - 2, R = (this.w - this.ox) / this.scale + 2, T = -this.oy / this.scale - 2, B = (this.h - this.oy) / this.scale + 2, W = R - L;
    const tiles = (y0: number, y1: number, s: number, a: string, b: string) => {
      c.fillStyle = a; c.fillRect(L, y0, W, y1 - y0); c.fillStyle = b;
      for (let y = y0, j = 0; y < y1; y += s, j++) for (let i = Math.floor((L - 210) / s); 210 + i * s < R; i++) if ((i + j) & 1) c.fillRect(210 + i * s, y, s, Math.min(s, y1 - y));
    };
    // 外
    c.fillStyle = p.outside; c.fillRect(L, 550, W, B - 550);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < W * (B - 550) / 1600; i++) {
      const x = L + rnd() * W, y = 565 + rnd() * (B - 565);
      if (def.ambient === 'star') oval(c, x, y, 1 + rnd() * 1.8, 1 + rnd() * 1.8, rnd() < 0.3 ? '#ffe9a8' : '#ffffffaa');
      else if (def.ambient === 'leaf') { c.strokeStyle = p.outside2; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 4, y - 5); c.lineTo(x, y); c.lineTo(x + 4, y - 5); c.stroke(); }
      else box(c, x, y, 16 + rnd() * 16, 8, 4, p.outside2, 0);
    }
    // 小道
    box(c, 92, 548, 236, B - 540, 0, p.path, 0);
    for (let y = 572; y < B; y += 34) for (let i = 0; i < 4; i++) box(c, 102 + i * 56 + ((y / 34) % 2 | 0) * 8, y, 42, 22, 8, shade(p.path, p.dark ? 0.1 : -0.06), 0);
    // 床
    const fl = this.deco('floor'), rug = this.deco('rug'), statue = this.deco('statue');
    tiles(100, COUNTER_Y, 30, fl?.colors[0] ?? p.floor, fl?.colors[1] ?? p.floor2);
    tiles(COUNTER_Y, 552, 35, p.hall, p.hall2);
    if (rug) this.rug(c, rug.id, rug.colors);
    c.fillStyle = '#00000018'; c.fillRect(L, 118, W, 14);
    box(c, L - 5, 548, W + 10, 12, 0, shade(p.counter, 0.12), 2); box(c, 140, 546, 140, 18, 6, p.accent, 2.2); text(c, 'WELCOME', 210, 555.5, 11, '#fff', null);
    // 壁
    c.fillStyle = p.wall; c.fillRect(L, T, W, 118 - T);
    c.fillStyle = p.wall2;
    for (let i = Math.floor(L / 40); i * 40 < R; i++) if (i & 1) c.fillRect(i * 40, T, 40, 118 - T);
    box(c, L - 5, 104, W + 10, 15, 0, p.trim, 2.2);
    this.wallDecor(c, def, L, R);
    // 小物
    if (statue) for (const x of [122, 298]) { oval(c, x, 610, 25, 8, '#00000030'); box(c, x - 21, 598, 42, 12, 5, '#e9e2d6', 2.4); drawIcon(c, statue.icon, x, 574, 50); }
    const props = def.props;
    for (let i = statue ? 2 : 0; i < 12; i++) {
      const sx = i % 2 ? 1 : -1, dx = 160 + Math.floor(i / 2) * 78;
      const x = 210 + sx * dx; if (x < L + 14 || x > R - 14) continue;
      const y = 612 + ((i * 37) % 50); oval(c, x, y + 20, 20, 6, '#00000025'); drawIcon(c, props[i % props.length], x, y, 48);
    }
    for (let y = 700; y < B; y += 66) for (const x of [45, 378]) { oval(c, x, y + 18, 17, 5, '#00000025'); drawIcon(c, props[(y / 66 | 0) % props.length], x, y, 42); }
    // 横に広い画面: 客席と植物
    for (const sx of [-1, 1]) for (let j = 0; j < 8; j++) {
      const x = 210 + sx * (275 + j * 118); if (x < L - 40 || x > R + 40) continue;
      this.table(c, x, 496, def, j);
      if (j % 2) this.shelf(c, x, 205, def); else { oval(c, x, 232, 24, 7, '#00000022'); drawIcon(c, props[0], x, 200, 62); }
      box(c, x - 42, 316, 84, 34, 6, p.counterTop, 2.4); box(c, x - 42, 340, 84, 22, [0, 0, 6, 6], p.counter, 2.4);
      const ds = def.dishes; drawIcon(c, ds[j % ds.length].icon, x - 20, 326, 28); drawIcon(c, ds[(j + 2) % ds.length].icon, x + 18, 326, 28);
    }
  }
  private deco(k: DecorSlot) { const id = this.g.s.deco[k]; return id ? DECOR_BY_ID.get(id)! : null; }
  private rug(c: Ctx, id: string, [a, b]: string[]) {
    if (id === 'r1') { box(c, 176, 446, 68, 104, 2, a, 2.4); for (const x of [181, 234]) box(c, x, 446, 5, 104, 0, b, 0); return; }
    box(c, 96, 494, 228, 48, id === 'r3' ? 5 : 24, a, 2.6); c.save(); rr(c, 97, 495, 226, 46, id === 'r3' ? 5 : 23); c.clip();
    c.strokeStyle = b; c.lineWidth = 3; rr(c, 103, 500, 214, 36, id === 'r3' ? 3 : 18); c.stroke();
    for (let i = 0; i < 9; i++) {
      const x = 122 + i * 22, y = 518;
      if (id === 'r2') { for (let q = 0; q < 5; q++) oval(c, x + Math.cos(q * 1.26) * 5, y + Math.sin(q * 1.26) * 5, 3.6, 3.6, i & 1 ? '#ff9ac0' : b); oval(c, x, y, 2.8, 2.8, '#ffc42e'); }
      else if (id === 'r3') { c.beginPath(); c.moveTo(x, y - 12); c.lineTo(x + 9, y); c.lineTo(x, y + 12); c.lineTo(x - 9, y); c.closePath(); c.fillStyle = i & 1 ? '#d3263a' : b; c.fill(); }
      else { oval(c, x, y + Math.sin(i * 2.3) * 11, 2.4, 2.4, i % 3 ? b : '#ffe14d'); oval(c, x + 9, y + Math.cos(i * 3.1) * 12, 1.3, 1.3, '#fff'); }
    }
    if (id === 'r4') { c.strokeStyle = '#c17bff'; c.lineWidth = 3; c.beginPath(); c.ellipse(210, 518, 60, 11, -0.12, 0, 7); c.stroke(); oval(c, 210, 518, 12, 12, '#ffb347'); }
    c.restore();
  }
  private table(c: Ctx, x: number, y: number, def: StageDef, j: number) {
    for (const k of [-1, 1]) { oval(c, x + k * 38, y + 14, 13, 5, '#00000022'); box(c, x + k * 38 - 11, y - 8, 22, 20, 7, def.pal.accent, 2.2); }
    oval(c, x, y + 20, 30, 8, '#00000022'); box(c, x - 5, y, 10, 20, 3, shade(def.pal.counter, -0.1), 2);
    oval(c, x, y - 2, 30, 15, def.pal.counterTop, 2.4); drawIcon(c, def.dishes[(j + 1) % def.dishes.length].icon, x, y - 10, 26);
  }
  private shelf(c: Ctx, x: number, y: number, def: StageDef) {
    box(c, x - 38, y - 52, 76, 84, 6, def.pal.counter, 2.4);
    for (let r = 0; r < 2; r++) { box(c, x - 32, y - 46 + r * 38, 64, 32, 3, shade(def.pal.counter, -0.25), 0); for (let i = 0; i < 3; i++) drawIcon(c, def.dishes[(i + r * 2) % def.dishes.length].icon, x - 20 + i * 20, y - 28 + r * 38, 19); }
  }
  private wallDecor(c: Ctx, def: StageDef, L: number, R: number) {
    const p = def.pal, sign = () => {
      if (this.w < 820 && innerWidth < 820 && this.oy + 52 * this.scale < 94) return; // 店名バーに隠れる小画面では省く
      box(c, 118, 52, 184, 40, 12, p.accent, 3); box(c, 123, 57, 174, 30, 8, shade(p.accent, 0.12), 0);
      const nm = def.name, sz = Math.min(18, 158 / nm.length); text(c, nm, 210, 73, sz, '#fff', INK, 'center', 0.16);
    };
    const each = (step: number, f: (x: number, i: number) => void) => { for (let i = 0; 210 + i * step - 60 < R; i++) { f(210 + i * step, i); if (i) f(210 - i * step, i); } };
    if (def.id === 'lemonade' || def.id === 'burger') {
      each(36, (x, i) => { c.beginPath(); c.moveTo(x - 18, 14); c.lineTo(x + 18, 14); c.lineTo(x + 18, 32); c.arc(x, 32, 18, 0, Math.PI); c.closePath(); c.fillStyle = i & 1 ? '#fff' : p.trim; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); });
      each(150, (x, i) => { if (i) drawIcon(c, def.emoji, x, 78, 34); });
    } else if (def.id === 'cafe') {
      each(135, (x, i) => { if (!i) return; box(c, x - 36, 28, 72, 58, [30, 30, 4, 4], '#bfe9ff', 3); oval(c, x - 12, 60, 14, 7, '#fff'); oval(c, x + 6, 52, 12, 7, '#fff'); box(c, x - 1.5, 28, 3, 58, 0, INK, 0); box(c, x - 40, 84, 80, 7, 2, '#fff1d6', 2); });
    } else if (def.id === 'ramen') {
      each(44, (x) => { box(c, x - 20, 8, 40, 38, [0, 0, 4, 4], '#d93a2b', 2); });
      ['ら', 'ー', 'め', 'ん'].forEach((s, i) => text(c, s, 144 + i * 44, 29, 21, '#fff', null));
      each(120, (x, i) => { if (!i) return; const g = c.createRadialGradient(x, 72, 4, x, 72, 46); g.addColorStop(0, '#ffca5caa'); g.addColorStop(1, '#ffca5c00'); c.fillStyle = g; c.fillRect(x - 50, 24, 100, 96); oval(c, x, 72, 15, 18, '#ff5a36', 2.4); box(c, x - 9, 51, 18, 5, 1, '#3a2222', 0); box(c, x - 9, 88, 18, 5, 1, '#3a2222', 0); });
    } else if (def.id === 'sushi') {
      each(132, (x, i) => { if (!i) return; oval(c, x, 60, 27, 27, '#e2b64a', 2.4); c.strokeStyle = '#fff3cf'; c.lineWidth = 3; for (const r of [8, 15, 22]) { c.beginPath(); c.arc(x, 72, r, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } });
      each(66, (x, i) => { if (i & 1) { box(c, x - 2, 6, 4, 96, 0, '#e2b64a', 0); } });
    } else if (def.id === 'sweets') {
      each(30, (x, i) => { box(c, x - 15, -90, 30, 104 + (i % 3) * 9, [0, 0, 15, 15], i % 2 ? '#fff' : '#fff0b8', 2.2); });
      each(130, (x, i) => { if (i) drawIcon(c, def.props[i % 2], x, 70, 48); });
    } else if (def.id === 'matsuri') {
      each(110, (x, i) => { for (const [dx, col, r] of [[0, '#ff6b8a', 20], [50, '#ffd84a', 14]] as const) { c.strokeStyle = i & 1 ? '#8fe0ff' : col; c.lineWidth = 2.6; c.lineCap = 'round'; for (let q = 0; q < 12; q++) { const u = (q * Math.PI) / 6; c.beginPath(); c.moveTo(x + dx + Math.cos(u) * r * 0.4, 38 + Math.sin(u) * r * 0.4); c.lineTo(x + dx + Math.cos(u) * r, 38 + Math.sin(u) * r); c.stroke(); } } });
      each(46, (x, i) => { oval(c, x, 88, 11, 13, i & 1 ? '#fff3d0' : '#ff5a36', 2); box(c, x - 6, 73, 12, 4, 1, '#3a2222', 0); });
    } else if (def.id === 'sea') {
      each(118, (x, i) => { if (!i) return; oval(c, x, 60, 34, 30, '#ffd98a', 2.6); oval(c, x, 60, 27, 23, '#083a5e', 2); drawIcon(c, ['🐠', '🐟', '🐢', '🐬'][i % 4], x, 61, 32); });
      each(40, (x, i) => { c.strokeStyle = i & 1 ? '#3fd08a' : '#27a873'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 104); c.quadraticCurveTo(x - 9, 92, x, 82 - (i % 3) * 5); c.stroke(); });
    } else if (def.id === 'castle') {
      each(124, (x, i) => { if (!i) return; box(c, x - 20, 24, 40, 68, [20, 20, 3, 3], '#ffcf5a', 3); for (const [q, col] of [[0, '#ff6b8a'], [1, '#6bd3ff'], [2, '#8be08b'], [3, '#c17bff']] as const) box(c, x - 16 + (q % 2) * 17, 42 + Math.floor(q / 2) * 23, 15, 21, 3, col, 1.5); });
      each(124, (x) => { for (const k of [62]) { box(c, x + k - 13, 10, 26, 62, [0, 0, 13, 13], '#a8233f', 2.2); drawIcon(c, '👑', x + k, 42, 19); } });
    } else {
      each(128, (x, i) => { if (!i) return; oval(c, x, 60, 33, 33, '#c7cbe8', 2.6); oval(c, x, 60, 26, 26, '#120d33', 2); for (let q = 0; q < 9; q++) oval(c, x + Math.sin(q * 5.1) * 19, 60 + Math.cos(q * 3.3) * 19, 1.3, 1.3, '#fff'); oval(c, x + 7, 66, 8, 8, i & 1 ? '#ff9f6b' : '#6bd3ff', 1.4); });
      each(64, (x) => box(c, x - 14, 10, 28, 5, 2.5, '#5ff2ff', 0));
    }
    sign();
  }

  private counter(def: StageDef) {
    const c = this.c, p = def.pal, L = -this.ox / this.scale - 5, W = this.w / this.scale + 10, y = COUNTER_Y;
    c.fillStyle = '#00000022'; c.fillRect(L, y + 24, W, 8);
    box(c, L, y - 2, W, 28, 0, p.counter, 2.4);
    c.fillStyle = shade(p.counter, 0.18); for (let x = Math.floor(L / 28) * 28; x < L + W; x += 28) c.fillRect(x + 6, y + 6, 16, 13);
    box(c, L, y - 18, W, 18, 0, p.counterTop, 2.4); c.fillStyle = '#ffffff66'; c.fillRect(L, y - 15, W, 3);
    const g = this.deco('garland'), top = this.deco('counter'), t = this.g.time;
    if (g) for (let x = Math.floor(L / 60) * 60; x < L + W; x += 60) {
      c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y + 2); c.quadraticCurveTo(x + 30, y + 18, x + 60, y + 2); c.stroke();
      for (let i = 0; i < 4; i++) {
        const u = (i + 0.5) / 4, px = x + u * 60, py = y + 2 + 32 * u * (1 - u) * 0.98, n = Math.floor(x / 60) * 4 + i, col = g.colors[((n % g.colors.length) + g.colors.length) % g.colors.length];
        if (g.id === 'g1') { c.beginPath(); c.moveTo(px - 6, py); c.lineTo(px + 6, py); c.lineTo(px, py + 13); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 1.4; c.stroke(); }
        else if (g.id === 'g2') { for (let q = 0; q < 5; q++) oval(c, px + Math.cos(q * 1.26) * 4, py + 4 + Math.sin(q * 1.26) * 4, 3, 3, col); oval(c, px, py + 4, 2.4, 2.4, '#ffb52e'); }
        else if (g.id === 'g3') { const on = Math.sin(t * 5 + n * 1.7) > -0.2; if (on) { c.globalAlpha = 0.35; oval(c, px, py + 5, 9, 9, col); c.globalAlpha = 1; } oval(c, px, py + 5, 4, 5, on ? col : '#8a8090', 1.3); }
        else drawIcon(c, '⭐', px, py + 5, 14, Math.sin(t * 2 + n) * 0.3);
      }
    }
    if (top) for (const x of [16, 404]) { oval(c, x, y - 8, 13, 4, '#00000030'); drawIcon(c, top.icon, x, y - 24, 34, top.id === 'c3' ? t * 0.6 : 0); }
  }

  // ---------- ステーション ----------
  private station(s: Station, def: StageDef, t: number) {
    const c = this.c, lv = this.g.s.levels[s.k], d = def.dishes[s.k], p = def.pal;
    const x = s.x, y = s.y, b = 1 + Math.sin(s.bump * Math.PI) * 0.12;
    oval(c, x, y + 11, 54, 9, '#00000028');
    if (lv === 0) {
      c.setLineDash([7, 5]); rr(c, x - 46, y - 32, 92, 42, 8); c.fillStyle = p.dark ? '#ffffff2e' : '#ffffff80'; c.fill(); c.strokeStyle = p.dark ? '#ffffffaa' : INK; c.lineWidth = 2.2; c.stroke(); c.setLineDash([]);
      c.globalAlpha = 0.45; drawIcon(c, d.icon, x, y - 14, 34); c.globalAlpha = 1; return;
    }
    const tier = this.g.milestone(lv).tier;
    c.save(); c.translate(x, y + 10); c.scale(b, 2 - b); c.translate(-x, -y - 10);
    // 節目ごとに豪華になる台
    const top = [p.counterTop, '#ffe6b3', '#eef4fb', '#ffe27a', '#ffc7b0', '#c9f5ff', '#efd2ff', '#fffbe0', '#ffe0f0', '#ffffff'][tier];
    const front = [p.counter, '#c4703a', '#8fa3ba', '#e0a100', '#e04f3c', '#28a8d6', '#9a4fe0', '#ffb300', '#ff5fa8', '#3f4bd8'][tier];
    if (tier >= 5) { const g = c.createRadialGradient(x, y - 20, 10, x, y - 20, 78); g.addColorStop(0, `hsla(${(t * 60) % 360},100%,70%,.75)`); g.addColorStop(1, 'hsla(0,0%,100%,0)'); c.fillStyle = g; c.fillRect(x - 80, y - 98, 160, 130); }
    if (tier >= 3) { // 屋根
      for (const k of [-1, 1]) box(c, x + k * 45 - 2.5, y - 66, 5, 44, 1, front, 1.6);
    }
    box(c, x - 48, y - 14, 96, 25, [0, 0, 7, 7], front, 2.4);
    if (tier >= 1) { c.save(); rr(c, x - 46, y - 13, 92, 11, 0); c.clip(); for (let i = 0; i < 9; i++) { oval(c, x - 44 + i * 11, y - 13, 5.5, 8, i & 1 ? '#fff' : ['', '#ff7a59', '#4db6ff', '#ff5b6e', '#ffd23f', '#ff7ae0', '#5ff2c0', '#ff5b6e', '#8fe0ff', '#ffd23f'][tier]); } c.restore(); }
    if (tier >= 2) for (const k of [-1, 1]) oval(c, x + k * 38, y + 3, 3.6, 3.6, '#ffe27a', 1.5);
    box(c, x - 50, y - 34, 100, 22, 6, top, 2.4); c.fillStyle = '#ffffff70'; c.fillRect(x - 44, y - 31, 88, 3);
    const n = s.spots.length;
    for (let i = 0; i < n; i++) { const w = s.spots[i], on = !!w && w.st === 'cooking'; machine(c, d.machine, x + spotOffset(i, n), y - 16, t + i, on, tier, d.color); if (on && Math.random() < 0.12) this.add({ x: x + spotOffset(i, n), y: y - 48, vy: -26, vx: (Math.random() - 0.5) * 12, life: 0.9, size: 5, color: '#ffffff99' }); }
    if (tier >= 3) {
      for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(x - 52.5 + i * 15, y - 76); c.lineTo(x - 37.5 + i * 15, y - 76); c.lineTo(x - 37.5 + i * 15, y - 65); c.arc(x - 45 + i * 15, y - 65, 7.5, 0, Math.PI); c.closePath(); c.fillStyle = i & 1 ? '#fff' : tier >= 6 ? `hsl(${(i * 50 + t * 80) % 360},90%,65%)` : front; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); }
    }
    if (tier >= 4) for (let i = 0; i < 5; i++) oval(c, x - 40 + i * 20, y - 78, 3, 3, (Math.floor(t * 3) + i) % 2 ? '#fff6a8' : '#ff8a3d', 1.4);
    c.restore();
    if (tier >= 4 && Math.random() < 0.05) this.add({ x: x + (Math.random() - 0.5) * 100, y: y - 60 * Math.random(), life: 0.6, size: 5, color: '#fff6b0', kind: 'star', vr: 3 });
  }

  private stationTag(s: Station, t: number) {
    if (this.g.ev?.kind === 'sale' && this.g.ev.k === s.k) { const k = 1 + Math.sin(t * 8) * 0.06; box(this.c, s.x - 33 * k, s.y - 40, 66 * k, 18, 9, '#ff3d57', 2.2); text(this.c, 'SALE 5倍', s.x, s.y - 30.5, 11 * k, '#fff', null); }
    const c = this.c, g = this.g, lv = g.s.levels[s.k], q = g.quote(s.k, 1), x = s.x, y = s.y, def = g.info.def;
    if (this.selected === s.k) { c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.setLineDash([10, 7]); c.lineDashOffset = -t * 26; rr(c, x - 56, y - 42, 112, 58, 12); c.stroke(); c.setLineDash([]); }
    if (lv === 0) {
      const reach = s.k === 0 || g.s.levels[s.k - 1] > 0;
      box(c, x - 36, y - 4, 72, 21, 10.5, q.ok ? '#43c552' : reach ? '#6e6474' : '#8b8391', 2.4);
      text(c, (q.ok ? '' : '🔒') + fmt(q.cost), x, y + 7, 13, '#fff', null);
      if (q.ok) this.arrow(x, y - 48 + Math.sin(t * 7) * 4, '#43c552');
    } else {
      // 料理人に隠れないよう、名札は台の上に出す
      const max = lv >= def.target, ty = y - (g.milestone(lv).tier >= 3 ? 86 : 60);
      box(c, x - 26, ty - 9, 58, 18, 9, max ? '#ffb300' : '#fff', 2.2); text(c, max ? 'MAX' : 'Lv.' + lv, x + 5, ty + 0.5, 11.5, max ? '#fff' : INK, max ? INK : null, 'center', 0.18);
      drawIcon(c, def.dishes[s.k].icon, x - 28, ty, 25);
      if (max) drawIcon(c, '👑', x, ty - 17 + Math.sin(t * 3) * 1.5, 19);
      if (q.ok) this.arrow(x + 40, ty + Math.sin(t * 7 + s.k) * 2.5, '#43c552', 0.8);
    }
    if (this.hint === s.k) { const o = Math.abs(Math.sin(t * 5)) * 10; drawIcon(c, '👇', x, y - 92 - o, 42); }
  }
  private arrow(x: number, y: number, col: string, s = 1) {
    const c = this.c; c.beginPath(); c.moveTo(x, y - 12 * s); c.lineTo(x + 12 * s, y + 1 * s); c.lineTo(x + 5 * s, y + 1 * s); c.lineTo(x + 5 * s, y + 11 * s); c.lineTo(x - 5 * s, y + 11 * s); c.lineTo(x - 5 * s, y + 1 * s); c.lineTo(x - 12 * s, y + 1 * s); c.closePath();
    c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 6 * s; c.stroke(); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  }

  // ---------- 人 ----------
  playerLook(): Look {
    const e = this.g.s.equipped, h = e.hat ? ITEM_BY_ID.get(e.hat)! : null, o = e.outfit ? ITEM_BY_ID.get(e.outfit)! : null;
    return { sp: 'human', skin: '#ffe0c2', hair: '#8c5230', style: 3, shirt: o?.color ?? '#ff5b6e', stripes: o?.id === 'o2', apron: o && o.id !== 'o1' ? undefined : '#fff', hat: h ? { shape: h.shape!, color: h.color } : { shape: 'chef', color: '#ffffff' } };
  }
  private worker(w: Worker, t: number) {
    const c = this.c, look = w.id === 0 ? this.playerLook() : staffLook(w.id, this.g.info.def.pal.accent);
    if (w.boost > 0) { c.globalAlpha = 0.35; oval(c, w.x, w.y, 22, 8, '#ffe14d'); c.globalAlpha = 1; if (Math.random() < 0.3) this.add({ x: w.x, y: w.y - 20, vx: -w.face * 40, life: 0.35, size: 5, color: '#ffe14d', kind: 'star' }); }
    if (w.id === 0) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.ellipse(w.x, w.y, 17, 6.5, 0, 0, 7); c.stroke(); c.strokeStyle = '#ff5b6e'; c.lineWidth = 1.6; c.stroke(); }
    chibi(c, w.x, w.y, look, { walk: w.walk, moving: w.moving, face: w.face, back: w.back, t: t + w.id, arms: w.carry >= 0 ? 'up' : w.st === 'cooking' ? 'cook' : null });
    if (w.carry >= 0) { const by = w.y - 62 + (w.moving ? Math.abs(Math.sin(w.walk * 0.17)) * -2 : 0); oval(c, w.x, by + 9, 15, 4, '#fff', 1.8); drawIcon(c, this.g.info.def.dishes[w.carry].icon, w.x, by - 3, 26); }
  }
  petJoy = 0;
  private pet(t: number) {
    const c = this.c, p = this.g.pet!;
    drawPet(c, p.id, p.x, p.y, { walk: p.walk, moving: p.moving, face: p.face, t, happy: this.petJoy > 0 || p.st === 'ordering' });
    if (p.carry > 0) { oval(c, p.x, p.y - 38, 9, 9, '#ffcc22', 2, '#a86a00'); oval(c, p.x, p.y - 38, 4, 4, '#ffe680'); }
    if (p.st === 'ordering') drawIcon(c, '📝', p.x, p.y - 42, 17);
  }
  private tip(q: FloorTip, t: number) {
    const c = this.c, a = q.t > 21 ? 0.5 + Math.sin(t * 14) * 0.4 : 1, pop = Math.min(1, q.t * 5), y = q.y - Math.abs(Math.sin(t * 4 + q.x)) * 3;
    c.globalAlpha = a; for (const [dx, dy] of [[-6, 2], [6, 2], [0, -3]]) { oval(c, q.x + dx * pop, y + dy * pop, 6.5 * pop, 6.5 * pop, '#ffcc22', 1.8, '#a86a00'); oval(c, q.x + dx * pop, y + dy * pop, 2.8 * pop, 2.8 * pop, '#ffe680'); }
    c.globalAlpha = 1;
  }
  private gauge(w: Worker) {
    if (w.st !== 'cooking' && w.st !== 'ordering') return;
    const c = this.c, q = Math.min(1, w.t / w.dur), cook = w.st === 'cooking', x = w.x, y = w.y - 64;
    oval(c, x, y, 13, 13, '#fff', 2.4);
    c.beginPath(); c.moveTo(x, y); c.arc(x, y, 10.5, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); c.closePath(); c.fillStyle = cook ? '#ffa41c' : '#4db6ff'; c.fill();
    if (cook) drawIcon(c, this.g.info.def.dishes[w.cust!.dish].icon, x, y, 15); else drawIcon(c, '📝', x, y, 13);
  }
  private customer(p: Customer, t: number) {
    const c = this.c; let look = this.looks.get(p.id);
    if (!look) { look = p.guest ? { ...p.guest.look } : customerLook(p.look, p.vip, this.g.info.def.id === 'space'); if (p.critic > 0) look = { sp: 'human', skin: '#ffe0c2', hair: '#d9d9e0', shirt: '#30303c', style: 0, shades: true, hat: { shape: 'beret', color: '#5b1f2e' } }; this.looks.set(p.id, look); if (this.looks.size > 80) this.looks.delete(this.looks.keys().next().value!); }
    c.globalAlpha = Math.max(0, Math.min(1, (765 - p.y) / 40));
    if (p.vip || p.guest || p.critic > 0) { const col = p.vip ? '#ffe14d' : p.guest ? '#ff9ac8' : '#9b8cff', g = c.createRadialGradient(p.x, p.y - 22, 4, p.x, p.y - 22, 42); g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(p.x - 44, p.y - 66, 88, 88); }
    const leaving = p.st === 'leave';
    chibi(c, p.x, p.y, look, { walk: p.walk, moving: p.path.length > 0, face: p.face, back: p.st !== 'leave' && p.y > 485, t: t + p.id, happy: leaving, arms: leaving ? 'up' : null });
    if (leaving) drawIcon(c, this.g.info.def.dishes[p.dish].icon, p.x, p.y - 62, 22);
    c.globalAlpha = 1;
  }
  private bubble(p: Customer, t: number) {
    if (p.st !== 'wait' && p.st !== 'ordered') { if (p.happy > 0.2) drawIcon(this.c, p.vip ? '😍' : '💗', p.x + 20, p.y - 50 - (1.6 - p.happy) * 18, 19); return; }
    const c = this.c, x = p.x, pop = p.st === 'wait' ? Math.min(1, p.t * 6) : 1, y = p.y - 70 + Math.sin(t * 3 + p.id) * 1.2, s = pop * (p.vip ? 1.15 : 1);
    c.save(); c.translate(x, y + 14); c.scale(s, s);
    const col = p.vip ? '#fff3b0' : '#fff', ring = p.st === 'ordered' ? '#43c552' : p.pri ? '#ff4f4f' : p.vip ? '#ff9500' : INK;
    c.beginPath(); c.roundRect(-17, -31, 34, 31, 11); c.fillStyle = col; c.strokeStyle = ring; c.lineWidth = 2.6; c.stroke(); c.fill();
    c.beginPath(); c.moveTo(-5, -1.5); c.lineTo(0, 6); c.lineTo(5, -1.5); c.fill(); c.stroke(); c.fillRect(-4, -4, 8, 3.5);
    drawIcon(c, this.g.info.def.dishes[p.dish].icon, 0, -16, 24);
    if (p.guest) { const n = heartsOf(this.g.s.friends[p.guest.id] ?? 0), w = 30; box(c, -w / 2, -43, w, 13, 6, '#ff6fae', 1.8); text(c, `♥${n}`, 0, -36, 9, '#fff', null); }
    if (p.critic > 0) { box(c, -21, -46, 42, 14, 7, '#6a4fd8', 1.8); text(c, '評論家', 0, -38.5, 9, '#fff', null); box(c, -20, 9, 40, 7, 3.5, '#fff', 1.6); box(c, -19, 10, 38 * Math.max(0, p.critic / CRITIC_WAIT), 5, 2.5, p.critic < 5 ? '#ef3340' : '#43c552', 0); }
    if (p.pri) text(c, '優先！', 0, p.critic > 0 || p.vip || p.guest ? -53 : -39, 10, '#fff36b');
    if (p.vip) { box(c, -14, -43, 28, 13, 6, '#ff9500', 1.8); text(c, 'VIP', 0, -36, 9, '#fff', null); }
    c.restore();
  }

  private thief(t: number) {
    const c = this.c, f = this.g.thief!, x = f.x, y = f.y;
    c.globalAlpha = Math.max(0, Math.min(1, Math.min(x + 25, 445 - x) / 30));
    chibi(c, x, y, { sp: 'cat', skin: '#4b4766', hair: '#fff', shirt: '#2f2b3d', style: 0, stripes: true, hat: { shape: 'band', color: '#6f9c5a' } }, { walk: f.t * 130, moving: true, face: f.dir, back: false, t });
    oval(c, x - f.dir * 13, y - 24, 12, 11, '#e6c48a', 2); text(c, '💰', x - f.dir * 13, y - 23, 11, '#fff', null);
    text(c, 'タップ！', x, y - 68 + Math.sin(t * 9) * 3, 14, '#ff8a8a'); c.globalAlpha = 1;
  }
  private drawFly(x: number, y: number, t: number) {
    const c = this.c, fl = Math.sin(t * 38) * 0.5;
    const g = c.createRadialGradient(x, y, 4, x, y, 46); g.addColorStop(0, '#fff3a0ee'); g.addColorStop(1, '#ffd30000'); c.fillStyle = g; c.fillRect(x - 48, y - 48, 96, 96);
    for (const k of [-1, 1]) { c.save(); c.translate(x + k * 5, y - 6); c.rotate(k * (0.7 + fl)); oval(c, k * 11, -4, 13, 7, '#ffffffd8', 2); c.restore(); }
    oval(c, x, y, 11, 13, '#ffcc22', 2.4); c.fillStyle = '#e09400'; c.fillRect(x - 9, y + 1, 18, 3); c.fillRect(x - 7, y + 7, 14, 2.6);
    for (const k of [-1, 1]) { oval(c, x + k * 5, y - 7, 4.4, 4.8, '#fff', 1.6); oval(c, x + k * 4, y - 6.5, 2, 2.3, '#2c1b1b'); }
    text(c, 'タップ！', x, y - 32 + Math.sin(t * 8) * 2, 13, '#fff36b');
    if (Math.random() < 0.35) this.add({ x: x + (Math.random() - 0.5) * 20, y, vy: 26, life: 0.7, size: 4.5, color: '#ffe14d', kind: 'star' });
  }

  // ---------- パーティクル ----------
  private ambient(def: StageDef, dt: number) {
    this.ambientT -= dt; if (this.ambientT > 0) return;
    this.ambientT = 0.5;
    const L = -this.ox / this.scale, W = this.w / this.scale, x = L + Math.random() * W;
    const a = def.ambient;
    if (a === 'leaf' || a === 'petal' || a === 'heart') this.add({ x, y: 120, vx: 14, vy: 34, life: 9, size: a === 'heart' ? 4 : 4.5, color: { leaf: '#ffe14dbb', petal: '#ffb7cfcc', heart: '#ffffffbb' }[a], kind: a === 'heart' ? 'heart' : 'rect', vr: 1.4 });
    else if (a === 'ember') this.add({ x, y: 560, vx: 5, vy: -30, life: 6, size: 2.2, color: '#ffbf5ccc' });
    else if (a === 'bubble') this.add({ x, y: 620, vx: 6, vy: -46, life: 11, size: 3 + Math.random() * 3, color: '#ffffff66' });
    else if (a === 'star') this.add({ x, y: 570 + Math.random() * 120, life: 1.4, size: 5, color: '#ffffffcc', kind: 'star', vr: 1 });
  }
  private particles(dt: number) {
    const c = this.c;
    for (const p of this.parts) {
      p.t += dt;
      if (p.kind === 'fly' && p.t > 0.38) { // コインがHUDへ吸い込まれる
        const q = Math.min(1, dt * (4 + p.t * 13)); p.x += (this.coinTarget.x - p.x) * q; p.y += (this.coinTarget.y - p.y) * q;
      } else { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      p.rot += p.vr * dt;
      const a = Math.max(0, Math.min(1, (p.life - p.t) * 4)); if (!a) continue;
      c.globalAlpha = a; c.fillStyle = p.color;
      if (p.kind === 'fly' || p.kind === 'coin') { const sq = Math.abs(Math.cos(p.t * 9 + p.rot)); oval(c, p.x, p.y, p.size * (0.35 + sq * 0.65), p.size, '#ffcc22', 1.8, '#a86a00'); }
      else if (p.kind === 'dot') { c.beginPath(); c.arc(p.x, p.y, p.size * (1 + p.t * 0.6), 0, 7); c.fill(); }
      else if (p.kind === 'ring') { c.strokeStyle = p.color; c.lineWidth = 7 * a; c.beginPath(); c.arc(p.x, p.y, p.size * Math.sqrt(p.t / p.life), 0, 7); c.stroke(); }
      else {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
        if (p.kind === 'rect') c.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        else if (p.kind === 'heart') { c.beginPath(); c.moveTo(0, p.size); c.bezierCurveTo(-p.size * 2, -p.size * 0.4, -p.size * 0.6, -p.size * 1.6, 0, -p.size * 0.4); c.bezierCurveTo(p.size * 0.6, -p.size * 1.6, p.size * 2, -p.size * 0.4, 0, p.size); c.fill(); }
        else { c.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? p.size * 0.45 : p.size, q = (i * Math.PI) / 5; c.lineTo(Math.sin(q) * r, -Math.cos(q) * r); } c.fill(); }
        c.restore();
      }
    }
    c.globalAlpha = 1;
    this.parts = this.parts.filter((p) => p.t < p.life);
  }

  /** 装備画面のアバター */
  avatar(cv: HTMLCanvasElement) {
    const c = cv.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    const tool = this.g.s.equipped.tool, t = performance.now() / 1000;
    chibi(c, cv.width / 2 - (tool ? 12 : 0), cv.height * 0.93, this.playerLook(), { walk: 0, moving: false, face: 1, back: false, t, scale: cv.height / 82 });
    if (this.g.s.pet) drawPet(c, this.g.s.pet, cv.width * 0.2, cv.height * 0.97, { walk: 0, moving: false, face: 1, t, scale: cv.height / 130 });
    if (tool) drawIcon(c, ITEM_BY_ID.get(tool)!.icon, cv.width * 0.83, cv.height * 0.66 + Math.sin(t * 3) * 3, cv.height * 0.28);
  }
}
