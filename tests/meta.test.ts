import { describe, expect, test } from 'vitest';
import { ACHIEVEMENTS, boxOdds, MISSIONS, PERKS, perkCost, PETS, STAGES, upgradesFor } from '../src/data';
import { Game } from '../src/game';
import { fmtTime } from '../src/format';
import { newState, sanitize, type State } from '../src/state';
import { playStage, rng } from './bot';

const run = (g: Game, sec: number) => { for (let i = 0; i < sec * 20; i++) g.step(0.05); };
const at = (stage: number, lv: number, ups = 0, more: Partial<State> = {}) => {
  const s = newState(); s.stage = stage; Object.assign(s, more); const b = sanitize(s);
  b.levels = b.levels.map(() => lv); b.upgrades = upgradesFor(stage).slice(0, ups).map((u) => u.id); return b;
};

describe('転生', () => {
  test('5店舗目をクリアするまではできない', () => {
    expect(new Game(at(3, 100)).canPrestige).toBe(false); expect(new Game(at(4, 99)).prestige()).toBe(0);
    expect(new Game(at(4, 100)).canPrestige).toBe(true); expect(new Game(at(5, 1)).canPrestige).toBe(true);
  });
  test('店はリセット、ジェム・装備・パーク・相棒は継続。先へ進むほど報酬が増える', () => {
    const g = new Game(at(4, 100, 10, { gems: 7, items: { h7: 2 }, vault: { seed: 2, profit: 1 }, pets: { cat: 3 }, pet: 'cat' }));
    expect(g.prestige()).toBe(200);
    expect(g.s).toMatchObject({ stage: 0, levels: [1, 0, 0], upgrades: [], gems: 207, items: { h7: 2 }, vault: { seed: 2, profit: 1 }, pets: { cat: 3 }, pet: 'cat', money: 480 });
    expect(g.s.stats.prestiges).toBe(1); expect(g.prestige()).toBe(0);
    expect(new Game(at(7, 1)).prestigeGems()).toBe(400);
  });
});

describe('永続パーク', () => {
  test('全パークが買えて効果が出る。上限と残高を守る', () => {
    const g = new Game(at(0, 5)); const before = { ...g.d, inc: g.income() };
    expect(g.buyPerk('profit')).toBe(false);
    g.s.gems = 1e6; for (const p of PERKS) { while (g.buyPerk(p.id)); expect(g.s.vault[p.id]).toBe(p.max); }
    expect(g.d.price).toBeCloseTo(before.price * 5); expect(g.d.vip).toBeGreaterThan(before.vip); expect(g.d.offlineCap).toBe(24 * 3600);
    expect(g.d.feverTime).toBe(before.feverTime + 30); expect(g.income()).toBeGreaterThan(before.inc * 5);
    g.offline(1e7); expect(g.s.pending!.money).toBeCloseTo(g.income() * 24 * 3600 * 0.5 * 3.5, 0);
  });
  test('幸運で高レア率が上がり、合計は常に100%', () => {
    for (const k of ['wood', 'silver', 'gold'] as const) for (const l of [0, 5, 10]) expect(boxOdds(k, l).reduce((a, b) => a + b)).toBeCloseTo(100);
    expect(boxOdds('gold', 10)[3]).toBeGreaterThan(boxOdds('gold', 0)[3]); expect(boxOdds('wood', 10)[3]).toBe(0);
  });
});

describe('実績・デイリー', () => {
  test('実績は15個以上、報酬は1回だけ', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(15); expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    const g = new Game(newState()); expect(g.claimAch('serve100')).toBeNull();
    g.s.stats.served = 100; g.s.stats.staff = 5; expect(g.claimAch('serve100')).toEqual({ gems: 10 }); expect(g.claimAch('serve100')).toBeNull(); expect(g.s.gems).toBe(10);
    g.claimAch('staff5'); expect(g.s.boxes.wood).toBe(2);
  });
  test('ミッションは4つ・種類は重複なし・当日分だけ数え、日付で切り替わる', () => {
    for (let i = 1; i < 60; i++) { const g = new Game(newState()); g.rollDaily('d' + i); const st = g.s.daily.ids.map((id) => MISSIONS.find((m) => m.id === id)!); expect(new Set(st.map((m) => m.stat)).size).toBe(4); expect(st.some((m) => m.pet)).toBe(false); }
    const g = new Game(newState()); for (const k in g.s.stats) g.s.stats[k as 'served'] = 500;
    g.rollDaily('2026-01-01'); const ids = g.s.daily.ids;
    expect(g.claimMission(ids[0])).toBe(0); expect(g.rollDaily('2026-01-01')).toBe(false);
    for (const k in g.s.stats) g.s.stats[k as 'served'] += 300;
    for (const id of ids) { expect(g.claimMission(id)).toBeGreaterThan(0); expect(g.claimMission(id)).toBe(0); }
    const b = g.s.boxes.silver; expect(g.claimDailyBonus()).toBe(true); expect(g.claimDailyBonus()).toBe(false); expect(g.s.boxes.silver).toBe(b + 1);
    expect(g.rollDaily('2026-01-02')).toBe(true); expect(g.mission(g.s.daily.ids[0]).have).toBe(0);
  });
});

describe('ペット', () => {
  test('入手・育成・付け替え', () => {
    const g = new Game(newState()); expect(g.buyPet('ham')).toBe(false); expect(g.buyPet('cat')).toBe(false);
    g.s.stats.clears = 1; expect(g.buyPet('ham')).toBe(true); expect(g.s.pet).toBe('ham'); expect(g.pet?.id).toBe('ham');
    g.s.gems = 1e5; for (const p of PETS) g.buyPet(p.id); while (g.trainPet('dragon')); expect(g.s.pets.dragon).toBe(10); expect(g.s.stats.pets).toBe(7);
    g.setPet(null); expect(g.pet).toBeNull();
  });
  test('全店舗で注文とチップ運びをし続け、客を詰まらせない・主人公から離れない', () => {
    STAGES.forEach((_, i) => {
      const mk = (pet: boolean) => { const g = new Game(at(i, 30, 12, pet ? { pets: { dog: 1 }, pet: 'dog' } : {}), rng(9)); run(g, 900); return g; };
      const a = mk(true), b = mk(false), ratio = a.s.stats.served / b.s.stats.served;
      console.log(STAGES[i].id, '提供数比', ratio.toFixed(2), '注文', a.s.stats.petOrders, 'チップ', a.s.stats.petTips, '収入比', (a.s.money / b.s.money).toFixed(2));
      expect(a.s.stats.petOrders).toBeGreaterThan(30); expect(a.s.stats.petTips).toBeGreaterThan(20); expect(ratio).toBeGreaterThan(0.95);
      const w = a.workers[0], p = a.pet!; if (p.st === 'follow' && !p.moving) expect(Math.hypot(w.x - p.x, w.y - p.y)).toBeLessThan(45);
    });
  });
  test('仕事中に外しても注文が宙に浮かない', () => {
    const g = new Game(at(1, 30, 0, { pets: { dog: 10, cat: 1 }, pet: 'dog' }), rng(4));
    for (let i = 0; i < 400; i++) { run(g, 0.7); g.setPet([null, 'dog', 'cat'][i % 3] as 'dog'); }
    g.setPet(null); expect(g.customers.every((c) => c.pet !== 'coming')).toBe(true);
    const n = g.s.stats.served; run(g, 60); expect(g.s.stats.served - n).toBeGreaterThan(5);
  });
});

test('前バージョンのセーブを引き継げる・壊れた追加データも直る', () => {
  const old = { v: 1, money: 5, gems: 40, stage: 2, levels: [9, 0, 0, 0, 0], upgrades: ['staff_0', 'move_0'], stats: { served: 321, clears: 2 }, items: { h1: 2 }, lastSeen: 1 };
  const s = sanitize(old); expect(s).toMatchObject({ gems: 40, stage: 2, vault: {}, pets: {}, pet: null, ach: [] });
  expect(s.stats).toMatchObject({ served: 321, staff: 1, upgrades: 2, prestiges: 0 });
  const g = new Game(sanitize({ ...old, ach: 'x', daily: { day: 'z', ids: ['bad'], base: 3 }, vault: { luck: 999, zz: 1 }, pets: { cat: -4, dog: 99 }, pet: 'cat' }));
  expect(g.s.pet).toBeNull(); expect(g.s.vault.luck).toBe(10); expect(g.s.pets).toEqual({ dog: 10 }); g.rollDaily('2026-01-01'); run(g, 5);
});

test('転生を重ねるほど周回が速くなる（自動プレイ）', () => {
  const g = new Game(newState(), rng(11)), times: number[] = [];
  const spend = () => {
    for (const k of ['wood', 'silver', 'gold'] as const) while (g.openBox(k));
    for (const a of ACHIEVEMENTS) g.claimAch(a.id);
    for (const k of ['served', 'levels', 'vips', 'flies', 'fevers', 'boxes', 'items', 'clears'] as const) while (g.claimGoal(k));
    g.buyPet('ham'); g.buyPet('cat');
    for (;;) { const x = PERKS.filter((p) => (g.s.vault[p.id] ?? 0) < p.max).sort((a, b) => perkCost(a, g.s.vault[a.id] ?? 0) - perkCost(b, g.s.vault[b.id] ?? 0))[0]; if (!x || !g.buyPerk(x.id)) break; }
    g.equipBest();
  };
  for (let r = 0; r < 3; r++) {
    let t = 0; for (let i = 0; i < 5; i++) { t += playStage(g, true); expect(g.complete).toBe(true); if (i < 4) g.relocate(); spend(); }
    times.push(t); console.log(`${r + 1}周目 ${fmtTime(t)} 累計パーク ${g.s.stats.vault} ジェム残 ${g.s.gems}`);
    expect(g.prestige()).toBeGreaterThan(0); spend();
  }
  expect(times[1]).toBeLessThan(times[0]); expect(times[2]).toBeLessThan(times[1]); expect(times[2]).toBeGreaterThan(400);
}, 60000);
