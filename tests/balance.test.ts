import { expect, test } from 'vitest';
import { STAGES } from '../src/data';
import { Game } from '../src/game';
import { newState } from '../src/state';
import { fmt, fmtTime } from '../src/format';
import { playStage, rng, stall } from './bot';

test('全ステージを自動プレイで通しクリアでき、所要時間が妥当', () => {
  const g = new Game(newState(), rng(7));
  const rows: string[] = [];
  let total = 0;
  for (let i = 0; i <= STAGES.length + 1; i++) {
    const name = g.info.def.name, t = playStage(g, true);
    total += t;
    rows.push(`${i + 1} ${name} ${fmtTime(t)} 収入/秒 ${fmt(g.income())} 最長待ち ${stall.max}秒 未購入改善 ${g.upgrades.length - g.s.upgrades.length}/${g.upgrades.length}`);
    expect(g.complete, name).toBe(true);
    if (i <= STAGES.length) {
      expect(t).toBeGreaterThan(90);
      g.relocate();
      for (const k of ['wood', 'silver', 'gold'] as const) while (g.openBox(k));
      for (const x of ['served', 'levels', 'vips', 'flies', 'fevers', 'boxes', 'items', 'clears'] as const) while (g.claimGoal(x));
      while (g.buyBox('silver')) g.openBox('silver');
      g.equipBest();
    }
  }
  console.log(rows.join('\n') + `\n合計 ${fmtTime(total)}`);
}, 600000);
