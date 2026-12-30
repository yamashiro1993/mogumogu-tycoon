import { Game } from '../src/game';

export function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** 人間っぽい自動プレイ: 1秒に1回、いちばん安い買い物をする */
export function botBuy(g: Game) {
  for (let n = 0; n < 25; n++) {
    const opts: [number, () => boolean][] = [];
    g.s.levels.forEach((_, k) => { const q = g.quote(k, 1); if (q.n) opts.push([q.cost * (g.s.levels[k] ? 1 : 0.4), () => g.buyStation(k, 1)]); });
    for (const u of g.upgrades) if (!g.s.upgrades.includes(u.id)) opts.push([u.cost * 0.6, () => g.buyUpgrade(u.id)]);
    opts.sort((a, b) => a[0] - b[0]);
    if (!opts.length || !opts[0][1]()) return;
  }
}

export const stall = { max: 0 };
export function playStage(g: Game, active: boolean, maxSec = 6 * 3600) {
  let t = 0, last = 0;
  stall.max = 0;
  while (!g.complete && t < maxSec) {
    for (let i = 0; i < 20; i++) g.step(0.05);
    t++;
    const m = g.s.stats.levels + g.s.upgrades.length;
    botBuy(g);
    if (g.s.stats.levels + g.s.upgrades.length > m) { stall.max = Math.max(stall.max, t - last); last = t; }
    if (active) {
      g.startFever();
      if (g.fly && g.fly.t > 4) g.catchFly();
      if (g.claimFreeBox()) g.openBox('wood');
    }
  }
  return t;
}
