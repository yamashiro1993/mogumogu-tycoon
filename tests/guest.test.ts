import { describe, expect, test } from 'vitest';
import { CHALLENGES, DECOR, GUESTS, SKILLS, skillCost } from '../src/data';
import { Game, type GameEvent } from '../src/game';
import { newState, sanitize } from '../src/state';
import { rng } from './bot';

const run = (g: Game, sec: number) => { for (let i = 0; i < sec * 20; i++) g.step(0.05); };
const mk = (o: object = {}, seed = 4) => { const g = new Game(sanitize({ v: 1, sv: 2, levels: [10, 0, 0], ...o }), rng(seed)); const ev: GameEvent[] = []; g.on((e) => ev.push(e)); return { g, ev }; };

test('データの整合性：常連客16人・内装20種・スキル12種', () => {
  for (const [l, n] of [[GUESTS, 16], [DECOR, 20], [SKILLS, 12]] as const) { expect(l.length).toBe(n); expect(new Set(l.map((x) => x.id)).size).toBe(n); }
  for (const x of SKILLS) if (x.req) expect(SKILLS.find((q) => q.id === x.req)!.branch).toBe(x.branch);
});
test('常連客が来店し、仲良くなるとハート・メダル・永続ボーナス', () => {
  const { g, ev } = mk(); run(g, 240);
  expect(ev.some((e) => e.type === 'guest')).toBe(true); expect(ev.some((e) => e.type === 'heart')).toBe(true);
  expect(g.s.medals).toBeGreaterThan(0); expect(g.s.stats.hearts).toBeGreaterThan(0);
  for (const id of Object.keys(g.s.friends)) expect(GUESTS.find((x) => x.id === id)!.need).toBe(0);
});
describe('店内イベント', () => {
  test('自然に発生する', () => { const { g, ev } = mk(); run(g, 600); expect(new Set(ev.flatMap((e) => (e.type === 'event' ? [e.kind] : []))).size).toBeGreaterThan(1); });
  test('どろぼうネコは捕まえると報酬、逃すとなし', () => {
    const { g } = mk(); g.startEvent('thief'); expect(g.catchThief()).toBe(true); expect(g.s.stats.thieves).toBe(1); expect(g.s.medals).toBe(3); expect(g.ev).toBeNull(); expect(g.catchThief()).toBe(false);
    g.startEvent('thief'); const m = g.s.stats.thieves; run(g, 10); expect(g.thief).toBeNull(); expect(g.s.stats.thieves).toBe(m);
  });
  test('評論家は放置すると帰り、間に合えば成功', () => {
    const a = mk(); a.g.startEvent('critic'); run(a.g, 4); const c = a.g.customers.find((x) => x.critic > 0)!; expect(c).toBeTruthy(); c.critic = 0.01; run(a.g, 3);
    expect(a.ev.some((e) => e.type === 'criticFail')).toBe(true); expect(a.g.s.stats.critics).toBe(0); expect(a.g.ev).toBeNull();
    const b = mk(); b.g.startEvent('critic'); for (let i = 0; i < 400; i++) { b.g.step(0.05); for (const q of b.g.customers) if (q.critic > 0) b.g.prioritize(q); }
    expect(b.g.s.stats.critics).toBe(1);
  });
  test('団体客はお客さんが増える', () => { const { g } = mk(); g.startEvent('group'); run(g, 8); expect(g.customers.length).toBeGreaterThan(4); });
});
test('内装は買うと効果・見た目が付き、外しても効果は残る', () => {
  const { g } = mk({ medals: 100 }); expect(g.buyDecor('f4')).toBe(false); expect(g.buyDecor('f3')).toBe(true); expect(g.buyDecor('f3')).toBe(false); expect(g.s.medals).toBe(30); expect(g.s.deco.floor).toBe('f3');
  const p = g.d.gear.profit; g.setDecor('floor', null); expect(g.d.gear.profit).toBe(p); g.setDecor('rug', 'f3'); expect(g.s.deco.rug).toBeUndefined();
});
test('転生でスキル星が増え、収集要素はすべて残る', () => {
  const { g } = mk({ stage: 4, levels: [100, 100, 100, 100, 100], medals: 9, friends: { boss: 12 }, decor: ['r1'], deco: { rug: 'r1' }, skills: { mgr: 1 }, starPts: 1, best: 9 });
  g.s.stage = 7; g.s.levels = [1, 0, 0, 0, 0, 0]; const n = g.cleared; expect(n).toBe(7); g.prestige();
  expect(g.s.stage).toBe(0); expect(g.s.starPts).toBe(1 + 5); expect(g.s).toMatchObject({ medals: 9, friends: { boss: 12 }, decor: ['r1'], deco: { rug: 'r1' }, skills: { mgr: 1 } });
});
test('スキルは前提と星が必要。店長は自動で育て、オフにできる', () => {
  const { g } = mk({ starPts: 20 }); expect(g.buySkill('mgr2')).toBe(false); expect(g.buySkill('mgr')).toBe(true); expect(g.buySkill('mgr')).toBe(false); expect(g.buySkill('mgr2')).toBe(true); expect(g.s.starPts).toBe(20 - 3 - 4);
  g.s.money = 1e6; g.s.auto = false; run(g, 5); expect(g.s.levels[1]).toBe(0); g.s.auto = true; run(g, 20); expect(g.s.levels[1]).toBeGreaterThan(0); expect(g.s.upgrades.length).toBeGreaterThan(0);
  expect(skillCost(SKILLS.find((x) => x.id === 'nova')!, 3)).toBe(11);
});
test('チャレンジ中はイベントもスキルも働かない', () => {
  const { g, ev } = mk({ best: 9, skills: { mgr: 1, mgr2: 1, spoon: 5 }, medals: 99 }); expect(g.startChallenge(CHALLENGES[0])).toBe(true); run(g, 100);
  expect(ev.some((e) => e.type === 'event' || e.type === 'guest' || (e.type === 'levelUp' && e.auto))).toBe(false); expect(g.buyDecor('r1')).toBe(false); expect(g.buySkill('crew')).toBe(false);
});
test('壊れた・古いセーブも読める', () => {
  const s = sanitize({ v: 1, sv: 2, friends: { xx: 3, boss: -1, idol: 4 }, decor: ['zz', 'r1'], deco: { floor: 'r1', rug: 'r1' }, skills: { mgr: 9, foo: 1 }, stats: { prestiges: 2 } });
  expect(s.friends).toEqual({ idol: 4 }); expect(s.decor).toEqual(['r1']); expect(s.deco).toEqual({ rug: 'r1' }); expect(s.skills).toEqual({ mgr: 1 }); expect(s.starPts).toBe(6); expect(newState().auto).toBe(true);
});
