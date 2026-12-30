// 開発用: TUNE=1 npx vitest run tests/tune.test.ts で、目標クリア時間に合う成長率を探す
import { test } from 'vitest';
import { CHALLENGES, STAGES, upgradeCache } from '../src/data';
import { Game } from '../src/game';
import { newState } from '../src/state';
import { botBuy, playStage, rng } from './bot';

const MIN = [4, 8, 13, 21, 30, 38, 46, 55, 65, 78];
test.runIf(process.env.TUNE)('tune', () => {
  let s = newState();
  const next = (game: Game) => {
    game.relocate();
    for (const k of ['wood', 'silver', 'gold'] as const) while (game.openBox(k));
    for (const x of ['served', 'levels', 'vips', 'flies', 'fevers', 'boxes', 'items', 'clears'] as const) while (game.claimGoal(x));
    while (game.buyBox('silver')) game.openBox('silver');
    game.equipBest(); s = game.s;
  };
  STAGES.forEach((def, i) => {
    if (i < 2) { const game = new Game(structuredClone(s), rng(3)); playStage(game, true); next(game); return; } // 既存店舗は調整済み
    let lo = 1.02, hi = 1.6;
    const run = (g: number, seed: number) => {
      def.growth = g; upgradeCache.clear();
      const game = new Game(structuredClone(s), rng(seed));
      return { game, t: playStage(game, true, MIN[i] * 60 * 3) };
    };
    for (let n = 0; n < 9; n++) { const m = (lo + hi) / 2; if ((run(m, 1).t + run(m, 2).t + run(m, 5).t) / 3 > MIN[i] * 60) hi = m; else lo = m; }
    const { game, t } = run(Math.round(lo * 1000) / 1000, 3);
    console.log(def.id, def.growth, (t / 60).toFixed(1) + '分');
    next(game);
  });
}, 900000);

// チャレンジの基準値: 自動プレイの成績
test.runIf(process.env.TUNE)('challenge', () => {
  for (const c of CHALLENGES) {
    const v = [1, 2, 3].map((seed) => {
      const g = new Game(Object.assign(newState(), { best: 99 }), rng(seed)); let r = 0;
      g.on((e) => { if (e.type === 'chalEnd') r = e.result.score; });
      g.startChallenge(c);
      for (let i = 0; g.chal; i++) { g.step(0.05); if (g.chal && i % 20 === 0) { botBuy(g); g.startFever(); if (g.fly && g.fly.t > 1.5) g.catchFly(); } }
      return c.score === 'earned' ? r / STAGES[c.stage].scale : r;
    });
    console.log('CH', c.id, c.score, v.map((x) => Math.round(x)).join(' '));
  }
});
