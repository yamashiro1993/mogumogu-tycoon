import './style.css';
import { Sound } from './audio';
import { EVENTS, FRIEND, MILESTONES } from './data';
import { fmt } from './format';
import { Game } from './game';
import { Renderer } from './render';
import { load, save } from './state';
import { UI } from './ui';

const state = load();
const game = new Game(state);
const away = (Date.now() - state.lastSeen) / 1000;
if (away > 60) game.offline(away);

const cv = document.getElementById('cv') as HTMLCanvasElement;
const render = new Renderer(cv, game), sound = new Sound(state.settings), ui = new UI(game, render, sound);

const resize = () => {
  render.resize(); ui.layout();
  const m = document.getElementById('money')!.getBoundingClientRect(), c = cv.getBoundingClientRect();
  render.coinTarget = render.toWorld(m.left - c.left + 20, m.top - c.top + 20);
};
new ResizeObserver(resize).observe(document.getElementById('stage')!);
resize();

// ---------- ゲームの出来事 → 音と演出 ----------
const PARTY = ['#ffce3a', '#ff5b6e', '#4dc3ff', '#6ddc7f'];
let combo = 0, comboAt = 0;
game.on((e) => {
  switch (e.type) {
    case 'sale':
      render.coins(e.x, e.y, e.vip ? 16 : e.tip ? 6 : 3);
      render.float(e.x, e.y - 20, `+${fmt(e.amount)}`, e.vip ? '#ffb000' : game.s.fever > 0 ? '#ffe14d' : '#fff', e.vip ? 26 : 17);
      if (e.tip) render.float(e.x, e.y - 46, 'チップ！', '#8dff9a', 13);
      sound.play(e.vip ? 'vipCoin' : 'coin');
      break;
    case 'order': sound.play('order'); break;
    case 'cookDone': sound.play('cookDone'); render.burst(e.x, e.y - 52, 5, ['#fff', '#ffe14d'], 'star', 70); break;
    case 'instant': sound.play('instant'); render.float(e.x, e.y - 20, '⚡即完成！', '#9be8ff', 14); break;
    case 'levelUp': {
      const now = performance.now(); combo = now - comboAt < 500 ? combo + 1 : 0; comboAt = now;
      const s = game.stations[e.k]; if (e.auto) { render.float(s.x, s.y - 60, '店長 Lv+1', '#bfe3ff', 12); break; } sound.play('levelUp', combo);
      render.burst(s.x, s.y - 26, 6, ['#fff', '#ffe14d', '#8dff9a'], 'star', 110);
      if (e.n > 1) render.float(s.x, s.y - 60, `+${e.n} Lv`, '#8dff9a', 18);
      break;
    }
    case 'unlock': { const s = game.stations[e.k]; sound.play('unlock'); render.ring(s.x, s.y - 14, '#fff'); render.burst(s.x, s.y - 20, 26, PARTY); render.float(s.x, s.y - 62, '新メニュー！', '#ffe14d', 20); break; }
    case 'milestone': {
      const s = game.stations[e.k], i = MILESTONES.findIndex((m) => m[0] === e.level);
      sound.play('milestone'); render.shake = 1; render.ring(s.x, s.y - 14, '#ffe14d'); render.burst(s.x, s.y - 20, 34 + i * 6, PARTY, 'star', 210);
      render.float(s.x, s.y - 74, `収入 ${e.mult}倍！`, '#ffe14d', 27); render.float(s.x, s.y - 46, '調理スピードUP  +💎2', '#9be8ff', 13);
      break;
    }
    case 'upgrade': if (!e.auto) sound.play('upgrade'); ui.toast(`${e.up.name}：${e.up.desc}`, '✨'); if (e.up.kind === 'staff') render.burst(210, 345, 24, PARTY); break;
    case 'vip': sound.play('vip'); ui.toast('VIP客が来店！ 売上5倍のチャンス', '👑'); break;
    case 'flySpawn': if (!game.chal?.def.mods.fly) ui.toast('ゴールデンフライ出現！ タップ！', '✨'); break;
    case 'fly': sound.play('fly'); render.shake = 0.8; render.coins(e.x, e.y, 36); render.burst(e.x, e.y, 26, ['#ffcc22', '#fff3a0']); render.float(e.x, e.y - 20, `+${fmt(e.amount)}`, '#ffe14d', 30); if (e.gems) render.float(e.x, e.y + 16, `+💎${e.gems}`, '#9be8ff', 20); break;
    case 'fever': sound.play('fever'); sound.fever = true; render.shake = 1; render.confetti(); break;
    case 'feverEnd': sound.fever = false; break;
    case 'cheer': sound.play('cheer'); render.float(e.x, e.y - 52, 'がんばる！', '#ffe14d', 15); break;
    case 'petOrder': sound.play('order'); render.float(e.x, e.y - 36, '注文OK！', '#9be8ff', 13); break;
    case 'petTip': sound.play('coin'); render.coins(e.x, e.y - 20, 6); render.float(e.x, e.y - 34, `+${fmt(e.amount)}`, '#8dff9a', 16); break;
    case 'prestige': sound.fever = false; render.clear(); render.confetti(); sound.play('clear'); ui.stageChanged(); save(game.persist); ui.prestiged(e.gems); break;
    case 'event': sound.play('vip'); ui.toast(`${EVENTS[e.kind].name}！ ${e.kind === 'sale' ? `${game.info.def.dishes[e.k].name}が5倍で売れる！` : EVENTS[e.kind].desc}`, EVENTS[e.kind].icon); break;
    case 'eventWin': sound.play('fly'); render.coins(e.x, e.y - 30, 24); render.burst(e.x, e.y - 30, 24, PARTY); render.float(e.x, e.y - 60, `+${fmt(e.money)}`, '#ffe14d', 26); render.float(e.x, e.y - 30, `+🏅${e.medals}`, '#ffd9a0', 18); if (e.kind === 'critic') ui.toast('評論家「…星、三つです！」', '🧐'); if (e.kind === 'thief') ui.toast('どろぼうネコをつかまえた！', '🐈‍⬛'); break;
    case 'criticFail': sound.play('error'); ui.toast('評論家は待ちくたびれてしまった…', '🧐'); break;
    case 'guest': ui.toast(game.s.friends[e.guest.id] ? `${e.guest.name}が来店！` : `はじめての常連客「${e.guest.name}」！`, '💗'); sound.play('gem'); break;
    case 'heart': sound.play('milestone'); render.burst(e.x, e.y - 40, 18, ['#ff7dbb', '#ff5b8a', '#ffd0e4'], 'heart', 150); render.float(e.x, e.y - 60, `${'♥'.repeat(e.hearts)}  +🏅${e.medals}`, '#ff9ac8', 20); ui.toast(`${e.guest.name}となかよし度${e.hearts}${e.hearts === FRIEND.tiers.length ? '（大親友）' : ''}！`, '💗'); break;
    case 'mastery': { const s = game.stations[e.k]; sound.play('milestone'); render.burst(s.x, s.y - 30, 26, ['#ffe14d', '#fff'], 'star', 180); render.float(s.x, s.y - 80, `${'★'.repeat(e.stars)}  +💎${e.gems}`, '#ffe14d', 20); ui.toast(`${game.info.def.dishes[e.k].name}の図鑑★${e.stars}！ 価格が永続アップ`, '📖'); break; }
    case 'chalEnd': sound.fever = false; render.clear(); ui.stageChanged(); if (e.result.stars) { render.confetti(); sound.play('clear'); } save(game.persist); ui.chalResult(e.result); break;
    case 'freeBox': sound.play('gem'); ui.toast('無料の木箱が届いた！', '🎁'); break;
    case 'complete': sound.play('clear'); render.confetti(); ui.completed(); break;
    case 'relocate': sound.fever = false; render.clear(); render.confetti(); sound.play('clear'); ui.stageChanged(); save(game.persist); ui.toast(`${game.info.def.name} オープン！`, game.info.def.emoji); ui.petHint(); break;
  }
});

// ---------- 入力 ----------
cv.addEventListener('pointerdown', (e) => {
  const r = cv.getBoundingClientRect(), h = render.hit(e.clientX - r.left, e.clientY - r.top);
  if (h?.kind === 'fly') game.catchFly();
  else if (h?.kind === 'thief') game.catchThief();
  else if (h?.kind === 'cust') { ui.select(-1); if (game.prioritize(h.c)) { sound.play('cheer'); render.ring(h.c.x, h.c.y - 60, '#ff8a8a'); } }
  else if (h?.kind === 'tip') game.grabTip(h.tip);
  else if (h?.kind === 'pet') { render.petJoy = 1.2; sound.play('cheer'); render.burst(game.pet!.x, game.pet!.y - 28, 6, ['#ff7d9c', '#ffb3c4'], 'heart', 80); }
  else if (h?.kind === 'worker') { ui.select(-1); game.cheer(h.w); }
  else if (h?.kind === 'station') {
    // 選択中の台をもう一度タップすると、そのまま強化できる
    if (render.selected === h.k) ui.buyDish(h.k); else { sound.play('tap'); ui.select(h.k); }
  } else { ui.select(-1); if (!ui.wide && ui.tab) ui.setTab(null); }
  ui.tick();
});

// ---------- メインループ ----------
let last = Date.now(), uiT = 0;
function loop() {
  requestAnimationFrame(loop);
  const now = Date.now(); let gap = Math.max(0, (now - last) / 1000); last = now;
  const dt = Math.min(gap, 0.05);
  if (game.chal) game.step(dt); // 挑戦中に離れた時間は進めない（一時停止）
  else if (gap > 60) { game.offline(gap); ui.offline(); } // 長く離れていた → オフライン収益
  else {
    game.silent = gap > 0.6; // 少しだけ離れていた → 早送りで追いつく
    while (gap > 0) { const s = Math.min(gap, 0.05); game.step(s); gap -= s; }
    game.silent = false;
  }
  render.draw(dt); ui.frame();
  if ((uiT += dt) > 0.15) { uiT = 0; ui.tick(); }
}
ui.offline();
requestAnimationFrame(loop);

setInterval(() => save(game.persist), 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(game.persist); });
window.addEventListener('pagehide', () => save(game.persist));

// フォントは読めなければ端末の丸ゴシックで表示する
const font = document.createElement('link');
font.rel = 'stylesheet'; font.href = 'https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@700;900&display=swap';
document.head.append(font);
document.fonts?.addEventListener('loadingdone', () => render.resize());

if (import.meta.env.DEV) Object.assign(window, { game, ui, render });
