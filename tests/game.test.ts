import { describe, expect, test } from 'vitest';
import { STAGES, upgradesFor } from '../src/data';
import { Game } from '../src/game';
import { fmt } from '../src/format';
import { newState, sanitize } from '../src/state';
import { rng } from './bot';

const run = (g: Game, sec: number) => { for (let i = 0; i < sec * 20; i++) g.step(0.05); };

describe('表記', () => {
  test('数値の省略', () => {
    expect([0, 999, 1200, 3.5e6, 4.8e9, 1.2e12, 999999, 1e15].map(fmt)).toEqual(['0', '999', '1.20K', '3.50M', '4.80B', '1.20T', '1.00M', '1.00aa']);
  });
});

describe('営業ループ', () => {
  test('最初から放置でも売上が入る', () => {
    const g = new Game(newState(), rng(1));
    run(g, 60);
    expect(g.s.stats.served).toBeGreaterThan(5);
    expect(g.s.money).toBeGreaterThan(10);
  });
  test('長時間動かしても客やキッチンが詰まらない（全ステージ・全改善）', () => {
    STAGES.forEach((_, i) => {
      const s = newState(); s.stage = i; const base = sanitize(s);
      base.levels = base.levels.map(() => 30); base.upgrades = upgradesFor(i).map((u) => u.id);
      const g = new Game(base, rng(i));
      run(g, 600);
      const before = g.s.stats.served; run(g, 60);
      expect(g.s.stats.served - before).toBeGreaterThan(15);
    });
  });
  test('理論収入が実測と大きくずれない', () => {
    for (const [stage, lv, ups] of [[0, 5, 0], [1, 30, 6], [3, 60, 20], [6, 100, 99]]) {
      const s = newState(); s.stage = stage; const b = sanitize(s);
      b.levels = b.levels.map(() => lv); b.upgrades = upgradesFor(stage).slice(0, ups).map((u) => u.id);
      const g = new Game(b, rng(3));
      run(g, 30); const m0 = g.s.money; run(g, 900);
      const ratio = g.income() / ((g.s.money - m0) / 900);
      console.log(stage, ratio.toFixed(2));
      expect(ratio).toBeGreaterThan(0.5); expect(ratio).toBeLessThan(1.3);
    }
  });
});

describe('購入', () => {
  test('まとめ買いの合計は1つずつ買った合計と一致', () => {
    const g = new Game(newState());
    let sum = 0; for (let l = 1; l <= 10; l++) sum += g.levelCost(0, l);
    expect(Math.abs(g.levelCost(0, 1, 10) - sum)).toBeLessThan(11);
  });
  test('MAXは所持金を超えず、目標レベルで止まる', () => {
    const g = new Game(newState());
    g.s.money = 1000; const q = g.quote(0, 'max');
    expect(q.cost).toBeLessThanOrEqual(1000); expect(g.levelCost(0, 1, q.n + 1)).toBeGreaterThan(1000);
    g.s.money = 1e12; g.buyStation(0, 'max'); expect(g.s.levels[0]).toBe(25);
    expect(g.buyStation(0, 'max')).toBe(false);
  });
  test('節目で価格が跳ね、調理が短くなる', () => {
    const g = new Game(newState());
    expect(g.priceAt(0, 10) / g.priceAt(0, 9)).toBeGreaterThan(2);
    expect(g.cookTime(0, 10)).toBeLessThan(g.cookTime(0, 9));
  });
  test('お金が足りない・購入済みの改善は買えない', () => {
    const g = new Game(newState()), u = g.upgrades[0];
    expect(g.buyUpgrade(u.id)).toBe(false);
    g.s.money = u.cost * 3; expect(g.buyUpgrade(u.id)).toBe(true); expect(g.buyUpgrade(u.id)).toBe(false);
  });
  test('改善IDはステージ内で重複しない', () => {
    STAGES.forEach((_, i) => { const ids = upgradesFor(i).map((u) => u.id); expect(new Set(ids).size).toBe(ids.length); });
  });
});

describe('進行・イベント', () => {
  test('移転で通貨と店はリセット、装備とジェムは継続', () => {
    const g = new Game(newState());
    expect(g.relocate()).toBe(false);
    g.s.money = 1e12; for (let k = 0; k < 3; k++) { g.buyStation(k, 'max'); g.buyStation(k, 'max'); }
    expect(g.complete).toBe(true); const gems = g.s.gems;
    expect(g.relocate()).toBe(true);
    expect(g.s).toMatchObject({ stage: 1, money: 0, gems: gems + 20, levels: [1, 0, 0, 0], upgrades: [] });
    expect(g.s.boxes.silver).toBe(1);
  });
  test('フィーバーは売値2倍・クールタイムあり', () => {
    const g = new Game(newState()), p = g.price(0);
    expect(g.startFever()).toBe(true); expect(g.price(0)).toBe(p * 2); expect(g.startFever()).toBe(false);
    run(g, 31); expect(g.price(0)).toBe(p); run(g, 151); expect(g.startFever()).toBe(true);
  });
  test('箱から装備が出て、効果が反映される', () => {
    const g = new Game(newState(), rng(5));
    g.s.boxes.gold = 200; while (g.openBox('gold'));
    expect(Object.values(g.s.items).every((l) => l <= 10)).toBe(true);
    const all = Object.values(g.d.gear).reduce((a, b) => a + b); expect(all).toBeGreaterThan(0);
  });
  test('オフライン収益は上限8時間・2倍受取', () => {
    const g = new Game(newState());
    g.offline(1e7); const p = g.s.pending!.money;
    expect(p).toBeCloseTo(g.income() * 8 * 3600 * 0.5, 3);
    expect(g.claimOffline(true)).toBe(0); g.s.gems = 20; expect(g.claimOffline(true)).toBeCloseTo(p * 2); expect(g.s.pending).toBeNull();
    g.offline(-5); expect(g.s.pending).toBeNull();
  });
});

test('壊れたセーブを読み込んでも遊べる', () => {
  for (const bad of [null, 5, {}, { money: NaN, stage: -3, levels: 'x', items: { zzz: 3, h1: 999 }, equipped: { hat: 'o1', outfit: 7 }, upgrades: ['nope'], pending: {} }]) {
    const s = sanitize(bad); const g = new Game(s); run(g, 5);
    expect(isFinite(g.s.money)).toBe(true); expect(s.levels.length).toBe(3);
  }
  const s = newState(); s.money = 123; s.items.h1 = 2; s.equipped.hat = 'h1';
  expect(sanitize(JSON.parse(JSON.stringify(s)))).toMatchObject({ money: 123, items: { h1: 2 }, equipped: { hat: 'h1' } });
});
