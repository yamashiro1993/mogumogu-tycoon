import { DECOR_BY_ID, type DecorSlot, GUEST_BY_ID, heartsOf, SKILLS, type SkillId, ACHIEVEMENTS, CHALLENGES, dishKey, STAGES, starsOf, type BoxKind, GOALS, ITEM_BY_ID, ITEM_MAX, MISSION_BY_ID, PERKS, type PerkId, PET_BY_ID, PET_MAX, type PetId, type Slot, type Stat, stageInfo, STATS, upgradesFor } from './data';

export type BuyMode = 1 | 10 | 'max';
export interface Settings { se: boolean; bgm: boolean; mute: boolean; buy: BuyMode }
export interface Daily { day: string; ids: string[]; base: Partial<Record<Stat, number>>; done: string[]; bonus: boolean }
export interface State {
  v: 1;
  /** 2 = 全10店舗になってからのセーブ */ sv: 2;
  money: number; gems: number; stage: number;
  levels: number[]; upgrades: string[];
  boxes: Record<BoxKind, number>;
  items: Record<string, number>; equipped: Record<Slot, string | null>;
  stats: Record<Stat, number>; claimed: Partial<Record<Stat, number>>;
  fever: number; feverCd: number; freeBox: number;
  pending: { sec: number; money: number } | null;
  ach: string[]; daily: Daily; vault: Partial<Record<PerkId, number>>;
  pets: Partial<Record<PetId, number>>; pet: PetId | null;
  best: number; mastery: Record<string, number>; chal: Record<string, { stars: number; best: number }>; login: { day: string; count: number };
  medals: number; friends: Record<string, number>; decor: string[]; deco: Partial<Record<DecorSlot, string>>;
  starPts: number; skills: Partial<Record<SkillId, number>>; auto: boolean;
  settings: Settings; lastSeen: number; playtime: number;
}

export const SAVE_KEY = 'mogumogu-tycoon-v1';

export function newState(): State {
  return {
    v: 1, sv: 2, money: 0, gems: 0, stage: 0, levels: [1, 0, 0], upgrades: [],
    boxes: { wood: 0, silver: 0, gold: 0 }, items: {}, equipped: { hat: null, outfit: null, tool: null },
    stats: Object.fromEntries(STATS.map((k) => [k, 0])) as Record<Stat, number>,
    ach: [], daily: { day: '', ids: [], base: {}, done: [], bonus: false }, vault: {}, pets: {}, pet: null,
    best: 0, mastery: {}, chal: {}, login: { day: '', count: 0 },
    medals: 0, friends: {}, decor: [], deco: {}, starPts: 0, skills: {}, auto: true,
    claimed: {}, fever: 0, feverCd: 0, freeBox: 150, pending: null,
    settings: { se: true, bgm: true, mute: false, buy: 1 }, lastSeen: Date.now(), playtime: 0,
  };
}

const num = (v: unknown, d: number, max = 1e300) => (typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, max) : d);
const int = (v: unknown, d: number, max = 1e9) => Math.floor(num(v, d, max));

/** 壊れた・古い・手で書き換えられたセーブでも必ず遊べる状態に直す */
export function sanitize(raw: unknown): State {
  const s = newState();
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Record<string, any>;
  s.money = num(r.money, 0);
  // 7店舗時代の2周目以降は、同じ店のまま新しい番号と桁へ移す
  if (r.sv === undefined && num(r.stage, 0) >= 7) { const n = int(r.stage, 0, 140), loop = Math.floor(n / 7); r.stage = loop * STAGES.length + (n % 7); s.money = Math.min(1e300, s.money * 2e6 ** loop); if (r.pending) r.pending.money = num(r.pending.money, 0) * 2e6 ** loop; } s.gems = int(r.gems, 0); s.stage = int(r.stage, 0, 12 * STAGES.length);
  const { def } = stageInfo(s.stage);
  s.levels = def.dishes.map((_, i) => int(r.levels?.[i], 0, def.target));
  if (s.levels[0] < 1) s.levels[0] = 1;
  const ids = new Set(upgradesFor(s.stage).map((u) => u.id));
  if (Array.isArray(r.upgrades)) s.upgrades = [...new Set(r.upgrades.filter((u: unknown) => ids.has(u as string)))] as string[];
  for (const k of ['wood', 'silver', 'gold'] as const) s.boxes[k] = int(r.boxes?.[k], 0, 9999);
  for (const [id, lv] of Object.entries(r.items ?? {})) if (ITEM_BY_ID.has(id)) s.items[id] = Math.max(1, int(lv, 1, ITEM_MAX));
  for (const k of ['hat', 'outfit', 'tool'] as const) {
    const id = r.equipped?.[k];
    if (typeof id === 'string' && s.items[id] && ITEM_BY_ID.get(id)?.slot === k) s.equipped[k] = id;
  }
  for (const k of STATS) s.stats[k] = int(r.stats?.[k], 0, 1e12);
  // 旧バージョンのセーブには無い記録を、いまの店の状態から補う
  if (r.stats?.staff === undefined) s.stats.staff = s.upgrades.filter((u) => u.startsWith('staff_')).length;
  if (r.stats?.upgrades === undefined) s.stats.upgrades = s.upgrades.length;
  s.stats.topLevel = Math.max(s.stats.topLevel, ...s.levels);
  const strs = (v: unknown, okFn: (x: string) => boolean) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && okFn(x)))] : []) as string[];
  s.ach = strs(r.ach, (x) => ACHIEVEMENTS.some((a) => a.id === x));
  if (typeof r.daily?.day === 'string') {
    s.daily.day = r.daily.day; s.daily.ids = strs(r.daily.ids, (x) => MISSION_BY_ID.has(x));
    s.daily.done = strs(r.daily.done, (x) => s.daily.ids.includes(x)); s.daily.bonus = r.daily.bonus === true;
    for (const id of s.daily.ids) { const k = MISSION_BY_ID.get(id)!.stat; s.daily.base[k] = Math.min(s.stats[k], int(r.daily.base?.[k], 0, 1e12)); }
    if (!s.daily.ids.length) s.daily.day = '';
  }
  s.best = Math.max(s.stage, int(r.best, 0, 1000), s.stats.prestiges ? 5 : 0);
  for (const d of STAGES) d.dishes.forEach((_, k) => { const n = int(r.mastery?.[dishKey(d, k)], 0, 1e12); if (n) s.mastery[dishKey(d, k)] = n; });
  s.stats.stars = Object.values(s.mastery).reduce((a, n) => a + starsOf(n), 0);
  for (const c of CHALLENGES) { const q = r.chal?.[c.id]; if (q) s.chal[c.id] = { stars: int(q.stars, 0, 3), best: num(q.best, 0) }; }
  s.stats.chalStars = Object.values(s.chal).reduce((a, q) => a + q.stars, 0);
  if (typeof r.login?.day === 'string') s.login = { day: r.login.day, count: int(r.login.count, 0) };
  s.medals = int(r.medals, 0);
  for (const id of GUEST_BY_ID.keys()) { const n = int(r.friends?.[id], 0); if (n) s.friends[id] = n; }
  s.stats.hearts = Object.values(s.friends).reduce((a, n) => a + heartsOf(n), 0);
  s.decor = strs(r.decor, (x) => DECOR_BY_ID.has(x)); s.stats.decor = s.decor.length;
  for (const k of ['floor', 'rug', 'garland', 'counter', 'statue'] as const) { const id = r.deco?.[k]; if (s.decor.includes(id) && DECOR_BY_ID.get(id)!.slot === k) s.deco[k] = id; }
  for (const x of SKILLS) { const lv = int(r.skills?.[x.id], 0, x.max); if (lv) s.skills[x.id] = lv; }
  s.starPts = r.starPts === undefined ? s.stats.prestiges * 3 : int(r.starPts, 0); // 以前の転生ぶんの星もさかのぼって配る
  s.auto = r.auto !== false;
  for (const x of PERKS) { const lv = int(r.vault?.[x.id], 0, x.max); if (lv) s.vault[x.id] = lv; }
  for (const id of PET_BY_ID.keys()) { const lv = int(r.pets?.[id], 0, PET_MAX); if (lv) s.pets[id] = lv; }
  if (typeof r.pet === 'string' && s.pets[r.pet as PetId]) s.pet = r.pet as PetId;
  s.stats.pets = Object.keys(s.pets).length;
  for (const g of GOALS) {
    s.claimed[g.id] = int(r.claimed?.[g.id], 0, g.tiers.length);
  }
  s.stats.items = Object.keys(s.items).length;
  s.fever = num(r.fever, 0, 120); s.feverCd = num(r.feverCd, 0, 600); s.freeBox = num(r.freeBox, 0, 600);
  if (r.pending) s.pending = { sec: num(r.pending.sec, 0), money: num(r.pending.money, 0) };
  s.settings = {
    se: r.settings?.se !== false, bgm: r.settings?.bgm !== false, mute: r.settings?.mute === true,
    buy: r.settings?.buy === 10 || r.settings?.buy === 'max' ? r.settings.buy : 1,
  };
  s.lastSeen = num(r.lastSeen, Date.now(), Date.now()); s.playtime = num(r.playtime, 0);
  return s;
}

export function load(): State {
  try {
    const t = localStorage.getItem(SAVE_KEY);
    return t ? sanitize(JSON.parse(t)) : newState();
  } catch { return newState(); }
}
export function save(s: State): boolean {
  try { s.lastSeen = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; }
}
