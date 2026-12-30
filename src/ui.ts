import { iconURL, lookURL } from './art';
import type { Sound } from './audio';
import {
  BRANCHES, DECOR, DECOR_SLOT, type DecorSlot, EVENTS, FRIEND, GUESTS, heartsOf, prestigeStars, skillCost, type SkillId, SKILLS,
  ACHIEVEMENTS, CHALLENGES, type Challenge, CHAL_REWARD, dishKey, LOGIN, MASTERY, SETS, starsOf, BOX_KINDS, boxOdds, BOXES, DAILY_BONUS, perkCost, PERKS, type PerkId, PET_MAX, petCost, type PetId, PETS, PRESTIGE, type Reward, type BoxKind, ECON, EFFECT_NAME, type Effect, GOALS, type IconSpec, type Item, ITEM_BY_ID, ITEM_MAX, ITEMS,
  MILESTONES, RARITY, type Slot, SLOT_NAME, stageInfo, STAGES,
} from './data';
import { fmt, fmtTime, pct } from './format';
import { type ChallengeResult, type Drop, type Game, itemPower } from './game';
import { petURL } from './pets';
import type { Renderer } from './render';
import { type BuyMode, newState, sanitize, save, SAVE_KEY, type State } from './state';

type Tab = 'cook' | 'up' | 'gear' | 'goal' | 'vault' | 'chal';
const TABS: [Tab, string, string][] = [['cook', '🍳', '料理'], ['up', '📈', '改善'], ['gear', '🎩', '装備'], ['goal', '🎯', '目標'], ['chal', '🏁', '挑戦'], ['vault', '🌈', '転生']];
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const img = (i: IconSpec, cls = '') => `<img class="${cls}" src="${iconURL(i)}" alt="">`;
const set = (el: Element, s: string) => { if (el.textContent !== s) el.textContent = s; };
const SUBS: Partial<Record<Tab, [string, string][]>> = { cook: [['station', '調理台'], ['codex', '料理図鑑'], ['guest', '常連客']], gear: [['item', '装備'], ['pet', '相棒'], ['decor', '内装']], goal: [['daily', 'デイリー'], ['ach', '実績'], ['tier', 'つみかさね']], vault: [['rebirth', '転生とパーク'], ['skill', 'スキル星']] };
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const GEM = '<i class="gemi"></i>', COIN = '<i class="coin"></i>';

function el(html: string): HTMLElement { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild as HTMLElement; }

/** クリックで1回、長押しで加速しながら連続実行。スクロール操作では発火しない */
function hold(btn: HTMLElement, fn: () => boolean) {
  let timer = 0, fired = false;
  const stop = () => { clearTimeout(timer); timer = 0; };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    fired = false; let gap = 150; stop();
    const rep = () => { fired = true; if (!fn() || !btn.isConnected) return stop(); gap = Math.max(38, gap * 0.88); timer = window.setTimeout(rep, gap); };
    timer = window.setTimeout(rep, 320);
  });
  for (const e of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(e, stop);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('click', () => { stop(); if (!fired) fn(); fired = false; });
}
function flash(e: Element, cls: string) { e.classList.remove(cls); void (e as HTMLElement).offsetWidth; e.classList.add(cls); }

function chest(kind: BoxKind): string {
  const b = BOXES[kind];
  return `<svg class="chest" viewBox="0 0 100 92" aria-hidden="true"><g stroke="#4a2a2a" stroke-width="4" stroke-linejoin="round">
  <path d="M12 42h76v40a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="${b.color}"/><path d="M24 42v46M76 42v46" stroke="${b.edge}" stroke-width="8"/>
  <path d="M12 42h76v40a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="none"/>
  <g class="lid"><path d="M8 44V30C8 14 20 6 34 6h32c14 0 26 8 26 24v14z" fill="${b.color}"/><path d="M24 44V9M76 44V9" stroke="${b.edge}" stroke-width="8"/><path d="M8 44V30C8 14 20 6 34 6h32c14 0 26 8 26 24v14z" fill="none"/></g>
  <rect x="41" y="36" width="18" height="20" rx="5" fill="#fff3b0"/><circle cx="50" cy="46" r="3" fill="#4a2a2a"/></g></svg>`;
}
const rewardHTML = (r: Reward) => (r.box ? `<i class="rw">${chest(r.box)}</i><b>x${r.n ?? 1}</b>` : `${GEM}<b>${r.gems}</b>`);
const rewardText = (r: Reward) => (r.box ? `${BOXES[r.box].name}を${r.n ?? 1}個もらった！` : `ジェムを${r.gems}個もらった！`);
const fxText = (i: Item, lv: number) => i.fx.map(([e, v]) => `${EFFECT_NAME[e]} +${pct(v * itemPower(lv))}`);

/** 料理1つ分の強化カード（パネルとポップアップで共用） */
class StationCard {
  el: HTMLElement; private q: Record<string, HTMLElement> = {}; private shown = 0;
  constructor(private ui: UI, readonly k: number) {
    const d = ui.g.info.def.dishes[k];
    this.el = el(`<div class="card dish"><div class="pic">${img(d.icon)}<b data-lv></b></div>
      <div class="info"><h3>${d.name}</h3><p class="stat"><span data-price></span><span data-time></span></p>
      <div class="bar mile"><i data-bar></i><em data-mile></em></div></div>
      <button class="buy" data-buy><small data-n></small><span>${COIN}<b data-cost></b></span></button></div>`);
    for (const n of ['lv', 'price', 'time', 'bar', 'mile', 'buy', 'n', 'cost']) this.q[n] = this.el.querySelector(`[data-${n}]`)!;
    hold(this.q.buy, () => { const ok = ui.buyDish(k); if (ok) flash(this.el, 'pulse'); else flash(this.q.buy, 'nope'); this.update(); return ok; });
    this.update();
  }
  update() {
    const g = this.ui.g, k = this.k, lv = g.s.levels[k], q = g.quote(k), T = g.info.def.target, e = this.q;
    this.el.classList.toggle('locked', lv === 0); this.el.classList.toggle('maxed', lv >= T);
    set(e.lv, lv ? `Lv.${lv}` : '🔒'); set(e.price, `💰${fmt(g.price(k))}`); set(e.time, `⏱${g.cookTime(k).toFixed(1)}秒`);
    const next = MILESTONES.find(([l]) => l > lv && l <= T), prev = [...MILESTONES].reverse().find(([l]) => l <= lv)?.[0] ?? 0;
    const goal = next?.[0] ?? T, from = Math.min(prev, goal - 1), w = lv >= T ? 1 : (lv - from) / (goal - from);
    if (w !== this.shown) { e.bar.style.width = `${w * 100}%`; this.shown = w; }
    set(e.mile, lv === 0 ? 'タップで解放' : lv >= T ? '最大レベル達成！' : next ? `Lv.${next[0]} で収入${next[1]}倍` : `目標 Lv.${T}`);
    set(e.n, lv === 0 ? '解放' : lv >= T ? '' : `+${q.n} Lv`); set(e.cost, lv >= T ? 'MAX' : fmt(q.cost));
    e.buy.classList.toggle('off', !q.ok); e.buy.classList.toggle('done', lv >= T);
    e.buy.setAttribute('aria-disabled', String(!q.ok));
  }
}

export class UI {
  tab: Tab | null = 'cook'; private sub: Partial<Record<Tab, string>> = { cook: 'station', gear: 'item', goal: 'daily', vault: 'rebirth' }; private cards: StationCard[] = []; private popCard: StationCard | null = null; private sig = '';
  private modalQ: (() => void)[] = []; private modalOpen = false; private lastFocus: HTMLElement | null = null; private closeCb: (() => void) | null = null;
  private money = 0; private rateT = 0;

  constructor(public g: Game, private r: Renderer, private snd: Sound) {
    $('nav').innerHTML = TABS.map(([id, ic, n]) => `<button data-tab="${id}"><span>${ic}</span>${n}<em hidden></em></button>`).join('');
    $('nav').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]'); if (b) { snd.play('tap'); this.openTab(b.dataset.tab as Tab); } });
    $('btnSet').onclick = () => { snd.play('tap'); if (g.chal) { this.quitChal(); return; } this.settings(); };
    $('btnMute').onclick = () => { g.s.settings.mute = !g.s.settings.mute; snd.apply(); snd.play('tap'); this.tick(); };
    $('chalHud').onclick = () => { snd.play('tap'); this.quitChal(); };
    $('stagePill').onclick = () => { snd.play('tap'); this.map(); };
    $('fever').onclick = () => { if (!g.startFever()) { snd.play('error'); this.toast(`フィーバーはあと${fmtTime(g.s.feverCd)}で使えます`); } this.tick(); };
    $('gift').onclick = () => { if (g.claimFreeBox()) this.open('wood', 1); else { snd.play('error'); this.toast(`無料の木箱まであと${fmtTime(g.s.freeBox)}`); } this.tick(); };
    $('move').onclick = () => this.confirmMove();
    $('modal').addEventListener('click', (e) => { if (e.target === $('modal') && $('modal').dataset.soft) this.close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (this.modalOpen) { if ($('modal').dataset.soft) this.close(); } else this.select(-1); } });
    g.rollDaily(localDay());
    this.money = g.s.money;
    if (!this.wide) this.tab = null;
    this.stageChanged();
  }
  get wide() { return innerWidth >= 820; }

  // ---------- 共通 ----------
  private icons = new Map<string, HTMLElement>();
  toast(msg: string, icon = '') {
    const old = this.icons.get(msg); if (old?.isConnected) { flash(old, 'again'); return; }
    const t = el(`<div class="toast">${icon ? `<span>${icon}</span>` : ''}<b></b></div>`); t.querySelector('b')!.textContent = msg;
    $('toasts').append(t); this.icons.set(msg, t);
    while ($('toasts').children.length > 3) $('toasts').firstChild!.remove();
    setTimeout(() => { t.remove(); this.icons.delete(msg); }, 2600);
  }
  modal(html: string, o: { soft?: boolean; cls?: string; init?: (m: HTMLElement) => void; onClose?: () => void } = {}) {
    const show = () => {
      this.modalOpen = true; this.closeCb = o.onClose ?? null; this.lastFocus = document.activeElement as HTMLElement;
      const m = $('modal'); m.innerHTML = `<div class="dialog ${o.cls ?? ''}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
      if (o.soft) m.dataset.soft = '1'; else delete m.dataset.soft;
      m.hidden = false; const d = m.firstElementChild as HTMLElement;
      d.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { this.snd.play('tap'); this.close(); }));
      o.init?.(d); d.focus({ preventScroll: true });
    };
    if (this.modalOpen) this.modalQ.push(show); else show();
  }
  close() {
    $('modal').hidden = true; $('modal').innerHTML = ''; this.modalOpen = false; this.lastFocus?.focus?.({ preventScroll: true });
    const cb = this.closeCb; this.closeCb = null; cb?.();
    if (!this.modalOpen) this.modalQ.shift()?.();
  }

  buyDish(k: number): boolean {
    const ok = this.g.buyStation(k);
    if (!ok) this.snd.play('error');
    this.hud(); return ok;
  }
  setBuy(m: BuyMode) { this.g.s.settings.buy = m; this.snd.play('tap'); this.syncBuy(); this.tick(); }
  private syncBuy() { document.querySelectorAll<HTMLElement>('[data-mode]').forEach((b) => { const on = b.dataset.mode === String(this.g.s.settings.buy); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }
  private seg(): HTMLElement {
    const s = el(`<div class="seg" role="group" aria-label="まとめ買い">${[1, 10, 'max'].map((m) => `<button data-mode="${m}">${m === 'max' ? 'MAX' : 'x' + m}</button>`).join('')}</div>`);
    s.addEventListener('click', (e) => { const m = (e.target as HTMLElement).dataset.mode; if (m) this.setBuy(m === 'max' ? 'max' : m === '10' ? 10 : 1); });
    return s;
  }

  /** キャンバス上のステーションを選択してポップアップを出す（-1で閉じる） */
  select(k: number) {
    this.r.selected = k; const p = $('pop');
    if (k < 0) { p.hidden = true; this.popCard = null; return; }
    if (!this.wide) this.setTab(null);
    this.popCard = new StationCard(this, k); p.replaceChildren(this.popCard.el, this.seg()); p.hidden = false; this.syncBuy(); this.place();
  }
  place() {
    const k = this.r.selected, p = $('pop'); if (k < 0 || p.hidden) return;
    const st = this.g.stations[k], pos = this.r.toScreen(st.x, st.y + 26), w = p.offsetWidth, h = p.offsetHeight;
    const x = Math.max(8, Math.min(this.r.w - w - 8, pos.x - w / 2));
    p.style.transform = `translate(${x}px,${Math.min(pos.y, this.r.h - h - 8)}px)`; p.style.setProperty('--tip', `${pos.x - x}px`);
  }

  // ---------- パネル ----------
  openTab(t: Tab) { if (this.g.chal && t !== 'cook' && t !== 'up') { this.toast('チャレンジ中は「料理」と「改善」だけ使えます', '🏁'); return; } if (!this.wide && this.tab === t) this.setTab(null); else { this.select(-1); this.setTab(t); } }
  setTab(t: Tab | null) {
    this.tab = t; $('side').classList.toggle('open', t !== null);
    document.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    this.sig = ''; if (t) { $('panel').scrollTop = 0; this.panel(); }
  }
  layout() { if (this.wide && this.tab === null) this.setTab('cook'); this.place(); }
  private signature(): string {
    const s = this.g.s;
    switch (this.tab) {
      case 'cook': return 'cook' + s.stage + !!this.g.chal + this.sub.cook + (this.sub.cook === 'codex' ? s.stats.stars : this.sub.cook === 'guest' ? JSON.stringify(s.friends) : '');
      case 'chal': return 'chal' + JSON.stringify([s.chal, s.best]);
      case 'up': return 'up' + s.stage + !!this.g.chal + ':' + s.upgrades.length;
      case 'gear': return 'gear' + this.sub.gear + JSON.stringify(this.sub.gear === 'decor' ? [s.medals, s.decor, s.deco] : this.sub.gear === 'pet' ? [s.pets, s.pet, this.g.petUnlocked('ham')] : [s.items, s.equipped, s.boxes, s.pet, s.vault]);
      case 'goal': return 'goal' + this.sub.goal + JSON.stringify([s.claimed, s.ach, s.daily.day, s.daily.done, s.daily.bonus]);
      case 'vault': return 'vault' + this.sub.vault + JSON.stringify([s.skills, s.starPts, s.auto, s.vault, s.stats.prestiges, this.g.cleared]);
      default: return '';
    }
  }
  private panel() {
    const sig = this.signature(); if (!this.tab) return;
    if (sig !== this.sig) {
      this.sig = sig; const p = $('panel'), h = $('panelHead'); this.cards = [];
      const head = (t: string, extra?: HTMLElement) => { h.innerHTML = `<h2>${t}</h2>`; if (extra) h.append(extra); const x = el('<button class="round x" aria-label="閉じる">✕</button>'); x.onclick = () => this.setTab(null); h.append(x); };
      if (this.tab === 'cook' && this.sub.cook === 'codex' && !this.g.chal) { head('料理図鑑'); this.codexPanel(p); }
      else if (this.tab === 'cook' && this.sub.cook === 'guest' && !this.g.chal) { head('常連客'); this.guestPanel(p); }
      else if (this.tab === 'chal') { head('チャレンジ営業'); this.chalPanel(p); }
      else if (this.tab === 'cook') { head('料理', this.seg()); this.cards = this.g.stations.map((st) => new StationCard(this, st.k)); p.replaceChildren(...this.cards.map((c) => c.el)); this.syncBuy(); }
      else if (this.tab === 'up') { head('店舗の改善'); this.upPanel(p); }
      else if (this.tab === 'gear') { head({ pet: '相棒', decor: '内装' }[this.sub.gear!] ?? '装備とガチャ'); if (this.sub.gear === 'decor') this.decorPanel(p); else if (this.sub.gear === 'pet') this.petPanel(p); else this.gearPanel(p); }
      else if (this.tab === 'vault') { if (this.sub.vault === 'skill') { head('スキル星'); this.skillPanel(p); } else { head('転生と永続パーク'); this.vaultPanel(p); } }
      else { head('目標'); if (this.sub.goal === 'daily') this.dailyPanel(p); else if (this.sub.goal === 'ach') this.achPanel(p); else this.goalPanel(p); }
      const subs = SUBS[this.tab];
      if (subs && !this.g.chal) {
        const cur = this.sub[this.tab], bar = el(`<div class="seg subs" role="group">${subs.map(([id, n]) => `<button data-sub="${id}" class="${id === cur ? 'on' : ''}" aria-pressed="${id === cur}">${n}<em hidden></em></button>`).join('')}</div>`);
        bar.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-sub]'); if (b && this.tab) { this.snd.play('tap'); this.sub[this.tab] = b.dataset.sub!; p.scrollTop = 0; this.panel(); } });
        p.prepend(bar);
      }
    }
    this.panelTick();
  }
  private upPanel(p: HTMLElement) {
    const g = this.g, own = g.upgrades.filter((u) => g.s.upgrades.includes(u.id)), rest = g.upgrades.filter((u) => !g.s.upgrades.includes(u.id) && !g.upgradeBanned(u));
    p.innerHTML = rest.map((u) => `<div class="card up">${img(u.icon, 'ic')}<div class="info"><h3>${u.name}</h3><p>${u.desc}</p></div><button class="buy" data-up="${u.id}"><span>${COIN}<b>${fmt(u.cost)}</b></span></button></div>`).join('')
      + (rest.length ? '' : `<p class="empty">${g.chal?.def.mods.upgrades === false ? 'このチャレンジでは改善を使えません' : 'この店舗の改善はすべて完了！'}</p>`)
      + `<h3 class="sub">購入済み ${own.length} / ${g.upgrades.length}</h3><div class="owned">${own.map((u) => `<span title="${u.name}：${u.desc}">${img(u.icon)}</span>`).join('')}</div>`;
    p.querySelectorAll<HTMLElement>('[data-up]').forEach((b) => b.addEventListener('click', () => {
      if (!g.buyUpgrade(b.dataset.up!)) { this.snd.play('error'); flash(b, 'nope'); return; }
      const top = p.scrollTop; this.tick(); p.scrollTop = top;
    }));
  }
  private gearPanel(p: HTMLElement) {
    const g = this.g, s = g.s, eff = g.d.gear;
    const slot = (k: Slot) => { const id = s.equipped[k], it = id ? ITEM_BY_ID.get(id)! : null; return `<button class="slot ${it ? 'r' + it.rarity : ''}" ${it ? `data-item="${it.id}"` : 'disabled'}>${it ? img(it.icon) + `<b>Lv.${s.items[it.id]}</b>` : `<span>${SLOT_NAME[k]}</span>`}</button>`; };
    const bonus = (Object.keys(EFFECT_NAME) as Effect[]).filter((e) => eff[e]).map((e) => `<li>${EFFECT_NAME[e]}<b>+${pct(eff[e])}</b></li>`).join('');
    const owned = Object.keys(s.items).sort((a, b) => ITEM_BY_ID.get(b)!.rarity - ITEM_BY_ID.get(a)!.rarity || (a < b ? -1 : 1));
    p.innerHTML = `<div class="chests">${BOX_KINDS.map((k) => `<div class="chestCard"><div class="cwrap">${chest(k)}${s.boxes[k] ? `<em>${s.boxes[k]}</em>` : ''}</div><b>${BOXES[k].name}</b>
      <button class="buy ${s.boxes[k] ? '' : 'off'}" data-open="${k}">${s.boxes[k] > 1 ? `全部開ける` : '開ける'}</button><button class="gembuy" data-gem="${k}">${GEM}${BOXES[k].gems}</button></div>`).join('')}</div>
      <button class="link" data-odds>排出率を見る</button>
      <div class="hero"><canvas id="avatar" width="240" height="280"></canvas><div><div class="slots">${(['hat', 'outfit', 'tool'] as Slot[]).map(slot).join('')}</div>
      <ul class="bonus">${bonus || '<li>箱を開けて装備を手に入れよう</li>'}<li>図鑑ボーナス 利益<b>+${owned.length}%</b></li>${s.stage ? `<li>店舗ブランド 利益<b>+${pct(ECON.starBonus * s.stage)}</b></li>` : ''}${s.stats.prestiges ? `<li>転生ボーナス 利益<b>+${pct(PRESTIGE.bonus * s.stats.prestiges)}</b></li>` : ''}</ul></div></div>
      ${g.activeSets().map((q) => `<div class="setb on"><b>${q.set.name}セット ${q.n}/3</b><span>${EFFECT_NAME[q.set.fx2[0]]} +${pct(q.set.fx2[1])}${q.n === 3 ? `・${EFFECT_NAME[q.set.fx3[0]]} +${pct(q.set.fx3[1])}` : ''}</span></div>`).join('')}
      <button class="link" data-sets>セット効果の一覧</button>
      <div class="row"><h3 class="sub">持ちもの ${owned.length} / ${ITEMS.length}</h3><button class="mini" data-best ${owned.length ? '' : 'disabled'}>最強装備</button></div>
      <div class="inv">${owned.map((id) => { const it = ITEM_BY_ID.get(id)!; return `<button class="slot r${it.rarity} ${s.equipped[it.slot] === id ? 'eq' : ''}" data-item="${id}" aria-label="${it.name}">${img(it.icon)}<b>Lv.${s.items[id]}</b></button>`; }).join('')}${ITEMS.filter((i) => !s.items[i.id]).map((i) => `<span class="slot unk r${i.rarity}">？</span>`).join('')}</div>`;
    p.querySelectorAll<HTMLElement>('[data-open]').forEach((b) => (b.onclick = () => { const k = b.dataset.open as BoxKind; if (s.boxes[k]) this.open(k, s.boxes[k]); else { this.snd.play('error'); this.toast(`${BOXES[k].name}を持っていません`); } }));
    p.querySelectorAll<HTMLElement>('[data-gem]').forEach((b) => (b.onclick = () => { const k = b.dataset.gem as BoxKind; if (g.buyBox(k)) this.open(k, 1); else { this.snd.play('error'); flash(b, 'nope'); this.toast('ジェムが足りません。目標を達成して集めよう'); } }));
    p.querySelectorAll<HTMLElement>('[data-item]').forEach((b) => (b.onclick = () => { this.snd.play('tap'); this.itemInfo(b.dataset.item!); }));
    p.querySelector<HTMLElement>('[data-best]')!.onclick = () => { g.equipBest(); this.snd.play('upgrade'); this.tick(); };
    p.querySelector<HTMLElement>('[data-sets]')!.onclick = () => { this.snd.play('tap'); this.modal(`<h2>セット効果</h2><div class="sets">${SETS.map((t) => `<div class="setb"><b>${t.name}</b><div>${t.items.map((i) => { const it = ITEM_BY_ID.get(i)!, h = !!s.items[i]; return `<i class="slot r${it.rarity} ${h ? '' : 'no'}" title="${it.name}">${img(it.icon)}</i>`; }).join('')}</div><span>2つ：${EFFECT_NAME[t.fx2[0]]} +${pct(t.fx2[1])}<br>3つ：さらに${EFFECT_NAME[t.fx3[0]]} +${pct(t.fx3[1])}</span></div>`).join('')}</div><button class="big" data-close>とじる</button>`, { soft: true }); };
    p.querySelector<HTMLElement>('[data-odds]')!.onclick = () => this.modal(`<h2>排出率</h2><table class="odds"><tr><th></th>${RARITY.map((r) => `<th style="color:${r.color}">${r.name}</th>`).join('')}</tr>${BOX_KINDS.map((k) => `<tr><th>${BOXES[k].name}</th>${boxOdds(k, g.s.vault.luck ?? 0).map((o) => `<td>${Math.round(o * 10) / 10}%</td>`).join('')}</tr>`).join('')}</table><p>同じ装備が出るとレベルが上がり、効果が25%ずつ伸びます（最大Lv.${ITEM_MAX}）。最大後はジェムに変わります。</p><button class="big" data-close>とじる</button>`, { soft: true });
  }
  private itemInfo(id: string) {
    const g = this.g, it = ITEM_BY_ID.get(id)!, lv = g.s.items[id], on = g.s.equipped[it.slot] === id;
    this.modal(`<div class="prize r${it.rarity}">${img(it.icon)}</div><small class="rar" style="background:${RARITY[it.rarity].color}">${RARITY[it.rarity].name}・${SLOT_NAME[it.slot]}</small><h2>${it.name} Lv.${lv}</h2><p>${fxText(it, lv).join('<br>')}</p>${SETS.filter((t) => t.items.includes(id)).map((t) => `<p class="fine">「${t.name}」セットの装備</p>`).join('')}
      <div class="btns"><button class="big sec" data-close>とじる</button><button class="big" data-eq>${on ? 'はずす' : '装備する'}</button></div>`,
      { soft: true, init: (d) => { d.querySelector<HTMLElement>('[data-eq]')!.onclick = () => { g.equip(id); this.snd.play('upgrade'); this.close(); this.tick(); }; } });
  }
  private goalPanel(p: HTMLElement) {
    p.innerHTML = GOALS.map((x) => { const q = this.g.goal(x.id); return `<div class="card goal" data-g="${x.id}"><span class="ic">${x.icon}</span><div class="info"><h3>${x.name.replace('{n}', q.need.toLocaleString())}</h3><div class="bar mile"><i></i><em></em></div></div><button class="buy" data-claim="${x.id}">${q.done ? '制覇' : `<span>${GEM}<b>${q.gems}</b></span>`}</button></div>`; }).join('');
    p.querySelectorAll<HTMLElement>('[data-claim]').forEach((b) => (b.onclick = () => {
      const n = this.g.claimGoal(b.dataset.claim as never); if (n) { this.snd.play('gem'); this.toast(`ジェムを${n}個もらった！`, '💎'); flash($('gem'), 'bump'); } else { this.snd.play('error'); flash(b, 'nope'); } this.tick();
    }));
  }
  private dailyPanel(p: HTMLElement) {
    const g = this.g, d = g.s.daily;
    p.innerHTML = `<p class="note">毎日0時に更新・あと<b data-left></b></p>` + d.ids.map((id) => { const q = g.mission(id); return `<div class="card goal" data-m="${id}"><span class="ic">${q.m.icon}</span><div class="info"><h3>${q.m.name}</h3><div class="bar mile"><i></i><em></em></div></div><button class="buy">${q.done ? '達成！' : `<span>${GEM}<b>${q.m.gems}</b></span>`}</button></div>`; }).join('')
      + `<div class="card goal all" data-all><span class="ic">🎉</span><div class="info"><h3>今日のミッションを全部達成</h3><div class="bar mile"><i></i><em></em></div></div><button class="buy">${d.bonus ? '受取済み' : `<span>${rewardHTML({ box: DAILY_BONUS.box })}</span><span>${GEM}<b>${DAILY_BONUS.gems}</b></span>`}</button></div>`;
    p.querySelectorAll<HTMLElement>('[data-m]').forEach((c) => { const b = c.querySelector<HTMLElement>('.buy')!; b.onclick = () => { const n = g.claimMission(c.dataset.m!); this.claimed(b, n ? `ジェムを${n}個もらった！` : ''); }; });
    const b = p.querySelector<HTMLElement>('[data-all] .buy')!; b.onclick = () => this.claimed(b, g.claimDailyBonus() ? `${BOXES[DAILY_BONUS.box].name}とジェム${DAILY_BONUS.gems}個をもらった！` : '');
  }
  private claimed(b: HTMLElement, msg: string) {
    if (msg) { this.snd.play('gem'); this.toast(msg, '🎁'); flash($('gem'), 'bump'); save(this.g.persist); } else { this.snd.play('error'); flash(b, 'nope'); }
    this.tick();
  }
  private achPanel(p: HTMLElement) {
    const g = this.g, own = (id: string) => g.s.ach.includes(id), list = [...ACHIEVEMENTS].sort((a, b) => Number(own(a.id)) - Number(own(b.id)));
    p.innerHTML = `<p class="note">達成した実績 <b>${g.s.ach.length} / ${ACHIEVEMENTS.length}</b></p>` + list.map((a) => `<div class="card goal ${own(a.id) ? 'got' : ''}" data-a="${a.id}"><span class="ic">${a.icon}</span><div class="info"><h3>${a.name}</h3><div class="bar mile"><i></i><em></em></div></div><button class="buy">${own(a.id) ? '達成！' : `<span>${rewardHTML(a.reward)}</span>`}</button></div>`).join('');
    p.querySelectorAll<HTMLElement>('[data-a]').forEach((c) => { const b = c.querySelector<HTMLElement>('.buy')!; b.onclick = () => { if (own(c.dataset.a!)) return; const r = g.claimAch(c.dataset.a!); this.claimed(b, r ? rewardText(r) : ''); }; });
  }
  private petPanel(p: HTMLElement) {
    const g = this.g, s = g.s;
    p.innerHTML = `<p class="note">相棒は主人公のあとをついて歩き、注文とりとチップ運びを手伝います</p>` + PETS.map((x) => {
      const lv = s.pets[x.id] ?? 0, on = s.pet === x.id, l = Math.max(1, lv), pw = itemPower(l), open = g.petUnlocked(x.id);
      const act = !lv ? `<button class="buy" data-buy="${x.id}" ${open ? '' : 'disabled'}>${!open ? '<small>1店舗目<br>クリアで</small>' : x.gems ? `<small>むかえる</small><span>${GEM}<b>${x.gems}</b></span>` : '無料！'}</button>`
        : `<div class="acts"><button class="mini ${on ? 'on' : ''}" data-eq="${x.id}">${on ? 'おるすばん' : 'つれていく'}</button><button class="buy ${lv >= PET_MAX ? 'done' : ''}" data-train="${x.id}">${lv >= PET_MAX ? 'MAX' : `<small>そだてる</small><span>${GEM}<b>${petCost(x, lv)}</b></span>`}</button></div>`;
      return `<div class="card pet ${on ? 'on' : ''} ${lv ? '' : 'yet'}"><div class="pic"><img src="${petURL(x.id)}" alt=""><b>${lv ? `Lv.${lv}` : '???'}</b></div><div class="info"><h3>${x.name}</h3><p>${x.line}</p><p class="fx">注文 ${(x.every * (1 - 0.05 * (l - 1)) * (1 - 0.06 * (s.vault.pet ?? 0))).toFixed(1)}秒ごと<br>チップ 売上の${Math.round(x.tip * pw * 100)}%<br>${EFFECT_NAME[x.fx[0]]} +${pct(x.fx[1] * pw)}</p></div>${act}</div>`;
    }).join('');
    const poor = (b: HTMLElement) => { this.snd.play('error'); flash(b, 'nope'); this.toast('ジェムが足りません。目標を達成して集めよう'); };
    p.querySelectorAll<HTMLElement>('[data-buy]').forEach((b) => (b.onclick = () => { const x = PETS.find((q) => q.id === b.dataset.buy)!; if (!g.buyPet(x.id)) return poor(b); this.snd.play('unlock'); this.toast(`${x.name}が相棒になった！`, '🐾'); this.r.petJoy = 3; save(s); this.tick(); }));
    p.querySelectorAll<HTMLElement>('[data-train]').forEach((b) => (b.onclick = () => { const id = b.dataset.train as PetId; if (s.pets[id]! >= PET_MAX) return; if (!g.trainPet(id)) return poor(b); this.snd.play('upgrade'); this.r.petJoy = 1.5; this.tick(); }));
    p.querySelectorAll<HTMLElement>('[data-eq]').forEach((b) => (b.onclick = () => { const id = b.dataset.eq as PetId; g.setPet(s.pet === id ? null : id); this.snd.play('tap'); this.r.petJoy = 1.5; this.tick(); }));
  }
  // ---------- 料理図鑑 ----------
  private codexPanel(p: HTMLElement) {
    const s = this.g.s;
    p.innerHTML = `<p class="note">料理を届けるほど★が増え、その料理の価格が★ごとに<b>永続+${pct(MASTERY.bonus)}</b>。<br>集めた★ <b>${s.stats.stars} / ${STAGES.reduce((a, d) => a + d.dishes.length, 0) * 5}</b>（全体の利益+${pct(MASTERY.global * s.stats.stars)}）</p>` + STAGES.map((d, i) => {
      const open = i <= s.best;
      return `<h3 class="sub">${open ? `${d.emoji} ${d.name}` : '🔒 ？？？'}</h3><div class="codex">${d.dishes.map((x, k) => `<div class="${open ? '' : 'no'}" data-c="${dishKey(d, k)}">${img(x.icon)}<b>${open ? x.name : '？'}</b><span></span><small></small></div>`).join('')}</div>`;
    }).join('');
  }
  private codexTick() {
    $('panel').querySelectorAll<HTMLElement>('[data-c]').forEach((c) => { const n = this.g.s.mastery[c.dataset.c!] ?? 0, st = starsOf(n), nx = MASTERY.tiers[st]; set(c.querySelector('span')!, '★'.repeat(st) + '☆'.repeat(5 - st)); set(c.querySelector('small')!, nx ? `${n.toLocaleString()} / ${nx.toLocaleString()}` : '極めた！'); });
  }

  // ---------- 常連客・内装・スキル星 ----------
  private guestPanel(p: HTMLElement) {
    const s = this.g.s, all = GUESTS.length * FRIEND.tiers.length;
    p.innerHTML = `<p class="note">ときどき来て${FRIEND.mul}倍払ってくれるお客さん。<br>ハートごとに<b>永続ボーナス</b>とメダル！<br>集めたハート <b>♥${s.stats.hearts} / ${all}</b></p>` + GUESTS.map((g) => {
      const n = s.friends[g.id] ?? 0, h = heartsOf(n), nx = FRIEND.tiers[h];
      if (!n) return `<div class="card guest no"><div class="pic"><img src="${lookURL(g.id, g.look)}" alt=""></div><div class="info"><h3>？？？</h3><p>${g.need <= s.best ? 'まだ出会っていません。お店を開けて待とう' : `${STAGES[g.need].name}まで進むと来店`}</p></div></div>`;
      return `<div class="card guest"><div class="pic"><img src="${lookURL(g.id, g.look)}" alt=""></div><div class="info"><h3>${g.name}</h3><p>${g.line}</p><p class="ht"><b>${'♥'.repeat(h)}</b>${'♡'.repeat(5 - h)} <small>${nx ? `来店 ${n} / ${nx}` : `大親友！ 来店 ${n}`}</small></p><p class="fx">${EFFECT_NAME[g.fx[0]]} +${pct(g.fx[1] * h)}</p></div></div>`;
    }).join('');
  }
  private decorPanel(p: HTMLElement) {
    const g = this.g, s = g.s;
    p.innerHTML = `<div class="medal"><span>🏅</span><b>${s.medals}</b><p>常連客と店内イベントでもらえます</p></div><p class="note">効果は持っているだけで全部たまります。飾るものは好みで選べます</p>` + (Object.keys(DECOR_SLOT) as DecorSlot[]).map((k) => `<h3 class="sub">${DECOR_SLOT[k]}</h3><div class="decor">${DECOR.filter((d) => d.slot === k).map((d) => {
      const own = s.decor.includes(d.id), on = s.deco[k] === d.id;
      return `<button data-d="${d.id}" class="${on ? 'on' : own ? 'own' : d.cost > s.medals ? 'poor' : ''}" aria-pressed="${on}">${k === 'floor' || k === 'rug' ? `<i class="sw2" style="--a:${d.colors[0]};--b:${d.colors[1]}"></i>` : img(d.icon)}<b>${d.name}</b><small>${EFFECT_NAME[d.fx[0]]} +${pct(d.fx[1])}</small><em>${on ? '飾り中' : own ? '飾る' : `🏅${d.cost}`}</em></button>`;
    }).join('')}</div>`).join('');
    p.querySelectorAll<HTMLElement>('[data-d]').forEach((b) => (b.onclick = () => {
      const d = DECOR.find((x) => x.id === b.dataset.d)!, top = p.scrollTop;
      if (s.decor.includes(d.id)) { g.setDecor(d.slot, s.deco[d.slot] === d.id ? null : d.id); this.snd.play('tap'); }
      else if (g.buyDecor(d.id)) { this.snd.play('unlock'); this.toast(`${d.name}を飾りました！`, d.icon); save(g.persist); }
      else { this.snd.play('error'); flash(b, 'nope'); this.toast(`メダルがあと${d.cost - s.medals}枚必要です`, '🏅'); return; }
      this.tick(); p.scrollTop = top;
    }));
  }
  private skillPanel(p: HTMLElement) {
    const g = this.g, s = g.s;
    p.innerHTML = `<div class="medal star2"><span>⭐</span><b>${s.starPts}</b><p>転生するともらえます。多くの店舗を制覇してから転生するほど増えます</p></div>${s.skills.mgr ? `<label class="sw"><span>店長の自動化をオンにする</span><input type="checkbox" id="set-auto" ${s.auto ? 'checked' : ''}><i></i></label>` : ''}
      <div class="tree">${BRANCHES.map((n, b) => `<div><h3>${n}</h3>${SKILLS.filter((x) => x.branch === b).map((x) => { const lv = s.skills[x.id] ?? 0, open = g.skillOpen(x.id), mx = lv >= x.max, can = open && !mx && s.starPts >= skillCost(x, lv); return `<button data-s="${x.id}" class="${lv ? 'got' : ''} ${open ? '' : 'lock'} ${can ? 'can' : ''}">${img(open ? x.icon : '🔒')}<b>${x.name}</b><small>${mx ? 'MAX' : open ? `⭐${skillCost(x, lv)}` : '？'}</small>${lv && x.max > 1 ? `<em>${lv}</em>` : ''}</button>`; }).join('')}</div>`).join('')}</div>`;
    const a = p.querySelector<HTMLInputElement>('#set-auto'); if (a) a.onchange = () => { s.auto = a.checked; this.snd.play('tap'); };
    p.querySelectorAll<HTMLElement>('[data-s]').forEach((b) => (b.onclick = () => {
      const x = SKILLS.find((q) => q.id === b.dataset.s)!, lv = s.skills[x.id] ?? 0, open = g.skillOpen(x.id), mx = lv >= x.max, req = SKILLS.find((q) => q.id === x.req); this.snd.play('tap');
      this.modal(`<div class="moon">${x.icon}</div><h2>${x.name}</h2>${lv ? `<p>いま：${x.desc(lv)}</p>` : ''}${mx ? '' : `<p>${lv ? 'つぎ：' : ''}${x.desc(lv + 1)}</p>`}${open ? '' : `<p class="fine">先に「${req!.name}」の習得が必要です</p>`}<div class="btns"><button class="big sec" data-close>とじる</button>${mx || !open ? '' : `<button class="big ${s.starPts < skillCost(x, lv) ? 'off' : ''}" data-learn>⭐${skillCost(x, lv)} で習得</button>`}</div>`,
        { soft: true, init: (d) => { const l = d.querySelector<HTMLElement>('[data-learn]'); if (l) l.onclick = () => { if (!g.buySkill(x.id as SkillId)) { this.snd.play('error'); flash(l, 'nope'); this.toast('スキル星が足りません。転生で集めよう', '⭐'); return; } this.snd.play('milestone'); save(g.persist); this.close(); this.toast(`${x.name}を習得！`, '🌠'); this.tick(); }; } });
    }));
  }

  // ---------- チャレンジ営業 ----------
  private score(c: Challenge, v: number) { return c.score === 'earned' ? `💰${fmt(v)}` : `${Math.floor(v)}${c.score === 'served' ? '皿' : '匹'}`; }
  private chalPanel(p: HTMLElement) {
    const g = this.g, s = g.s, total = Object.values(s.chal).reduce((a, q) => a + q.stars, 0);
    p.innerHTML = `<p class="note">2分間の特別ルール営業。装備・パーク・相棒は使えない実力勝負！<br>本店は待っているあいだも営業を続けます　<b>★${total} / ${CHALLENGES.length * 3}</b></p>` + CHALLENGES.map((c) => {
      const open = g.chalUnlocked(c), q = s.chal[c.id], n = q?.stars ?? 0, gs = g.chalGoals(c);
      return `<div class="card chal ${open ? '' : 'no'}"><div class="pic">${img(c.icon)}</div><div class="info"><h3>${open ? c.name : '？？？'}</h3><p>${open ? c.rule : `${STAGES[c.stage].name}を制覇すると解放`}</p>${open ? `<div class="gs">${gs.map((v, i) => `<span class="${i < n ? 'on' : ''}">★ ${this.score(c, v)}</span>`).join('')}</div>${q ? `<p>自己ベスト ${this.score(c, q.best)}</p>` : ''}` : ''}</div>${open ? `<button class="buy" data-go="${c.id}">${n < 3 ? `<small>★${n + 1}で</small><span>${rewardHTML(CHAL_REWARD[n])}</span>` : '再挑戦'}</button>` : '<span class="lk">🔒</span>'}</div>`;
    }).join('');
    p.querySelectorAll<HTMLElement>('[data-go]').forEach((b) => (b.onclick = () => {
      const c = CHALLENGES.find((x) => x.id === b.dataset.go)!, gs = g.chalGoals(c); this.snd.play('tap');
      this.modal(`<div class="moon">${c.icon}</div><h2>${c.name}</h2><p>${c.rule}</p><div class="gl">${gs.map((v, i) => `<div><b>${'★'.repeat(i + 1)}</b>${this.score(c, v)}<span>${rewardHTML(CHAL_REWARD[i])}</span></div>`).join('')}</div><p class="fine">制限時間 ${fmtTime(c.sec)}・${STAGES[c.stage].name}</p><div class="btns"><button class="big sec" data-close>やめる</button><button class="big" data-start>スタート！</button></div>`,
        { soft: true, init: (d) => { d.querySelector<HTMLElement>('[data-start]')!.onclick = () => { this.close(); this.wipe(c.icon, () => { save(g.persist); this.r.clear(); if (g.startChallenge(c)) { this.sub.cook = 'station'; this.tab = this.wide ? 'cook' : null; this.stageChanged(); this.snd.fever = !!c.mods.fever; this.toast('営業スタート！', '🏁'); } }); }; } });
    }));
  }
  private chalHud() {
    const run = this.g.chal!, sc = this.g.chalScore(), gs = this.g.chalGoals(run.def), n = gs.filter((v) => sc >= v).length;
    set($('chalT'), fmtTime(run.left)); $('chalHud').classList.toggle('hurry', run.left < 15);
    set($('chalS'), this.score(run.def, sc)); set($('chalG'), '★'.repeat(n) + '☆'.repeat(3 - n) + (n < 3 ? ` 次 ${this.score(run.def, gs[n])}` : ' 達成！'));
  }
  private quitChal() {
    this.modal(`<h2>チャレンジをやめますか？</h2><p>今回の記録は残りません</p><div class="btns"><button class="big sec" data-close>つづける</button><button class="big danger" data-quit>やめる</button></div>`,
      { soft: true, init: (d) => { d.querySelector<HTMLElement>('[data-quit]')!.onclick = () => { if (this.g.chal) { this.g.endChallenge(false); this.snd.fever = false; this.r.clear(); this.stageChanged(); } this.close(); this.setTab('chal'); }; } });
  }
  chalResult(r: ChallengeResult) {
    if (this.modalOpen) this.close();
    this.modal(`<h2>${r.def.name}</h2><div class="stars">${[1, 2, 3].map((i) => `<i class="${i <= r.stars ? 'on' : ''}" style="animation-delay:${i * 0.18}s">★</i>`).join('')}</div><div class="sum"><b>${this.score(r.def, r.score)}</b></div><p>${r.record && r.before ? '自己ベスト更新！' : r.stars === 3 ? '完ぺきな営業でした！' : r.stars ? 'おみごと！' : 'もう少し！ 強化の順番を変えてみよう'}</p>
      ${r.rewards.length ? `<div class="rews">${r.rewards.map((x) => `<span>${rewardHTML(x)}</span>`).join('')}</div>` : ''}<button class="big" data-close>とじる</button>`, { onClose: () => this.setTab('chal') });
  }

  // ---------- ログインボーナス ----------
  private login() {
    const g = this.g, n = g.s.login.count % LOGIN.length, r = g.claimLogin(localDay()); if (!r) return;
    save(g.persist); this.snd.play('gem');
    this.modal(`<h2>ログインボーナス</h2><p>通算 ${g.s.login.count}日目</p><div class="login">${LOGIN.map((x, i) => `<div class="${i < n ? 'done' : i === n ? 'now' : ''}"><small>${i + 1}日目</small>${rewardHTML(x)}</div>`).join('')}</div><p>${rewardText(r)}</p><button class="big" data-close>やった！</button>`, { soft: true });
  }

  private vaultPanel(p: HTMLElement) {
    const g = this.g, s = g.s, can = g.canPrestige, left = PRESTIGE.need - g.cleared;
    p.innerHTML = `<div class="rebirth ${can ? 'can' : ''}"><h3>🌈 転生</h3><p>${can ? `いま転生すると<strong>${GEM}${g.prestigeGems()}</strong><br>もう1店舗制覇すると ${GEM}${g.prestigeGems(g.cleared + 1)}` : `5店舗目（寿司レストラン）を制覇すると、最初の店からやり直すかわりに ${GEM}${PRESTIGE.base} を獲得できます。あと${left}店舗`}</p>
      <div class="pips">${Array.from({ length: PRESTIGE.need }, (_, i) => `<i class="${i < g.cleared ? 'on' : ''}">${STAGES[i].emoji}</i>`).join('')}</div>
      ${can ? `<p>さらに <b>⭐スキル星 ${prestigeStars(g.cleared)}個</b></p>` : ''}<button class="big ${can ? '' : 'off'}" data-rebirth>${can ? '転生する' : 'まだ転生できません'}</button><small>転生 ${s.stats.prestiges}回・転生ボーナス 利益+${pct(PRESTIGE.bonus * s.stats.prestiges)}</small></div>
      <h3 class="sub">永続パーク（転生しても消えません）</h3>` + PERKS.map((x) => { const lv = s.vault[x.id] ?? 0, mx = lv >= x.max; return `<div class="card up">${img(x.icon, 'ic')}<div class="info"><h3>${x.name} <small>Lv.${lv}/${x.max}</small></h3><p>${lv ? x.desc(lv) : 'まだ効果なし'}</p>${mx ? '' : `<p class="next">➜ ${x.desc(lv + 1)}</p>`}</div><button class="buy ${mx ? 'done' : ''}" data-perk="${x.id}">${mx ? 'MAX' : `<span>${GEM}<b>${perkCost(x, lv)}</b></span>`}</button></div>`; }).join('');
    p.querySelector<HTMLElement>('[data-rebirth]')!.onclick = () => { if (can) this.confirmPrestige(); else { this.snd.play('error'); this.toast(`あと${left}店舗制覇すると転生できます`); } };
    p.querySelectorAll<HTMLElement>('[data-perk]').forEach((b) => (b.onclick = () => {
      const x = PERKS.find((q) => q.id === b.dataset.perk)!; if ((s.vault[x.id] ?? 0) >= x.max) return;
      if (!g.buyPerk(x.id as PerkId)) { this.snd.play('error'); flash(b, 'nope'); this.toast('ジェムが足りません。目標や転生で集めよう'); return; }
      this.snd.play('milestone'); const top = p.scrollTop; save(s); this.tick(); p.scrollTop = top; this.toast(`${x.name} Lv.${s.vault[x.id]}：${x.desc(s.vault[x.id]!)}`, x.icon);
    }));
  }
  private confirmPrestige() {
    const g = this.g; this.snd.play('tap');
    this.modal(`<div class="moon">🌈</div><h2>転生しますか？</h2><div class="sum">${GEM}<b>+${g.prestigeGems()}</b></div><p>利益が永続で <b>+${pct(PRESTIGE.bonus)}</b> され、<b>⭐スキル星が${prestigeStars(g.cleared)}個</b>もらえます</p>
      <div class="cmp"><div><h3>なくなる</h3>店舗の進行<br>お金・料理レベル<br>改善・ブランド利益</div><div><h3>のこる</h3>ジェム・箱・装備<br>相棒・パーク・スキル<br>内装・常連客・図鑑<br>実績・目標</div></div>
      <div class="btns"><button class="big sec" data-close>まだやめておく</button><button class="big" data-go>転生する</button></div>`, { soft: true, init: (d) => { d.querySelector<HTMLElement>('[data-go]')!.onclick = () => { this.close(); this.wipe('🌈', () => g.prestige()); }; } });
  }
  private wipe(icon: string, f: () => void) {
    const w = $('wipe'); set(w.firstElementChild!, icon); w.hidden = false; flash(w, 'run'); this.snd.play('relocate');
    setTimeout(f, 620); setTimeout(() => { w.hidden = true; }, 1350);
  }
  prestiged(gems: number) { this.toast(`転生${this.g.s.stats.prestiges}回目！ ジェムを${gems}個獲得`, '🌈'); this.setTab('vault'); }
  petHint() { if (!this.g.s.pets.ham) this.toast('相棒をむかえられます。「装備」→「相棒」へ', '🐹'); }

  private panelTick() {
    const g = this.g;
    const prog = (c: Element, have: number, need: number, done: boolean, ready: boolean) => {
      c.querySelector<HTMLElement>('.bar i')!.style.width = `${done ? 100 : Math.min(100, (have / need) * 100)}%`;
      set(c.querySelector('.bar em')!, done ? '達成' : `${Math.min(have, need).toLocaleString()} / ${need.toLocaleString()}`);
      const b = c.querySelector('.buy')!; b.classList.toggle('off', !ready); c.classList.toggle('ready', ready);
    };
    if (SUBS[this.tab!]) $('panel').querySelectorAll<HTMLElement>('[data-sub]').forEach((b) => { const n = this.counts()[b.dataset.sub!] ?? 0, e = b.querySelector('em')!; e.hidden = !n; set(e, String(n)); });
    if (this.tab === 'goal' && this.sub.goal === 'daily') {
      const d = g.s.daily, now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
      set($('panel').querySelector('[data-left]')!, fmtTime((mid.getTime() - now.getTime()) / 1000));
      $('panel').querySelectorAll<HTMLElement>('[data-m]').forEach((c) => { const q = g.mission(c.dataset.m!); prog(c, q.have, q.m.goal, q.done, q.ready); });
      prog($('panel').querySelector('[data-all]')!, d.done.length, d.ids.length, d.bonus, g.dailyBonusReady); return;
    }
    if (this.tab === 'goal' && this.sub.goal === 'ach') { $('panel').querySelectorAll<HTMLElement>('[data-a]').forEach((c) => { const a = ACHIEVEMENTS.find((x) => x.id === c.dataset.a)!; prog(c, g.metric(a.metric), a.goal, g.s.ach.includes(a.id), g.achReady(a)); }); return; }
    if (this.tab === 'vault' && this.sub.vault === 'skill') return;
    if (this.tab === 'vault') { for (const b of $('panel').querySelectorAll<HTMLElement>('[data-perk]')) { const x = PERKS.find((q) => q.id === b.dataset.perk)!, lv = g.s.vault[x.id] ?? 0; b.classList.toggle('off', lv < x.max && perkCost(x, lv) > g.s.gems); } return; }
    if (this.tab === 'gear' && this.sub.gear === 'pet') {
      for (const x of PETS) { const lv = g.s.pets[x.id] ?? 0; $('panel').querySelector(`[data-buy="${x.id}"]`)?.classList.toggle('off', x.gems > g.s.gems || !g.petUnlocked(x.id)); $('panel').querySelector(`[data-train="${x.id}"]`)?.classList.toggle('off', lv < PET_MAX && petCost(x, lv) > g.s.gems); } return;
    }
    if (this.tab === 'cook' && this.sub.cook === 'codex' && !g.chal) this.codexTick();
    else if (this.tab === 'cook' && this.sub.cook === 'guest' && !g.chal) return;
    else if (this.tab === 'cook') for (const c of this.cards) c.update();
    else if (this.tab === 'up') $('panel').querySelectorAll<HTMLElement>('[data-up]').forEach((b) => { const off = g.upgrades.find((u) => u.id === b.dataset.up)!.cost > g.s.money; b.classList.toggle('off', off); b.setAttribute('aria-disabled', String(off)); });
    else if (this.tab === 'goal') $('panel').querySelectorAll<HTMLElement>('[data-g]').forEach((c) => {
      const q = g.goal(c.dataset.g as never), i = c.querySelector<HTMLElement>('i')!;
      i.style.width = `${q.done ? 100 : Math.min(100, (q.have / q.need) * 100)}%`; set(c.querySelector('em')!, q.done ? '達成' : `${Math.min(q.have, q.need).toLocaleString()} / ${q.need.toLocaleString()}`);
      c.querySelector('.buy')!.classList.toggle('off', !q.ready); c.classList.toggle('ready', q.ready);
    });
  }
  frame() { const a = document.getElementById('avatar') as HTMLCanvasElement | null; if (a) this.r.avatar(a); this.place(); this.hud(); }

  // ---------- HUD ----------
  private hud() {
    const s = this.g.s; this.money += (s.money - this.money) * 0.25; if (Math.abs(this.money - s.money) < Math.max(1, s.money * 0.002)) this.money = s.money;
    set($('moneyV'), fmt(this.money)); set($('gemV'), this.g.persist.gems.toLocaleString());
  }
  /** 受け取れるものの数（バッジ用） */
  private counts(): Record<string, number> {
    const g = this.g, s = g.s;
    return {
      daily: s.daily.ids.filter((id) => g.mission(id).ready).length + (g.dailyBonusReady ? 1 : 0), ach: ACHIEVEMENTS.filter((a) => g.achReady(a)).length,
      tier: GOALS.filter((x) => g.goal(x.id).ready).length, item: s.boxes.wood + s.boxes.silver + s.boxes.gold, decor: DECOR.filter((d) => !s.decor.includes(d.id) && d.cost <= s.medals).length, skill: SKILLS.filter((x) => (s.skills[x.id] ?? 0) < x.max && g.skillOpen(x.id) && skillCost(x, s.skills[x.id] ?? 0) <= s.starPts).length,
      pet: !s.pets.ham && g.petUnlocked('ham') ? 1 : 0,
    };
  }
  /** 毎秒数回だけ呼ぶ軽い更新 */
  tick() {
    const g = this.g, s = g.s;
    if (g.rollDaily(localDay())) this.toast('今日のミッションが届きました', '📅');
    if (this.rateT-- <= 0) { this.rateT = 5; set($('rate'), `毎秒 約${fmt(g.income() * (s.fever > 0 ? g.d.feverMul : 1))}`); }
    set($('btnMute'), s.settings.mute ? '🔇' : '🔊');
    set($('stagePct'), `${Math.floor(g.progress * 100)}%`); $('stageBar').style.width = `${g.progress * 100}%`;
    const f = $('fever'), full = ECON.feverCd + g.d.feverTime;
    f.style.setProperty('--p', String(s.fever > 0 ? s.fever / g.d.feverTime : 1 - s.feverCd / full)); f.classList.toggle('ready', s.feverCd <= 0); f.classList.toggle('active', s.fever > 0);
    $('feverBanner').classList.toggle('ev', !!g.ev && s.fever <= 0); set($('feverBanner'), g.ev && s.fever <= 0 ? `${EVENTS[g.ev.kind].icon} ${EVENTS[g.ev.kind].name} あと${fmtTime(g.ev.left)}` : `フィーバー！ 売上${g.d.feverMul}倍`);
    set($('feverT'), s.fever > 0 ? fmtTime(s.fever) : s.feverCd > 0 ? fmtTime(s.feverCd) : `${g.d.feverMul}倍！`);
    const gi = $('gift'); gi.style.setProperty('--p', String(1 - s.freeBox / ECON.freeBoxCd)); gi.classList.toggle('ready', s.freeBox <= 0); set($('giftT'), s.freeBox > 0 ? fmtTime(s.freeBox) : '無料！');
    $('feverBanner').hidden = s.fever <= 0 && !g.ev; $('move').hidden = !g.complete || !!g.chal; $('gift').hidden = !!g.chal; $('stagePill').hidden = !!g.chal; $('chalHud').hidden = !g.chal;
    if (g.chal) this.chalHud(); else if (s.playtime > 90 && !this.modalOpen && g.loginReady(localDay())) this.login();
    // バッジ
    const badge = (t: Tab, n: number | string) => { const b = document.querySelector<HTMLElement>(`[data-tab="${t}"] em`)!; b.hidden = !n; set(b, String(n)); };
    const ups = g.upgrades.filter((u) => !g.upgradeBanned(u) && !s.upgrades.includes(u.id) && u.cost <= s.money).length;
    badge('up', ups); badge('cook', s.levels.filter((_, k) => g.quote(k, 1).ok).length);
    if (g.chal) for (const t of ['gear', 'goal', 'vault', 'chal'] as Tab[]) badge(t, 0);
    else { const n = this.counts(); badge('gear', n.item + n.pet + n.decor); badge('goal', n.daily + n.ach + n.tier); badge('vault', g.canPrestige ? '!' : n.skill); badge('chal', CHALLENGES.filter((c) => g.chalUnlocked(c) && !s.chal[c.id]).length); }
    this.coach(ups); this.popCard?.update(); this.panel();
  }
  /** 最初の店舗だけ、次にやることを指さしで案内する */
  private coach(ups: number) {
    const g = this.g, s = g.s; let msg = '', hint = -1;
    if (s.stage === 0 && !g.complete && !g.chal) {
      const lock = s.levels.findIndex((l, k) => l === 0 && g.quote(k, 1).ok);
      if (s.stats.levels === 0 && !g.quote(0, 1).ok) msg = 'お店は自動で営業中！ 売上がたまるのを待とう';
      else if (lock > 0) { hint = lock; msg = '新しい料理を解放しよう！'; }
      else if (ups && !s.upgrades.length) msg = '「改善」からスタッフを雇おう！';
      else if (s.stats.levels < 5 && g.quote(0, 1).ok) { hint = 0; msg = '台をタップして料理をレベルアップ！'; }
      else if (s.levels[0] < 10 && s.stats.levels < 9) msg = 'Lv.10になると収入が2倍に！ 長押しで連続強化';
    }
    this.r.hint = this.r.selected === hint ? -1 : hint;
    document.querySelector('[data-tab="up"]')!.classList.toggle('call', !g.chal && s.stage === 0 && ups > 0 && !s.upgrades.length && this.tab !== 'up');
    $('coach').hidden = !msg || this.r.selected >= 0 || (this.tab !== null && !this.wide); set($('coach'), msg);
  }
  stageChanged() {
    const g = this.g, d = g.info.def; this.select(-1); this.sig = ''; this.money = g.s.money; this.rateT = 0;
    set($('stageName'), `${d.emoji} ${d.name}${g.info.loop ? ` ${g.info.loop + 1}号店` : ''}`);
    document.documentElement.style.setProperty('--accent', d.pal.accent);
    this.snd.tune = d.tune; this.snd.tempo = d.tempo; this.snd.setSettings(g.s.settings);
    this.setTab(this.wide ? this.tab ?? 'cook' : null); this.tick();
  }

  // ---------- ダイアログ ----------
  open(kind: BoxKind, n: number) {
    const drops: Drop[] = [];
    for (let i = 0; i < n; i++) { const d = this.g.openBox(kind); if (d) drops.push(d); }
    if (!drops.length) return;
    save(this.g.persist);
    const best = drops.reduce((a, d) => (d.item.rarity > a ? d.item.rarity : a), 0);
    const one = (d: Drop) => `<div class="prize r${d.item.rarity}">${img(d.item.icon)}${d.isNew ? '<em>NEW</em>' : ''}</div><small class="rar" style="background:${RARITY[d.item.rarity].color}">${RARITY[d.item.rarity].name}・${SLOT_NAME[d.item.slot]}</small><h2>${d.item.name}${d.gems ? '' : ` Lv.${d.level}`}</h2><p>${d.gems ? `最大レベルのためジェム${d.gems}個に変わりました` : fxText(d.item, d.level).join('<br>')}</p>`;
    const many = `<h2>${drops.length}個の装備を手に入れた！</h2><div class="inv">${drops.sort((a, b) => b.item.rarity - a.item.rarity).slice(0, 40).map((d) => `<span class="slot r${d.item.rarity}">${img(d.item.icon)}<b>${d.gems ? `💎${d.gems}` : `Lv.${d.level}`}</b>${d.isNew ? '<em>NEW</em>' : ''}</span>`).join('')}</div>`;
    this.modal(`<div class="opening">${chest(kind)}</div><div class="result" hidden>${drops.length === 1 ? one(drops[0]) : many}<button class="big" data-ok>やった！</button></div>`, {
      cls: 'boxd', onClose: () => this.tick(), init: (d) => {
        this.snd.play('shake');
        const reveal = () => { if (!d.isConnected || !d.querySelector<HTMLElement>('.result')!.hidden) return; d.classList.add('show', 'glow' + best); d.querySelector<HTMLElement>('.opening')!.hidden = true; d.querySelector<HTMLElement>('.result')!.hidden = false; this.snd.play('open', best); };
        setTimeout(() => d.querySelector('.chest')?.classList.add('openit'), 650); setTimeout(reveal, 900);
        d.addEventListener('click', reveal, { once: true });
        d.querySelector<HTMLElement>('[data-ok]')!.onclick = () => { this.snd.play('tap'); this.close(); };
      },
    });
  }
  offline() {
    const p = this.g.s.pending; if (!p || p.money < 1) { this.g.s.pending = null; return; }
    const draw = () => this.g.s.pending!;
    this.modal(`<div class="moon">😴</div><h2>おかえりなさい！</h2><p>${fmtTime(p.sec)}のあいだ、スタッフがお店を回していました${p.sec > this.g.d.offlineCap ? `（収益は最大${this.g.d.offlineCap / 3600}時間分）` : ''}</p><div class="sum">${COIN}<b>${fmt(p.money)}</b></div>
      <div class="btns"><button class="big sec" data-x1>受け取る</button><button class="big ${this.g.s.gems < 20 ? 'off' : ''}" data-x2>${GEM}20 で2倍</button></div>`, {
      init: (d) => {
        const take = (dbl: boolean) => { if (dbl && this.g.s.gems < 20) { this.snd.play('error'); return; } const m = draw() ? this.g.claimOffline(dbl) : 0; this.snd.play('fly'); this.r.coins(210, 350, 30); this.r.float(210, 330, `+${fmt(m)}`, '#ffe14d', 30); save(this.g.persist); this.close(); this.tick(); };
        d.querySelector<HTMLElement>('[data-x1]')!.onclick = () => take(false); d.querySelector<HTMLElement>('[data-x2]')!.onclick = () => take(true);
      },
    });
  }
  private confirmMove() {
    this.snd.play('tap'); const g = this.g, nx = stageInfo(g.s.stage + 1), rw = g.relocateReward();
    this.modal(`<h2>${g.info.def.name} 制覇！</h2><div class="nexts"><img src="${iconURL(g.info.def.emoji)}" alt=""><span>➜</span><img class="hop" src="${iconURL(nx.def.emoji)}" alt=""></div>
      <p>次の店舗は<b>「${nx.def.name}${nx.loop ? ` ${nx.loop + 1}号店` : ''}」</b></p>
      <div class="rew">${Object.entries(rw).map(([k, n]) => `<div>${chest(k as BoxKind)}<b>x${n}</b></div>`).join('')}<div><i class="gemi xl"></i><b>x20</b></div><div><span class="star">⭐</span><b>利益+20%</b></div></div>
      <p class="fine">お金・料理レベル・改善はリセット。装備・ジェム・ブランドボーナスは引き継がれます。</p>
      ${g.canPrestige ? `<button class="big rb" data-rb>🌈 ここで転生する（${GEM}${g.prestigeGems()}）</button><p class="fine">移転して先へ進むほど、転生でもらえるジェムが増えます。</p>` : ''}
      <div class="btns"><button class="big sec" data-close>まだいる</button><button class="big" data-go>移転する</button></div>`, {
      soft: true, init: (d) => { d.querySelector<HTMLElement>('[data-rb]')?.addEventListener('click', () => { this.close(); this.confirmPrestige(); }); d.querySelector<HTMLElement>('[data-go]')!.onclick = () => {
        this.close(); this.wipe('🚚', () => g.relocate());
      }; },
    });
  }
  completed() { this.modalOpen || this.toast('全料理が目標レベルに到達！ 移転できます', '🎉'); this.tick(); }
  private map() {
    const s = this.g.s, L = this.g.info.loop * STAGES.length;
    this.modal(`<h2>店舗マップ</h2><ol class="map">${STAGES.map((d, i) => { const n = L + i, st = n < s.stage ? 'done' : n === s.stage ? 'now' : 'later'; return `<li class="${st}" style="--c:${d.pal.wall};--t:${d.pal.trim}"><img src="${iconURL(d.emoji)}" alt=""><div><b>${d.name}</b><small>${st === 'done' ? '制覇！' : st === 'now' ? `営業中 ${Math.floor(this.g.progress * 100)}%（全料理 Lv.${d.target} で移転）` : `料理${d.dishes.length}種・目標 Lv.${d.target}`}</small></div>${st === 'done' ? '<span>✅</span>' : st === 'later' ? '<span>🔒</span>' : ''}</li>`; }).join('')}</ol><p>最後の店舗を制覇すると、さらに桁の大きい「2号店」シリーズが始まります。5店舗目の制覇後は、いつでも「転生」を選べます。</p><button class="big" data-close>とじる</button>`,
      { soft: true, init: (d) => d.querySelector('.now')?.scrollIntoView({ block: 'center' }) });
  }
  private settings() {
    const g = this.g, st = g.s.settings;
    const sw = (k: 'se' | 'bgm', n: string) => `<label class="sw"><span>${n}</span><input type="checkbox" id="set-${k}" ${st[k] ? 'checked' : ''}><i></i></label>`;
    this.modal(`<h2>設定</h2>${sw('se', '効果音')}${sw('bgm', 'BGM')}<p class="fine">プレイ時間 ${fmtTime(g.s.playtime)}・5秒ごとに自動セーブ</p>
      <details><summary>セーブデータの引っこし</summary><textarea id="saveText" rows="4" spellcheck="false" aria-label="セーブデータ"></textarea><div class="btns"><button class="big sec" data-out>書き出す</button><button class="big sec" data-in>読み込む</button></div></details>
      <div class="btns"><button class="big danger" data-reset>最初から</button><button class="big" data-close>とじる</button></div>`, {
      soft: true, init: (d) => {
        for (const k of ['se', 'bgm'] as const) d.querySelector<HTMLInputElement>('#set-' + k)!.onchange = (e) => { st[k] = (e.target as HTMLInputElement).checked; if (st[k]) st.mute = false; this.snd.apply(); this.snd.play('tap'); this.tick(); };
        const ta = d.querySelector<HTMLTextAreaElement>('#saveText')!;
        d.querySelector<HTMLElement>('[data-out]')!.onclick = () => { save(g.persist); ta.value = btoa(JSON.stringify(g.s)); ta.select(); navigator.clipboard?.writeText(ta.value).then(() => this.toast('コピーしました'), () => this.toast('文字列を選択してコピーしてください')); };
        d.querySelector<HTMLElement>('[data-in]')!.onclick = () => { try { const o = JSON.parse(atob(ta.value.trim())); if (o?.v !== 1) throw 0; this.replace(sanitize(o)); this.close(); this.toast('読み込みました'); } catch { this.snd.play('error'); this.toast('セーブデータを読み取れませんでした'); } };
        const rb = d.querySelector<HTMLElement>('[data-reset]')!; let armed = false;
        rb.onclick = () => { if (!armed) { armed = true; rb.textContent = '本当に消す？'; this.snd.play('error'); return; } try { localStorage.removeItem(SAVE_KEY); } catch { /* 保存できない環境 */ } this.replace(newState()); this.close(); this.toast('新しいお店をはじめました'); };
      },
    });
  }
  private replace(s: State) { this.g.s = s; this.g.setup(); this.g.rollDaily(localDay()); this.r.clear(); this.stageChanged(); save(s); }
}
