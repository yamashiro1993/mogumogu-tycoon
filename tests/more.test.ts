import { describe, expect, test } from 'vitest';
import { CHALLENGES, ITEM_BY_ID, ITEMS, LOGIN, MASTERY, SETS, STAGES } from '../src/data';
import { Game, type ChallengeResult } from '../src/game';
import { newState, sanitize } from '../src/state';
import { rng } from './bot';

const run = (g: Game, sec: number) => { for (let i = 0; i < sec * 20; i++) g.step(0.05); };

test('全10店舗、桁は店舗ごとに上がり、2周目は最後の店より大きい', () => {
  expect(STAGES.length).toBe(10); for (let i = 1; i < 10; i++) expect(STAGES[i].scale).toBeGreaterThan(STAGES[i - 1].scale);
});
test('装備36種・セットは実在する装備で部位がそろう', () => {
  expect(ITEMS.length).toBe(36); expect(new Set(ITEMS.map((i) => i.id)).size).toBe(36);
  for (const s of SETS) expect(s.items.map((i) => ITEM_BY_ID.get(i)!.slot)).toEqual(['hat', 'outfit', 'tool']);
});
test('セット効果は2つ・3つで発動し、最強装備はセットも考慮する', () => {
  const g = new Game(newState()); g.s.items = { h11: 1, o11: 1, t11: 1, o2: 1 };
  g.equip('h11'); g.equip('o11'); const two = g.d.gear.profit; g.equip('t11'); expect(g.activeSets()[0]).toMatchObject({ n: 3 }); expect(g.d.gear.profit).toBeCloseTo(two + 0.4);
  g.s.equipped = { hat: null, outfit: 'o2', tool: null }; g.equipBest(); expect(g.s.equipped).toEqual({ hat: 'h11', outfit: 'o11', tool: 't11' });
});
test('料理図鑑は節目で★・ジェム・価格が増え、転生後も残る', () => {
  const g = new Game(newState(), rng(2)), p = g.priceAt(0, 1); g.s.mastery['lemonade:0'] = 29; run(g, 40);
  expect(g.stars(0)).toBe(1); expect(g.s.gems).toBe(MASTERY.gems[0]); expect(g.priceAt(0, 1)).toBeCloseTo(p * 1.2 * 1.01 * (1 + g.d.gear.profit));
  const s = sanitize(JSON.parse(JSON.stringify(g.s))); expect(s.mastery['lemonade:0']).toBe(g.s.mastery['lemonade:0']); expect(s.stats.stars).toBe(1);
});
test('ログインボーナスは1日1回・7日で一周', () => {
  const g = new Game(newState()); for (let i = 0; i < 8; i++) { expect(g.claimLogin('d' + i)).toEqual(LOGIN[i % 7]); expect(g.claimLogin('d' + i)).toBeNull(); }
});

describe('チャレンジ営業', () => {
  const start = (id: string) => {
    const s = newState(); s.best = 9; s.money = 777; s.gems = 5; s.items = { h7: 5 }; s.equipped.hat = 'h7'; s.pets = { cat: 1 }; s.pet = 'cat';
    const g = new Game(s, rng(3)); let r: ChallengeResult | null = null; g.on((e) => { if (e.type === 'chalEnd') r = e.result; });
    expect(g.startChallenge(CHALLENGES.find((c) => c.id === id)!)).toBe(true); return { g, s, res: () => r };
  };
  test('本店のデータは守られ、終了後に戻る。装備や相棒は効かない', () => {
    const { g, s, res } = start('c1'); expect(g.persist).toBe(s); expect(g.d.gear.profit).toBe(0); expect(g.pet).toBeNull();
    expect(g.prestige()).toBe(0); expect(g.relocate()).toBe(false); expect(g.loginReady('x')).toBe(false); expect(g.rollDaily('x')).toBe(false);
    run(g, 60); expect(s.money).toBe(777); expect(s.stats.served).toBe(0); run(g, 61);
    expect(g.chal).toBeNull(); expect(g.s).toBe(s); expect(s.money).toBeGreaterThan(777); expect(s.pet).toBe('cat'); expect(Object.keys(s.mastery)).toEqual([]); expect(res()).not.toBeNull();
  });
  test('★の報酬は新しくとった分だけ', () => {
    const { g, s, res } = start('c1'); g.s.stats.served = 24; g.chal!.left = 0.01; g.step(0.05); g.step(0.05);
    expect(res()!.stars).toBe(2); expect(s.gems).toBe(45); expect(s.stats.chalStars).toBe(2);
    g.startChallenge(CHALLENGES[0]); g.s.stats.served = 99; g.chal!.left = 0; g.step(0.05); expect(s.gems).toBe(45); expect(s.boxes.gold).toBe(1); expect(s.stats.chalStars).toBe(3);
  });
  test('途中でやめると記録なし・未到達は選べない・禁止ルールが効く', () => {
    const { g, s } = start('c8'); g.s.money = 1e300; expect(g.buyUpgrade(g.upgrades[0].id)).toBe(false); g.endChallenge(false); expect(s.chal).toEqual({});
    expect(new Game(newState()).startChallenge(CHALLENGES[0])).toBe(false);
    const w = start('c6').g; w.s.money = 1e300; expect(w.buyUpgrade('staff_0')).toBe(false); expect(w.buyUpgrade('move_0')).toBe(true);
  });
});

test('7店舗時代の2周目セーブは同じ店のまま新しい番号へ移る', () => {
  const o = { v: 1, stage: 8, levels: [20, 10, 0, 0], money: 1e15 }; const s = sanitize(o);
  expect(s.stage).toBe(11); expect(s.levels).toEqual([20, 10, 0, 0]); expect(s.money).toBeCloseTo(2e21, -10);
  const again = sanitize(JSON.parse(JSON.stringify(s))); expect(again.stage).toBe(11); expect(sanitize({ v: 1, stage: 6 }).stage).toBe(6);
});
