// ゲームロジック本体。DOMに一切依存しないので、テストからそのまま高速実行できる。
import {
  CRITIC_WAIT, DECOR_BY_ID, type DecorSlot, type EventKind, EVENTS, FRIEND, type Guest, GUEST_BY_ID, GUESTS, heartsOf, prestigeStars, SKILL_BY_ID, skillCost, type SkillId,
  type Achievement, ACHIEVEMENTS, type Challenge, CHAL_REWARD, dishKey, type GearSet, LOGIN, MASTERY, SETS, starsOf, STAGES, BOXES, type BoxKind, boxOdds, DAILY_BONUS, DAILY_COUNT, ECON, type Effect, GOALS, type Item, ITEM_BY_ID,
  ITEM_MAX, ITEMS, MILESTONES, type Metric, MISSION_BY_ID, MISSIONS, PERK_BY_ID, perkCost, type PerkId, PET_BY_ID, PET_MAX, petCost, type PetId,
  PRESTIGE, type Reward, seedFunds, type Slot, type StageInfo, type Stat, stageInfo, type Upgrade, upgradesFor,
} from './data';
import { type BuyMode, newState, type State } from './state';

export const LANE_A = 236, LANE_B = 376, COUNTER_Y = 412, CUST_Y = 480, WORLD_W = 420, WORLD_H = 700;
const AISLES = [145, 275];
const LAYOUT: Record<number, [number, number][]> = {
  3: [[210, 1], [95, 0], [325, 0]],
  4: [[80, 1], [340, 1], [110, 0], [310, 0]],
  5: [[80, 1], [340, 1], [80, 0], [210, 0], [340, 0]],
  6: [[80, 1], [210, 1], [340, 1], [80, 0], [210, 0], [340, 0]],
};
const SLOT_ORDER = [3, 2, 4, 1, 5, 0, 6];
const slotX = (i: number) => 210 + (SLOT_ORDER[i] - 3) * 56;

export interface P { x: number; y: number }
export interface Station extends P { k: number; row: number; lane: number; spots: (Worker | null)[]; bump: number }
export interface Customer extends P {
  id: number; slot: number; dish: number; vip: boolean; look: number; st: 'enter' | 'wait' | 'ordered' | 'leave';
  path: P[]; walk: number; face: number; taken: boolean; t: number; happy: number;
  /** ペットが注文をとりに向かっている / とり終えた */ pet: 'no' | 'coming' | 'done';
  /** タップで優先された / 常連客 / 評論家の残り待ち時間 */ pri: boolean; guest: Guest | null; critic: number;
}
export interface Worker extends P {
  id: number; st: 'idle' | 'toCounter' | 'ordering' | 'queue' | 'toStation' | 'cooking' | 'toServe' | 'serving';
  path: P[]; t: number; dur: number; cust: Customer | null; spot: number; walk: number; face: number;
  boost: number; carry: number; moving: boolean; back: boolean;
}
export interface Fly extends P { t: number; seed: number }

export interface FloorTip extends P { amount: number; t: number; claimed: boolean }
export interface PetActor extends P {
  id: PetId; st: 'follow' | 'toOrder' | 'ordering' | 'toTip'; path: P[]; walk: number; face: number; moving: boolean;
  t: number; cd: number; cust: Customer | null; tip: FloorTip | null; carry: number;
}

export interface ShopEvent { kind: EventKind; left: number; k: number }
export interface Thief extends P { t: number; dir: number }
export interface ChallengeResult { def: Challenge; score: number; stars: number; before: number; record: boolean; rewards: Reward[] }
export interface ChallengeRun { def: Challenge; left: number; earned: number }

export interface Drop { item: Item; isNew: boolean; level: number; gems: number }
export type GameEvent =
  | { type: 'sale'; x: number; y: number; amount: number; vip: boolean; tip: boolean }
  | { type: 'order' | 'cookDone' | 'instant'; x: number; y: number }
  | { type: 'levelUp'; k: number; n: number; auto: boolean } | { type: 'unlock'; k: number }
  | { type: 'milestone'; k: number; level: number; mult: number }
  | { type: 'upgrade'; up: Upgrade; auto: boolean }
  | { type: 'event'; kind: EventKind; k: number } | { type: 'eventWin'; kind: EventKind; x: number; y: number; money: number; medals: number } | { type: 'criticFail' }
  | { type: 'guest'; guest: Guest } | { type: 'heart'; guest: Guest; hearts: number; medals: number; x: number; y: number } | { type: 'vip' } | { type: 'flySpawn' }
  | { type: 'fly'; x: number; y: number; amount: number; gems: number }
  | { type: 'fever' } | { type: 'feverEnd' } | { type: 'cheer'; x: number; y: number }
  | { type: 'petOrder'; x: number; y: number } | { type: 'petTip'; x: number; y: number; amount: number } | { type: 'prestige'; gems: number }
  | { type: 'mastery'; k: number; stars: number; gems: number } | { type: 'chalEnd'; result: ChallengeResult }
  | { type: 'freeBox' } | { type: 'complete' } | { type: 'relocate' };

export interface Derived {
  workers: number; slots: number; move: number; cook: number; price: number; dish: number[]; instant: number;
  spawn: number; tip: number; tipMul: number; vip: number; feverTime: number; offline: number; offlineCap: number; petEvery: number; petTip: number; feverMul: number; twin: number; fame: number; medal: number; gear: Record<Effect, number>;
}

export const itemPower = (level: number) => 1 + 0.25 * (level - 1);

export class Game {
  info!: StageInfo; stations: Station[] = []; customers: Customer[] = []; workers: Worker[] = [];
  /** チャレンジ中だけ入る。本店のデータは main に退避し、s は使い捨ての状態になる */
  chal: ChallengeRun | null = null; private main: State | null = null;
  ev: ShopEvent | null = null; thief: Thief | null = null;
  private evT = 75; private guestT = 25; private nextGuest: Guest | null = null; private nextCritic = false; private autoT = 0; private autoBuying = false;
  tips: FloorTip[] = []; pet: PetActor | null = null;
  fly: Fly | null = null; d!: Derived; time = 0; silent = false; upgrades: Upgrade[] = [];
  private listeners: ((e: GameEvent) => void)[] = [];
  private spawnT = 0; private vipT = 40; private flyT = 30; private nextVip = false; private seq = 0;
  private wasComplete = false;

  constructor(public s: State, private rnd: () => number = Math.random) { this.setup(); }

  /** 保存すべき本当のデータ（チャレンジ中でも本店側） */
  get persist(): State { return this.main ?? this.s; }
  private gain(n: number) { this.s.money += n; if (this.chal) this.chal.earned += n; }

  on(f: (e: GameEvent) => void) { this.listeners.push(f); }
  private emit(e: GameEvent) { if (!this.silent) for (const f of this.listeners) f(e); }

  // ---------- 準備 ----------
  setup() {
    this.info = stageInfo(this.s.stage);
    this.upgrades = upgradesFor(this.s.stage);
    const n = this.info.def.dishes.length;
    this.stations = LAYOUT[n].map(([x, row], k) => ({
      k, x, row, y: (row ? LANE_B : LANE_A) - 50, lane: row ? LANE_B : LANE_A, spots: [], bump: 0,
    }));
    this.customers = []; this.workers = []; this.tips = []; this.pet = null; this.ev = null; this.thief = null; this.nextGuest = null; this.nextCritic = false; this.fly = null; this.spawnT = 0.3; this.nextVip = false;
    this.derive();
    this.wasComplete = this.complete;
  }

  derive() {
    const s = this.s, c = (k: string) => s.upgrades.reduce((a, id) => a + (id.startsWith(k + '_') ? 1 : 0), 0);
    const gear: Record<Effect, number> = { speed: 0, cook: 0, profit: 0, tip: 0, instant: 0, offline: 0, vip: 0 };
    const perk = (k: PerkId) => s.vault[k] ?? 0;
    for (const slot of ['hat', 'outfit', 'tool'] as Slot[]) {
      const id = s.equipped[slot];
      if (id) for (const [e, v] of ITEM_BY_ID.get(id)!.fx) gear[e] += v * itemPower(s.items[id]);
    }
    const pet = s.pet ? PET_BY_ID.get(s.pet)! : null, petLv = s.pet ? s.pets[s.pet]! : 1;
    if (pet) gear[pet.fx[0]] += pet.fx[1] * itemPower(petLv);
    for (const [id, n] of Object.entries(s.friends)) { const g = GUEST_BY_ID.get(id)!; gear[g.fx[0]] += g.fx[1] * heartsOf(n); }
    for (const id of s.decor) { const q = DECOR_BY_ID.get(id)!; gear[q.fx[0]] += q.fx[1]; }
    const skill = (k: SkillId) => s.skills[k] ?? 0;
    for (const q of this.activeSets()) { gear[q.set.fx2[0]] += q.set.fx2[1]; if (q.n === 3) gear[q.set.fx3[0]] += q.set.fx3[1]; }
    const stars = Object.values(s.mastery).reduce((a, n) => a + starsOf(n), 0);
    const collection = 1 + 0.01 * Object.keys(s.items).length;
    this.d = {
      gear,
      workers: 1 + c('staff') + skill('crew'), slots: Math.min(7, 2 + c('slots')),
      move: (1 + 0.25 * c('move')) * (1 + gear.speed) * (1 + 0.05 * perk('speed')),
      cook: (1 + 0.25 * c('cook')) * (1 + gear.cook) * (1 + 0.05 * perk('cook')),
      price: 2 ** c('price') * (1 + gear.profit) * (1 + ECON.starBonus * s.stage) * collection
        * (1 + 0.2 * perk('profit')) * (1 + PRESTIGE.bonus * s.stats.prestiges) * (1 + MASTERY.global * stars) * 1.5 ** skill('spoon') * 1.25 ** skill('nova'),
      feverMul: 2 + skill('fever3'), twin: 0.08 * skill('twin'), fame: 1 + 0.25 * skill('fame'), medal: 1 + 0.35 * skill('medal'),
      dish: this.info.def.dishes.map((_, i) => 2 ** c('dish' + i) * 3 ** c('dishB' + i) * (1 + MASTERY.bonus * this.stars(i))),
      instant: Math.min(0.6, 0.02 + 0.07 * c('instant') + gear.instant),
      spawn: 3.4 * 0.8 ** c('spawn'), tip: 0.1 + 0.1 * c('tip'), tipMul: 0.5 * (1 + gear.tip),
      vip: 1.6 ** c('vip') * (1 + gear.vip) * (1 + 0.15 * perk('vip')), feverTime: ECON.feverTime + 10 * c('fever') + 3 * perk('fever'),
      offline: ECON.offlineRate * (1 + gear.offline) * (1 + 0.25 * perk('offline')), offlineCap: ECON.offlineCap + 7200 * perk('cap'),
      petEvery: pet ? pet.every * (1 - 0.05 * (petLv - 1)) * (1 - 0.06 * perk('pet')) : 0, petTip: pet ? pet.tip * itemPower(petLv) : 0,
    };
    while (this.workers.length < this.d.workers) {
      const id = this.workers.length;
      this.workers.push({
        id, x: 210 + (id % 2 ? -1 : 1) * 24 * Math.ceil(id / 2), y: LANE_B, st: 'idle', path: [], t: 0, dur: 1,
        cust: null, spot: 0, walk: 0, face: 1, boost: 0, carry: -1, moving: false, back: false,
      });
    }
    const m = this.chal?.def.mods;
    if (m) {
      const d = this.d; d.move *= m.move ?? 1; d.cook *= m.cook ?? 1; d.instant = m.instant ?? d.instant;
      d.slots = Math.max(d.slots, m.slots ?? 0); d.spawn = Math.min(d.spawn, m.spawn ?? 99);
    }
    if (!s.pet) { if (this.pet) this.dropPet(); }
    else if (!this.pet) {
      const w = this.workers[0];
      this.pet = { id: s.pet, x: w.x - 22, y: w.y, st: 'follow', path: [], walk: 0, face: 1, moving: false, t: 0, cd: 2, cust: null, tip: null, carry: 0 };
    } else this.pet.id = s.pet;
    for (const st of this.stations) while (st.spots.length < this.capacity(st.k)) st.spots.push(null);
  }

  // ---------- 経済 ----------
  stars(k: number) { return starsOf(this.s.mastery[dishKey(this.info.def, k)] ?? 0); }
  /** 装備中のセット（2つ以上そろっているもの） */
  activeSets(eq = this.s.equipped): { set: GearSet; n: number }[] {
    const on = Object.values(eq);
    return SETS.map((set) => ({ set, n: set.items.filter((i) => on.includes(i)).length })).filter((q) => q.n >= 2);
  }
  milestone(level: number) { let m = 1, n = 0; for (const [l, x] of MILESTONES) if (level >= l) { m *= x; n++; } return { mult: m, tier: n }; }
  capacity(k: number) { const l = this.s.levels[k]; return l >= 75 ? 3 : l >= 25 ? 2 : 1; }
  priceAt(k: number, level: number) {
    return this.info.scale * ECON.price * ECON.priceStep ** k * level * this.milestone(level).mult * this.d.dish[k] * this.d.price;
  }
  price(k: number) { return this.priceAt(k, Math.max(1, this.s.levels[k])) * (this.s.fever > 0 ? this.d.feverMul : 1); }
  cookTime(k: number, level = this.s.levels[k]) {
    return Math.max(0.2, (this.info.def.dishes[k].cook * 0.85 ** this.milestone(level).tier) / this.d.cook);
  }
  unlockCost(k: number) { return this.info.cost * ECON.unlock * ECON.unlockStep ** (k - 1); }
  levelCost(k: number, level: number, n = 1) {
    const g = this.info.def.growth, base = this.info.cost * ECON.upCost * ECON.upStep ** k * g ** (level - 1);
    return Math.ceil((base * (g ** n - 1)) / (g - 1));
  }
  /** 現在のまとめ買い設定で何レベル買うか・いくらか */
  quote(k: number, mode: BuyMode = this.s.settings.buy) {
    const lv = this.s.levels[k], left = this.info.def.target - lv;
    if (lv === 0) { const cost = this.unlockCost(k); return { n: 1, cost, ok: this.s.money >= cost }; }
    if (left <= 0) return { n: 0, cost: 0, ok: false };
    let n = Math.min(left, mode === 'max' ? 1 : mode);
    if (mode === 'max') while (n < left && this.levelCost(k, lv, n + 1) <= this.s.money) n++;
    const cost = this.levelCost(k, lv, n);
    return { n, cost, ok: this.s.money >= cost };
  }
  get complete() { return this.s.levels.every((l) => l >= this.info.def.target); }
  get progress() { return this.s.levels.reduce((a, b) => a + b, 0) / (this.info.def.target * this.s.levels.length); }

  /** 理論上の毎秒収入（フィーバー抜き）。オフライン収益とイベント報酬の基準 */
  income() {
    const open = this.stations.filter((st) => this.s.levels[st.k] > 0), v = 95 * this.d.move;
    let walk = 0, cook = 0, price = 0, cap = Infinity;
    for (const st of open) {
      const ct = this.cookTime(st.k) * (1 - this.d.instant);
      let dist = 0;
      for (let i = 0; i < this.d.slots; i++) dist += routeLength({ x: slotX(i), y: LANE_B }, { x: st.x, y: st.lane });
      walk += (2 * dist) / this.d.slots / v; cook += ct; price += this.priceAt(st.k, this.s.levels[st.k]);
      cap = Math.min(cap, (this.capacity(st.k) * open.length) / (ct + 0.1));
    }
    const n = open.length, cycle = walk / n + cook / n + 0.65 + 60 / v;
    const rate = Math.min(this.d.workers / cycle, 1 / this.d.spawn, this.d.slots / (cycle + 280 / (110 * this.custSpeed)), cap * 0.8);
    return rate * 1.05 * (price / n) * (1 + this.d.tip * this.d.tipMul) * (1 + this.d.twin);
  }
  private get custSpeed() { return 1 + (this.d.move - 1) * 0.7; }

  // ---------- プレイヤー操作 ----------
  private count(k: Stat, n = 1) { this.s.stats[k] += n; }

  buyStation(k: number, mode: BuyMode = this.s.settings.buy): boolean {
    const q = this.quote(k, mode), s = this.s;
    if (!q.ok || q.n === 0) return false;
    const before = s.levels[k];
    s.money = Math.max(0, s.money - q.cost); s.levels[k] += q.n;
    this.count('levels', q.n); s.stats.topLevel = Math.max(s.stats.topLevel, s.levels[k]);
    this.stations[k].bump = 1;
    this.derive();
    if (before === 0) this.emit({ type: 'unlock', k });
    else this.emit({ type: 'levelUp', k, n: q.n, auto: this.autoBuying });
    for (const [l, m] of MILESTONES) if (before < l && s.levels[k] >= l) { s.gems += 2; this.emit({ type: 'milestone', k, level: l, mult: m }); }
    if (!this.chal && !this.wasComplete && this.complete) { this.wasComplete = true; this.emit({ type: 'complete' }); }
    return true;
  }

  upgradeBanned(u: Upgrade) { const m = this.chal?.def.mods; return !!m && (m.upgrades === false || (m.staff === false && u.kind === 'staff')); }
  buyUpgrade(id: string): boolean {
    const up = this.upgrades.find((u) => u.id === id);
    if (up && this.upgradeBanned(up)) return false;
    if (!up || this.s.upgrades.includes(id) || this.s.money < up.cost) return false;
    this.s.money -= up.cost; this.s.upgrades.push(id);
    this.count('upgrades'); if (up.kind === 'staff') this.count('staff');
    this.derive();
    this.emit({ type: 'upgrade', up, auto: this.autoBuying });
    return true;
  }

  startFever(): boolean {
    if (this.s.feverCd > 0) return false;
    this.s.fever = this.d.feverTime; this.s.feverCd = ECON.feverCd + this.d.feverTime;
    this.count('fevers'); this.emit({ type: 'fever' });
    return true;
  }

  cheer(w: Worker): boolean {
    if (w.boost > 0) return false;
    w.boost = 4; this.count('cheers'); this.emit({ type: 'cheer', x: w.x, y: w.y });
    return true;
  }

  catchFly(): boolean {
    const f = this.fly;
    if (!f) return false;
    const amount = Math.max(this.income() * 40, this.info.scale * 25) * (1 + 0.25 * (this.s.vault.fly ?? 0)), gems = this.rnd() < 0.3 ? 3 : 0;
    this.gain(amount); this.s.gems += gems; this.count('flies');
    this.fly = null;
    this.emit({ type: 'fly', x: f.x, y: f.y, amount, gems });
    return true;
  }

  claimFreeBox(): boolean {
    if (this.s.freeBox > 0) return false;
    this.s.boxes.wood++; this.s.freeBox = ECON.freeBoxCd;
    return true;
  }
  buyBox(kind: BoxKind): boolean {
    if (this.s.gems < BOXES[kind].gems) return false;
    this.s.gems -= BOXES[kind].gems; this.s.boxes[kind]++;
    return true;
  }
  openBox(kind: BoxKind): Drop | null {
    if (this.s.boxes[kind] < 1) return null;
    this.s.boxes[kind]--; this.count('boxes');
    let r = this.rnd() * 100, rarity = 0;
    const odds = boxOdds(kind, this.s.vault.luck ?? 0);
    for (let i = 0; i < 4; i++) { if (odds[i] > 0) rarity = i; if (r < odds[i]) break; r -= odds[i]; }
    const pool = ITEMS.filter((i) => i.rarity === rarity), item = pool[Math.floor(this.rnd() * pool.length)];
    const have = this.s.items[item.id] ?? 0;
    let gems = 0;
    if (have >= ITEM_MAX) { gems = [3, 8, 25, 80][rarity]; this.s.gems += gems; } else this.s.items[item.id] = have + 1;
    this.s.stats.items = Object.keys(this.s.items).length;
    if (!this.s.equipped[item.slot]) this.s.equipped[item.slot] = item.id;
    this.derive();
    return { item, isNew: !have, level: this.s.items[item.id], gems };
  }
  equip(id: string) {
    const item = ITEM_BY_ID.get(id);
    if (!item || !this.s.items[id]) return;
    this.s.equipped[item.slot] = this.s.equipped[item.slot] === id ? null : id;
    this.derive();
  }
  itemScore(id: string) {
    return ITEM_BY_ID.get(id)!.fx.reduce((a, [e, v]) => a + this.fxScore(e, v), 0) * itemPower(this.s.items[id]);
  }
  private fxScore(e: Effect, v: number) { return { speed: 1, cook: 0.8, profit: 1, tip: 0.1, instant: 0.8, offline: 0.2, vip: 0.2 }[e] * v; }
  /** セット効果も含めて、いちばん強い組み合わせを総当たりで選ぶ */
  equipBest() {
    const own = (k: Slot) => { const l = Object.keys(this.s.items).filter((id) => ITEM_BY_ID.get(id)!.slot === k); return l.length ? l : [null]; };
    let best = -1;
    for (const hat of own('hat')) for (const outfit of own('outfit')) for (const tool of own('tool')) {
      const eq = { hat, outfit, tool };
      let v = 0;
      for (const id of [hat, outfit, tool]) if (id) v += this.itemScore(id);
      for (const q of this.activeSets(eq)) v += this.fxScore(...q.set.fx2) + (q.n === 3 ? this.fxScore(...q.set.fx3) : 0);
      if (v > best) { best = v; this.s.equipped = eq; }
    }
    this.derive();
  }

  goal(id: Stat) {
    const g = GOALS.find((x) => x.id === id)!, tier = this.s.claimed[id] ?? 0, done = tier >= g.tiers.length;
    const need = g.tiers[Math.min(tier, g.tiers.length - 1)], have = this.s.stats[id];
    return { g, tier, done, need, have, ready: !done && have >= need, gems: g.gems + tier * 2 };
  }
  claimGoal(id: Stat): number {
    const q = this.goal(id);
    if (!q.ready) return 0;
    this.s.claimed[id] = q.tier + 1; this.s.gems += q.gems;
    return q.gems;
  }

  // ---------- 実績・デイリー ----------
  metric(m: Metric): number {
    const s = this.s, ids = Object.keys(s.items);
    switch (m) {
      case 'legend': return ids.filter((i) => ITEM_BY_ID.get(i)!.rarity === 3).length;
      case 'maxGear': return Math.max(0, ...Object.values(s.items));
      case 'fullSet': return Object.values(s.equipped).filter(Boolean).length;
      case 'setBonus': return Math.max(0, ...this.activeSets().map((q) => q.n));
      case 'shops': return s.best + 1;
      case 'friends': return Object.keys(s.friends).length;
      case 'hours': return Math.floor((s.playtime / 3600) * 10) / 10;
      default: return s.stats[m];
    }
  }
  achReady(a: Achievement) { return !this.s.ach.includes(a.id) && this.metric(a.metric) >= a.goal; }
  private give(r: Reward) { this.s.gems += r.gems ?? 0; if (r.box) this.s.boxes[r.box] += r.n ?? 1; }
  claimAch(id: string): Reward | null {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a || !this.achReady(a)) return null;
    this.s.ach.push(id); this.give(a.reward);
    return a.reward;
  }

  /** 日付が変わっていたら今日のミッションを配る。day は端末の現地日付 YYYY-MM-DD */
  rollDaily(day: string): boolean {
    const s = this.s;
    if (this.main || s.daily.day === day) return false;
    // 日付から決まる乱数なので、開き直しても同じ組み合わせになる
    let h = 2166136261; for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const next = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ (h >>> 13); return (h >>> 0) / 4294967296; };
    const pool = MISSIONS.filter((m) => !m.pet || s.pet), ids: string[] = [], base: Partial<Record<Stat, number>> = {};
    while (ids.length < DAILY_COUNT) {
      const m = pool.splice(Math.floor(next() * pool.length), 1)[0];
      if (m.stat in base) continue; // 同じ種類は1日1つまで
      ids.push(m.id); base[m.stat] = s.stats[m.stat];
    }
    s.daily = { day, ids, base, done: [], bonus: false };
    return true;
  }
  mission(id: string) {
    const m = MISSION_BY_ID.get(id)!, d = this.s.daily, have = Math.max(0, this.s.stats[m.stat] - (d.base[m.stat] ?? 0)), done = d.done.includes(id);
    return { m, have: Math.min(have, m.goal), done, ready: !done && have >= m.goal };
  }
  claimMission(id: string): number {
    if (!this.s.daily.ids.includes(id)) return 0;
    const q = this.mission(id);
    if (!q.ready) return 0;
    this.s.daily.done.push(id); this.s.gems += q.m.gems; this.count('dailies');
    return q.m.gems;
  }
  get dailyBonusReady() { const d = this.s.daily; return !d.bonus && d.ids.length > 0 && d.done.length >= d.ids.length; }
  claimDailyBonus(): boolean {
    if (!this.dailyBonusReady) return false;
    this.s.daily.bonus = true; this.give(DAILY_BONUS);
    return true;
  }

  // ---------- ログインボーナス ----------
  loginReady(day: string) { return !this.main && this.s.login.day !== day; }
  claimLogin(day: string): Reward | null {
    if (!this.loginReady(day)) return null;
    const r = LOGIN[this.s.login.count % LOGIN.length];
    this.s.login = { day, count: this.s.login.count + 1 }; this.count('logins'); this.give(r);
    return r;
  }

  // ---------- チャレンジ営業 ----------
  chalUnlocked(c: Challenge) { return this.persist.best >= c.stage + 1 || this.persist.stats.clears > c.stage; }
  /** 装備・パーク・相棒なしの公平な条件で、専用の店をはじめる */
  startChallenge(c: Challenge): boolean {
    if (this.main || !this.chalUnlocked(c)) return false;
    const m = this.s, t = newState(); // settings は共有して、まとめ買いや音の設定を引き継ぐ
    t.settings = m.settings; t.stage = c.stage; t.money = c.money * STAGES[c.stage].scale; t.freeBox = 600;
    t.levels = STAGES[c.stage].dishes.map((_, i) => (i ? 0 : 1));
    this.main = m; this.s = t; this.chal = { def: c, left: c.sec, earned: 0 };
    this.setup(); this.flyT = c.mods.fly ?? 25; this.vipT = 30;
    return true;
  }
  chalScore() { const r = this.chal!; return r.def.score === 'earned' ? r.earned : this.s.stats[r.def.score]; }
  chalGoals(c: Challenge) { return c.goals.map((g) => (c.score === 'earned' ? g * STAGES[c.stage].scale : g)); }
  /** 途中でやめる場合は finish=false（記録なし） */
  endChallenge(finish: boolean) {
    const run = this.chal, main = this.main;
    if (!run || !main) return;
    const score = this.chalScore(), stars = finish ? this.chalGoals(run.def).filter((g) => score >= g).length : 0, spent = run.def.sec - run.left;
    this.s = main; this.main = null; this.chal = null; this.setup();
    // 挑戦中も本店は営業していた扱いにする
    main.money += this.income() * spent; main.freeBox = Math.max(0, main.freeBox - spent); main.feverCd = Math.max(0, main.feverCd - spent); main.playtime += spent;
    if (!finish) return;
    const old = main.chal[run.def.id] ?? { stars: 0, best: 0 }, rewards = CHAL_REWARD.slice(old.stars, stars);
    for (const r of rewards) this.give(r);
    main.chal[run.def.id] = { stars: Math.max(old.stars, stars), best: Math.max(old.best, score) };
    main.stats.chalStars += Math.max(0, stars - old.stars);
    this.emit({ type: 'chalEnd', result: { def: run.def, score, stars, before: old.stars, record: score > old.best, rewards } });
  }

  // ---------- 永続パーク ----------
  buyPerk(id: PerkId): boolean {
    const x = PERK_BY_ID.get(id)!, lv = this.s.vault[id] ?? 0, cost = perkCost(x, lv);
    if (lv >= x.max || this.s.gems < cost) return false;
    this.s.gems -= cost; this.s.vault[id] = lv + 1; this.count('vault'); this.derive();
    return true;
  }

  // ---------- ペットの入手・育成 ----------
  petUnlocked(id: PetId) { return PET_BY_ID.get(id)!.gems > 0 || this.s.stats.clears > 0 || this.s.stage > 0; }
  buyPet(id: PetId): boolean {
    const x = PET_BY_ID.get(id)!, s = this.s;
    if (s.pets[id] || !this.petUnlocked(id) || s.gems < x.gems) return false;
    s.gems -= x.gems; s.pets[id] = 1; s.stats.pets = Object.keys(s.pets).length; s.pet = id; this.derive();
    return true;
  }
  trainPet(id: PetId): boolean {
    const lv = this.s.pets[id] ?? 0, cost = petCost(PET_BY_ID.get(id)!, lv);
    if (!lv || lv >= PET_MAX || this.s.gems < cost) return false;
    this.s.gems -= cost; this.s.pets[id] = lv + 1; this.derive();
    return true;
  }
  setPet(id: PetId | null) { if (id && !this.s.pets[id]) return; this.s.pet = id; this.derive(); }

  // ---------- 内装・スキル星 ----------
  buyDecor(id: string): boolean {
    const d = DECOR_BY_ID.get(id), s = this.s;
    if (this.main || !d || s.decor.includes(id) || s.medals < d.cost) return false;
    s.medals -= d.cost; s.decor.push(id); s.deco[d.slot] = id; s.stats.decor = s.decor.length; this.derive();
    return true;
  }
  setDecor(slot: DecorSlot, id: string | null) { if (!id) delete this.s.deco[slot]; else if (this.s.decor.includes(id) && DECOR_BY_ID.get(id)!.slot === slot) this.s.deco[slot] = id; }
  skillOpen(id: SkillId) { const r = SKILL_BY_ID.get(id)!.req; return !r || (this.s.skills[r] ?? 0) > 0; }
  buySkill(id: SkillId): boolean {
    const x = SKILL_BY_ID.get(id)!, lv = this.s.skills[id] ?? 0, cost = skillCost(x, lv);
    if (this.main || lv >= x.max || !this.skillOpen(id) || this.s.starPts < cost) return false;
    this.s.starPts -= cost; this.s.skills[id] = lv + 1; this.count('skills'); this.derive();
    return true;
  }
  /** 店長の自動購入。1秒に1回、いちばん安いものを無理のない範囲で買う */
  private autoPlay(dt: number) {
    const s = this.s, k = s.skills;
    if (!s.auto || !k.mgr) return;
    if (k.afly && this.fly && this.fly.t > 4) this.catchFly();
    if (k.afever && s.feverCd <= 0) this.startFever();
    this.autoT -= dt;
    if (this.autoT > 0) return;
    this.autoT = 1; this.autoBuying = true;
    let pick = -1, cost = s.money * 0.2;
    s.levels.forEach((_, i) => { const q = this.quote(i, 1); if (q.n && q.cost <= cost) { cost = q.cost; pick = i; } });
    if (pick >= 0) this.buyStation(pick, 1);
    if (k.mgr2) { const u = this.upgrades.find((x) => !s.upgrades.includes(x.id)); if (u && u.cost <= s.money * 0.5) this.buyUpgrade(u.id); }
    this.autoBuying = false;
  }

  // ---------- 店内イベント・常連客 ----------
  private addMedals(n: number) { const m = Math.max(1, Math.round(n * this.d.medal)); this.s.medals += m; return m; }
  startEvent(kind: EventKind) {
    if (this.main) return;
    const open = this.stations.filter((st) => this.s.levels[st.k] > 0);
    this.ev = { kind, left: EVENTS[kind].sec, k: open[Math.floor(this.rnd() * open.length)].k };
    if (kind === 'critic') this.nextCritic = true;
    if (kind === 'thief') { const dir = this.rnd() < 0.5 ? 1 : -1; this.thief = { x: dir > 0 ? -20 : 440, y: 528, t: 0, dir }; }
    this.emit({ type: 'event', kind, k: this.ev.k });
  }
  private winEvent(kind: EventKind, x: number, y: number, sec: number) {
    const money = Math.max(this.income() * sec, this.info.scale * 20), medals = this.addMedals(EVENTS[kind].medals);
    this.gain(money); this.count('events'); this.ev = null;
    this.emit({ type: 'eventWin', kind, x, y, money, medals });
  }
  private stepEvents(dt: number) {
    this.guestT -= dt * this.d.fame;
    if (this.guestT <= 0) {
      this.guestT = 32 + this.rnd() * 22;
      const pool = GUESTS.filter((g) => g.need <= this.s.best); this.nextGuest = pool[Math.floor(this.rnd() * pool.length)];
    }
    const e = this.ev;
    if (!e) {
      this.evT -= dt * this.d.fame;
      if (this.evT <= 0) { this.evT = 60 + this.rnd() * 40; this.startEvent((['group', 'critic', 'thief', 'sale'] as EventKind[])[Math.floor(this.rnd() * 4)]); }
      return;
    }
    e.left -= dt;
    if (this.thief) { const f = this.thief; f.t += dt; f.x += f.dir * dt * (54 + Math.sin(f.t * 3) * 30); f.y = 528 + Math.sin(f.t * 5) * 8; }
    if (e.left > 0) return;
    this.thief = null;
    if (e.kind === 'group' || e.kind === 'sale') this.winEvent(e.kind, 210, 440, 12); else this.ev = null;
  }
  catchThief(): boolean {
    const f = this.thief;
    if (!f) return false;
    this.thief = null; this.count('thieves'); this.winEvent('thief', f.x, f.y, 25);
    return true;
  }
  /** 待っているお客さんをタップして、次の注文にまわす */
  prioritize(c: Customer): boolean {
    if (c.pri || c.taken || (c.st !== 'wait' && c.st !== 'enter')) return false;
    c.pri = true;
    return true;
  }
  private befriend(c: Customer) {
    const g = c.guest!, before = this.s.friends[g.id] ?? 0, n = before + 1;
    this.s.friends[g.id] = n; this.count('guests');
    const h = heartsOf(n);
    if (h === heartsOf(before)) return;
    this.count('hearts'); const medals = this.addMedals(FRIEND.medals[h - 1]); this.derive();
    this.emit({ type: 'heart', guest: g, hearts: h, medals, x: c.x, y: c.y });
  }

  // ---------- 転生 ----------
  /** この周で制覇した店舗数 */
  get cleared() { return this.s.stage + (this.complete ? 1 : 0); }
  get canPrestige() { return this.cleared >= PRESTIGE.need; }
  prestigeGems(n = this.cleared) { return n < PRESTIGE.need ? 0 : Math.round((PRESTIGE.base + PRESTIGE.extra * (n - PRESTIGE.need)) * (1 + 0.25 * (this.s.skills.vein ?? 0))); }
  prestige(): number {
    if (this.main || !this.canPrestige) return 0;
    const gems = this.prestigeGems();
    this.s.starPts += prestigeStars(this.cleared);
    if (this.complete) this.count('clears'); // 制覇した店舗を移転せずに転生した場合も数える
    this.s.gems += gems; this.count('prestiges');
    this.openStage(0); this.emit({ type: 'prestige', gems });
    return gems;
  }
  private openStage(index: number) {
    const s = this.s, info = stageInfo(index);
    s.stage = index; s.best = Math.max(s.best, index); s.upgrades = []; s.fever = 0; s.feverCd = 0; s.money = seedFunds(s.vault.seed ?? 0) * info.cost;
    s.levels = info.def.dishes.map((_, i) => (i ? 0 : 1));
    this.setup();
  }

  /** 移転報酬の箱 */
  relocateReward(): Partial<Record<BoxKind, number>> {
    return this.s.stage === 0 ? { wood: 2, silver: 1 } : this.s.stage < 3 ? { silver: 2, gold: 1 } : { silver: 3, gold: 2 };
  }
  relocate(): boolean {
    if (this.main || !this.complete) return false;
    const s = this.s;
    for (const [k, n] of Object.entries(this.relocateReward())) s.boxes[k as BoxKind] += n!;
    s.gems += 20; this.count('clears');
    this.openStage(s.stage + 1);
    this.emit({ type: 'relocate' });
    return true;
  }

  /** 閉じていた時間ぶんの収益を pending に積む */
  offline(sec: number) {
    if (!(sec > 0) || this.main) return;
    const s = this.s, t = Math.min(sec, this.d.offlineCap);
    s.fever = Math.max(0, s.fever - sec); s.feverCd = Math.max(0, s.feverCd - sec); s.freeBox = Math.max(0, s.freeBox - sec);
    const money = this.income() * t * this.d.offline;
    s.pending = { sec: (s.pending?.sec ?? 0) + sec, money: (s.pending?.money ?? 0) + money };
  }
  claimOffline(double: boolean): number {
    const p = this.s.pending;
    if (!p) return 0;
    if (double) { if (this.s.gems < 20) return 0; this.s.gems -= 20; }
    const m = p.money * (double ? 2 : 1);
    this.s.money += m; this.s.pending = null;
    return m;
  }

  // ---------- シミュレーション ----------
  step(dt: number) {
    const run = this.chal;
    if (run) {
      if (run.left <= 0) { this.endChallenge(true); return; }
      run.left -= dt;
      if (run.def.mods.fever) this.s.fever = 1;
      if (run.def.mods.vip) this.nextVip = true;
    }
    const s = this.s;
    this.time += dt; s.playtime += dt;
    if (s.fever > 0) { s.fever = Math.max(0, s.fever - dt); if (s.fever === 0) this.emit({ type: 'feverEnd' }); }
    s.feverCd = Math.max(0, s.feverCd - dt);
    if (s.freeBox > 0) { s.freeBox = Math.max(0, s.freeBox - dt); if (s.freeBox === 0) this.emit({ type: 'freeBox' }); }
    for (const st of this.stations) st.bump = Math.max(0, st.bump - dt * 4);

    this.vipT -= dt * this.d.vip;
    if (this.vipT <= 0) { this.vipT = 45 + this.rnd() * 30; this.nextVip = true; }
    if (this.fly) {
      const f = this.fly;
      f.t += dt;
      f.x = 210 + Math.sin(f.t * 0.7 + f.seed) * 165; f.y = 250 + Math.sin(f.t * 1.5 + f.seed * 2) * 95 - Math.max(0, f.t - 13) * 160;
      if (f.t > 16) this.fly = null;
    } else {
      this.flyT -= dt;
      if (this.flyT <= 0) { this.flyT = run?.def.mods.fly ?? 40 + this.rnd() * 35; this.fly = { x: -50, y: 250, t: 0, seed: this.rnd() * 6 }; this.emit({ type: 'flySpawn' }); }
    }

    if (!run) { this.stepEvents(dt); this.autoPlay(dt); }
    this.spawnT -= dt;
    if (this.spawnT <= 0) this.trySpawn();
    for (const c of this.customers) this.stepCustomer(c, dt);
    this.customers = this.customers.filter((c) => !(c.st === 'leave' && c.path.length === 0));
    for (const w of this.workers) this.stepWorker(w, dt);
    for (const t of this.tips) t.t += dt;
    this.tips = this.tips.filter((t) => t.claimed || t.t < 25);
    if (this.pet) this.stepPet(this.pet, dt);
  }

  private trySpawn() {
    const used = new Set(this.customers.filter((c) => c.st !== 'leave').map((c) => c.slot));
    const crowd = this.ev?.kind === 'group', sale = this.ev?.kind === 'sale' ? this.ev.k : -1;
    for (let i = 0; i < (crowd ? 7 : this.d.slots); i++) {
      if (used.has(i)) continue;
      const open = this.stations.filter((st) => this.s.levels[st.k] > 0);
      const x = slotX(i), critic = this.nextCritic, guest = critic ? null : this.nextGuest, vip = !critic && !guest && this.nextVip;
      this.nextCritic = false; if (guest) this.nextGuest = null; if (vip) this.nextVip = false;
      this.customers.push({
        id: ++this.seq, slot: i, dish: sale >= 0 && this.rnd() < 0.6 ? sale : open[Math.floor(this.rnd() * open.length)].k, vip, look: Math.floor(this.rnd() * 1e6),
        st: 'enter', x: 210, y: 760, path: [{ x: 210, y: 590 }, { x, y: 535 }, { x, y: CUST_Y }], walk: 0, face: 1, taken: false, t: 0, happy: 0, pet: 'no',
        pri: false, guest, critic: critic ? CRITIC_WAIT : 0,
      });
      if (guest) this.emit({ type: 'guest', guest });
      if (vip && !this.chal?.def.mods.vip) this.emit({ type: 'vip' });
      this.spawnT = crowd ? 0.25 : this.d.spawn * (0.8 + this.rnd() * 0.4);
      return;
    }
  }

  private move(e: { x: number; y: number; path: P[]; walk: number; face: number }, dist: number): boolean {
    e.walk += dist;
    while (dist > 0 && e.path.length) {
      const p = e.path[0], dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy);
      if (Math.abs(dx) > 2) e.face = Math.sign(dx);
      if (l <= dist) { e.x = p.x; e.y = p.y; e.path.shift(); dist -= l; }
      else { e.x += (dx / l) * dist; e.y += (dy / l) * dist; dist = 0; }
    }
    return e.path.length === 0;
  }

  private stepCustomer(c: Customer, dt: number) {
    if (c.critic > 0 && (c.st === 'wait' || c.st === 'ordered')) {
      c.critic -= dt;
      if (c.critic <= 0) { c.critic = 0; if (this.ev?.kind === 'critic') this.ev = null; this.emit({ type: 'criticFail' }); }
    }
    c.t += dt; c.happy = Math.max(0, c.happy - dt);
    if (c.st === 'enter') { if (this.move(c, 110 * this.custSpeed * dt)) { c.st = 'wait'; c.t = 0; } }
    else if (c.st === 'leave') this.move(c, 120 * this.custSpeed * dt);
  }

  private stepWorker(w: Worker, dt: number) {
    w.boost = Math.max(0, w.boost - dt);
    const boost = w.boost > 0 ? 1.7 : 1, fever = this.s.fever > 0 ? 1.25 : 1;
    const arrived = this.move(w, 95 * this.d.move * boost * fever * dt);
    w.moving = !arrived;
    if (w.moving) w.back = w.path[0].y < w.y - 4;
    switch (w.st) {
      case 'idle': {
        const c = this.pickCustomer(w);
        if (c?.pet === 'done') { c.taken = true; w.cust = c; this.toKitchen(w); } // ペットが注文をとってくれた
        else if (c) { c.taken = true; w.cust = c; w.st = 'toCounter'; this.go(w, c.x, LANE_B); }
        break;
      }
      case 'toCounter':
        if (arrived) { w.st = 'ordering'; w.t = 0; w.dur = 0.4; w.back = false; }
        break;
      case 'ordering':
        w.t += dt * boost;
        if (w.t >= w.dur) {
          w.cust!.st = 'ordered'; this.emit({ type: 'order', x: w.x, y: w.y });
          this.toKitchen(w);
        }
        break;
      case 'queue': this.reserve(w); break;
      case 'toStation':
        if (arrived) {
          w.st = 'cooking'; w.t = 0; w.back = true;
          const instant = this.rnd() < this.d.instant;
          w.dur = instant ? 0.05 : this.cookTime(w.cust!.dish);
          if (instant) this.emit({ type: 'instant', x: w.x, y: w.y - 40 });
        }
        break;
      case 'cooking':
        w.t += dt * boost * fever;
        if (w.t >= w.dur) {
          const st = this.stations[w.cust!.dish];
          st.spots[w.spot] = null; w.carry = w.cust!.dish; w.st = 'toServe';
          this.emit({ type: 'cookDone', x: w.x, y: w.y });
          this.go(w, w.cust!.x, LANE_B);
        }
        break;
      case 'toServe':
        if (arrived) { w.st = 'serving'; w.t = 0; w.dur = 0.15; w.back = false; }
        break;
      case 'serving':
        w.t += dt * boost;
        if (w.t >= w.dur) { this.serve(w.cust!); w.cust = null; w.carry = -1; w.st = 'idle'; }
        break;
    }
  }

  private toKitchen(w: Worker) {
    if (this.reserve(w)) return;
    const st = this.stations[w.cust!.dish]; w.st = 'queue'; this.go(w, st.x + (st.x > 210 ? -46 : 46), st.lane + 8);
  }

  // ---------- ペット ----------
  private stepPet(p: PetActor, dt: number) {
    const boss = this.workers[0], speed = 175 * this.d.move * (this.s.fever > 0 ? 1.25 : 1);
    p.cd -= dt;
    if (p.st === 'follow') {
      // 主人公の通った道をそのままたどる。近づいたら止まる
      const tail = p.path[p.path.length - 1] ?? p;
      if (Math.hypot(boss.x - tail.x, boss.y - tail.y) > 5) p.path.push({ x: boss.x, y: boss.y });
      let left = 0, q: P = p; for (const n of p.path) { left += Math.hypot(n.x - q.x, n.y - q.y); q = n; }
      p.moving = left > 27;
      if (p.moving) this.move(p, Math.min(left - 26, speed * dt));
      if (p.carry > 0 && Math.hypot(boss.x - p.x, boss.y - p.y) < 34) this.deliverTip(p);
      if (p.carry > 0) return;
      const tip = this.tips.find((t) => !t.claimed);
      if (p.cd <= 0) {
        const near = (c: Customer) => Math.abs(c.x - p.x);
        const c = this.customers.filter((x) => (x.st === 'wait' || (x.st === 'enter' && x.y < 640)) && !x.taken && x.pet === 'no')
          .sort((a, b) => Number(b.st === 'wait') - Number(a.st === 'wait') || near(a) - near(b))[0];
        if (c) { c.pet = 'coming'; p.cust = c; p.st = 'toOrder'; p.path = route(p, { x: c.x, y: LANE_B + 4 }); return; }
      }
      if (tip) { tip.claimed = true; p.tip = tip; p.st = 'toTip'; p.path = route(p, { x: tip.x, y: LANE_B + 4 }); }
      return;
    }
    const arrived = this.move(p, speed * dt);
    p.moving = !arrived;
    if (!arrived) return;
    if (p.st === 'toOrder') { p.st = 'ordering'; p.t = 0; }
    else if (p.st === 'ordering') {
      if (p.cust!.st === 'enter') return; // 先回りして到着を待つ
      p.t += dt; if (p.t < 0.3) return;
      p.cust!.pet = 'done'; p.cust!.st = 'ordered'; p.cust = null; p.cd = this.d.petEvery;
      this.count('petOrders'); this.emit({ type: 'petOrder', x: p.x, y: p.y }); this.petReturn(p);
    } else { // toTip
      p.carry = p.tip!.amount; this.tips = this.tips.filter((t) => t !== p.tip); p.tip = null; this.petReturn(p);
    }
  }
  private petReturn(p: PetActor) { const w = this.workers[0]; p.st = 'follow'; p.path = route(p, { x: w.x, y: w.y }); }
  private deliverTip(p: PetActor) {
    this.gain(p.carry); this.count('petTips'); this.emit({ type: 'petTip', x: p.x, y: p.y, amount: p.carry }); p.carry = 0;
  }
  private dropPet() {
    const p = this.pet!;
    if (p.cust) p.cust.pet = 'no';
    if (p.tip) p.tip.claimed = false;
    if (p.carry) this.deliverTip(p);
    this.pet = null;
  }
  /** カウンターのチップはプレイヤーがタップしても拾える */
  grabTip(t: FloorTip): boolean {
    if (!this.tips.includes(t) || t.claimed) return false;
    this.tips = this.tips.filter((x) => x !== t); this.gain(t.amount);
    this.emit({ type: 'petTip', x: t.x, y: t.y + 20, amount: t.amount });
    return true;
  }

  private serve(c: Customer) {
    const tip = this.rnd() < this.d.tip;
    const amount = this.price(c.dish) * (c.vip ? ECON.vipMul : c.guest ? FRIEND.mul : 1) * (this.ev?.kind === 'sale' && this.ev.k === c.dish ? 5 : 1)
      * (this.rnd() < this.d.twin ? 2 : 1) * (tip ? 1 + this.d.tipMul : 1);
    this.gain(amount); this.count('served'); if (c.vip) this.count('vips');
    if (!this.main) this.master(c.dish);
    if (c.guest) this.befriend(c);
    if (c.critic > 0) { this.count('critics'); c.critic = 0; this.winEvent('critic', c.x, c.y, 40); }
    if (this.pet && this.tips.length < 6 && this.rnd() < 0.3) this.tips.push({ x: c.x, y: COUNTER_Y - 12, amount: amount * this.d.petTip, t: 0, claimed: false });
    c.st = 'leave'; c.happy = 1.6; c.t = 0;
    const side = c.x < 210 ? 135 : 285;
    c.path = [{ x: c.x + (c.x < 210 ? -14 : 14), y: 520 }, { x: side, y: 590 }, { x: side, y: 770 }];
    this.emit({ type: 'sale', x: c.x, y: COUNTER_Y - 14, amount, vip: c.vip, tip });
  }

  /** 図鑑: 提供回数を数え、節目で★とジェムを渡す */
  private master(k: number) {
    const key = dishKey(this.info.def, k), n = (this.s.mastery[key] ?? 0) + 1;
    this.s.mastery[key] = n;
    if (!MASTERY.tiers.includes(n)) return;
    const stars = starsOf(n), gems = MASTERY.gems[stars - 1];
    this.s.gems += gems; this.count('stars'); this.derive(); this.emit({ type: 'mastery', k, stars, gems });
  }

  private pickCustomer(w: Worker): Customer | null {
    let best: Customer | null = null, score = -Infinity;
    for (const c of this.customers) {
      if (c.taken || c.pet === 'coming' || (c.st !== 'wait' && c.pet !== 'done')) continue;
      const free = this.stations[c.dish].spots.includes(null);
      const v = (c.pri ? 2000 : 0) + (c.vip ? 1000 : 0) + (free ? 8 : 0) + c.t - Math.abs(c.x - w.x) / 60;
      if (v > score) { score = v; best = c; }
    }
    return best;
  }

  private reserve(w: Worker): boolean {
    const st = this.stations[w.cust!.dish], i = st.spots.indexOf(null);
    if (i < 0) return false;
    st.spots[i] = w; w.spot = i; w.st = 'toStation';
    this.go(w, st.x + spotOffset(i, st.spots.length), st.lane);
    return true;
  }

  private go(w: Worker, x: number, y: number) { w.path = route(w, { x, y }, (w.id % 4) * 3 - 3); }
}

export const spotOffset = (i: number, n: number) => (i - (n - 1) / 2) * (n === 3 ? 28 : 36);

const lane = (y: number) => (Math.abs(y - LANE_A) < Math.abs(y - LANE_B) ? 0 : 1);

/** 通路は上下2本のレーンと、それを結ぶ縦の通り道2本だけ */
export function route(from: P, to: P, jitter = 0): P[] {
  if (lane(from.y) === lane(to.y)) return [{ ...to }];
  const cost = (a: number) => Math.abs(from.x - a) + Math.abs(to.x - a);
  const a = (cost(AISLES[0]) <= cost(AISLES[1]) ? AISLES[0] : AISLES[1]) + jitter;
  return [{ x: a, y: from.y }, { x: a, y: to.y }, { ...to }];
}
function routeLength(a: P, b: P) {
  let l = 0, p = a;
  for (const q of route(a, b)) { l += Math.hypot(q.x - p.x, q.y - p.y); p = q; }
  return l;
}
