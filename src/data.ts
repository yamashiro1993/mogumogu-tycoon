// ゲームの全データ定義（ステージ・改善・装備・目標）。バランス調整はこのファイルで行う。

export type IconSpec =
  | string // 絵文字
  | { k: 'nigiri' | 'gunkan' | 'glass' | 'egg' | 'rice'; c: string; c2?: string };

export type Machine = 'dispenser' | 'oven' | 'grill' | 'fryer' | 'pot' | 'wok' | 'coffee' | 'board' | 'blender' | 'bottles';

export interface Dish { name: string; icon: IconSpec; machine: Machine; color: string; cook: number }

export interface Palette {
  outside: string; outside2: string; path: string;
  wall: string; wall2: string; trim: string;
  floor: string; floor2: string; hall: string; hall2: string;
  counter: string; counterTop: string; accent: string; dark?: boolean;
}

export type Ambient = 'leaf' | 'steam' | 'spark' | 'ember' | 'petal' | 'heart' | 'star' | 'bubble';

export interface StageDef {
  id: string; name: string; emoji: string; scale: number; target: number; /** レベルごとのコスト成長率 */ growth: number;
  dishes: Dish[]; pal: Palette; ambient: Ambient; props: string[]; tempo: number; tune: number[];
  /** 改善の個数: スタッフ / 席 / 移動 / 調理 / 全料理x2 */
  up: { staff: number; slots: number; move: number; cook: number; price: number; dish: number };
}

export const STAGES: StageDef[] = [
  {
    id: 'lemonade', name: 'レモネードスタンド', emoji: '🍋', scale: 1, target: 25, growth: 1.219,
    dishes: [
      { name: 'レモネード', icon: { k: 'glass', c: '#ffe14d', c2: '#ffb800' }, machine: 'dispenser', color: '#ffd52e', cook: 1.6 },
      { name: 'アイスティー', icon: { k: 'glass', c: '#d9793a', c2: '#a84d1c' }, machine: 'dispenser', color: '#c9662b', cook: 2 },
      { name: 'クッキー', icon: '🍪', machine: 'oven', color: '#e0a458', cook: 2.6 },
    ],
    pal: { outside: '#8fd65f', outside2: '#7cc84f', path: '#f3dfa6', wall: '#7fd4f5', wall2: '#a9e4fb', trim: '#ffcf33', floor: '#f6cf8b', floor2: '#eec07a', hall: '#fbe6b5', hall2: '#f6dba0', counter: '#f0883e', counterTop: '#ffd98f', accent: '#ff8a1f' },
    ambient: 'leaf', props: ['🌻', '🌳', '🍋', '🌷'], tempo: 116, tune: [0, 4, 7, 9, 7, 4, 2, 4],
    up: { staff: 2, slots: 2, move: 1, cook: 1, price: 1, dish: 1 },
  },
  {
    id: 'cafe', name: '街のカフェ', emoji: '☕', scale: 40, target: 50, growth: 1.148,
    dishes: [
      { name: 'コーヒー', icon: '☕', machine: 'coffee', color: '#7b4a2b', cook: 1.8 },
      { name: 'クロワッサン', icon: '🥐', machine: 'oven', color: '#e3a04b', cook: 2.2 },
      { name: 'パンケーキ', icon: '🥞', machine: 'grill', color: '#efb765', cook: 2.8 },
      { name: 'サンドイッチ', icon: '🥪', machine: 'board', color: '#7fbf5a', cook: 3.2 },
    ],
    pal: { outside: '#cfc7bd', outside2: '#c2b8ac', path: '#e9e0d3', wall: '#2f8f83', wall2: '#3ba597', trim: '#fff1d6', floor: '#f7ead3', floor2: '#ecd9b8', hall: '#c98d5a', hall2: '#bd7f4c', counter: '#7a4a2c', counterTop: '#d9a066', accent: '#1f9c8b' },
    ambient: 'steam', props: ['🪴', '🌿', '🪴', '🌵'], tempo: 96, tune: [0, 3, 7, 10, 12, 10, 7, 3],
    up: { staff: 3, slots: 3, move: 2, cook: 2, price: 2, dish: 1 },
  },
  {
    id: 'burger', name: 'ハンバーガーショップ', emoji: '🍔', scale: 2e3, target: 75, growth: 1.136,
    dishes: [
      { name: 'バーガー', icon: '🍔', machine: 'grill', color: '#8a4a25', cook: 2 },
      { name: 'ポテト', icon: '🍟', machine: 'fryer', color: '#ffcb3d', cook: 2.2 },
      { name: 'シェイク', icon: '🥤', machine: 'blender', color: '#ff9ec4', cook: 2.4 },
      { name: 'ナゲット', icon: '🍗', machine: 'fryer', color: '#d98a35', cook: 2.8 },
      { name: 'サラダ', icon: '🥗', machine: 'board', color: '#6fc04e', cook: 3 },
    ],
    pal: { outside: '#6c7685', outside2: '#626c7b', path: '#8d97a6', wall: '#e63b3b', wall2: '#f25252', trim: '#ffd23f', floor: '#ffffff', floor2: '#dfe7ee', hall: '#fff6e8', hall2: '#f7565a', counter: '#d92f36', counterTop: '#ffe08a', accent: '#e5262f' },
    ambient: 'spark', props: ['🌴', '🎈', '🌴', '🚗'], tempo: 126, tune: [0, 7, 4, 7, 5, 9, 7, 4],
    up: { staff: 4, slots: 4, move: 2, cook: 2, price: 2, dish: 1 },
  },
  {
    id: 'ramen', name: 'ラーメン屋台', emoji: '🍜', scale: 1e5, target: 100, growth: 1.132,
    dishes: [
      { name: '醤油ラーメン', icon: '🍜', machine: 'pot', color: '#c98238', cook: 2.2 },
      { name: '餃子', icon: '🥟', machine: 'grill', color: '#f0d49a', cook: 2.4 },
      { name: 'チャーハン', icon: { k: 'rice', c: '#ffd772', c2: '#e65a3c' }, machine: 'wok', color: '#f2b63c', cook: 2.6 },
      { name: '味玉', icon: { k: 'egg', c: '#ff9a1f', c2: '#fff4de' }, machine: 'pot', color: '#a8652e', cook: 2.8 },
      { name: '唐揚げ', icon: '🍗', machine: 'fryer', color: '#cf7a2c', cook: 3 },
    ],
    pal: { outside: '#26345c', outside2: '#213052', path: '#3e4d78', wall: '#8f3323', wall2: '#a53d2a', trim: '#ffcf70', floor: '#a9744a', floor2: '#9c6a42', hall: '#4c5a86', hall2: '#44517a', counter: '#7b3f22', counterTop: '#e6a765', accent: '#e8472b', dark: true },
    ambient: 'ember', props: ['🏮', '🎋', '🏮', '🪵'], tempo: 104, tune: [0, 3, 5, 7, 10, 7, 5, 3],
    up: { staff: 5, slots: 5, move: 3, cook: 3, price: 3, dish: 1 },
  },
  {
    id: 'sushi', name: '高級寿司レストラン', emoji: '🍣', scale: 6e6, target: 100, growth: 1.134,
    dishes: [
      { name: 'マグロ', icon: { k: 'nigiri', c: '#e0364a', c2: '#f27a86' }, machine: 'board', color: '#e0364a', cook: 2 },
      { name: 'サーモン', icon: { k: 'nigiri', c: '#ff8a4a', c2: '#ffc6a0' }, machine: 'board', color: '#ff8a4a', cook: 2.2 },
      { name: 'いくら', icon: { k: 'gunkan', c: '#ff5a1f', c2: '#ffb08a' }, machine: 'board', color: '#ff5a1f', cook: 2.4 },
      { name: 'うに', icon: { k: 'gunkan', c: '#ffae1a', c2: '#ffd98a' }, machine: 'board', color: '#ffae1a', cook: 2.6 },
      { name: '大トロ', icon: { k: 'nigiri', c: '#ff8f9f', c2: '#ffe3e6' }, machine: 'board', color: '#ff8f9f', cook: 2.8 },
      { name: '日本酒', icon: '🍶', machine: 'bottles', color: '#9fd3e8', cook: 3 },
    ],
    pal: { outside: '#d8cfb8', outside2: '#cbc1a7', path: '#a9a294', wall: '#1f2b4d', wall2: '#283763', trim: '#e2b64a', floor: '#c9c48d', floor2: '#bdb87f', hall: '#5b3a2a', hall2: '#523324', counter: '#2a1a17', counterTop: '#e8c58f', accent: '#c79a2a' },
    ambient: 'petal', props: ['🎍', '🌸', '🪨', '🌸'], tempo: 84, tune: [0, 1, 5, 7, 8, 7, 5, 1],
    up: { staff: 6, slots: 5, move: 3, cook: 3, price: 4, dish: 1 },
  },
  {
    id: 'sweets', name: 'お菓子の国パティスリー', emoji: '🍰', scale: 5e8, target: 125, growth: 1.13,
    dishes: [
      { name: 'ドーナツ', icon: '🍩', machine: 'fryer', color: '#ff8fc0', cook: 2 },
      { name: 'カップケーキ', icon: '🧁', machine: 'oven', color: '#ffb3d6', cook: 2.2 },
      { name: 'ソフトクリーム', icon: '🍦', machine: 'dispenser', color: '#fff3d8', cook: 2.4 },
      { name: 'プリン', icon: '🍮', machine: 'pot', color: '#ffc94d', cook: 2.6 },
      { name: 'チョコレート', icon: '🍫', machine: 'bottles', color: '#7a4327', cook: 2.8 },
      { name: 'ホールケーキ', icon: '🎂', machine: 'oven', color: '#ff7da5', cook: 3.2 },
    ],
    pal: { outside: '#bdeedd', outside2: '#a9e5d1', path: '#fff3d6', wall: '#ff8fbf', wall2: '#ffa6cd', trim: '#ffffff', floor: '#fff1f6', floor2: '#ffdce9', hall: '#e6d3ff', hall2: '#d9c1fb', counter: '#e2609b', counterTop: '#fff0b8', accent: '#ee4f94' },
    ambient: 'heart', props: ['🍭', '🍬', '🍭', '🧸'], tempo: 120, tune: [0, 4, 7, 11, 12, 11, 7, 4],
    up: { staff: 6, slots: 5, move: 3, cook: 3, price: 5, dish: 1 },
  },
  {
    id: 'space', name: '宇宙ステーション食堂', emoji: '🚀', scale: 5e10, target: 150, growth: 1.125,
    dishes: [
      { name: '隕石コロッケ', icon: '🪨', machine: 'fryer', color: '#b98a5a', cook: 2 },
      { name: '銀河ソーダ', icon: { k: 'glass', c: '#7a6bff', c2: '#ff7ae0' }, machine: 'dispenser', color: '#7a6bff', cook: 2.2 },
      { name: '月見だんご', icon: '🍡', machine: 'pot', color: '#ffe9a8', cook: 2.4 },
      { name: '宇宙タコ焼き', icon: '🐙', machine: 'grill', color: '#ff6a6a', cook: 2.6 },
      { name: 'UFOピザ', icon: '🍕', machine: 'oven', color: '#ffb347', cook: 2.8 },
      { name: '流れ星パフェ', icon: '🍨', machine: 'blender', color: '#8ff0ff', cook: 3.2 },
    ],
    pal: { outside: '#17123a', outside2: '#1c1646', path: '#3a3278', wall: '#3b2f86', wall2: '#483a9e', trim: '#5ff2ff', floor: '#c7cbe8', floor2: '#b5bbde', hall: '#5a5296', hall2: '#514988', counter: '#6d5cf0', counterTop: '#c9f6ff', accent: '#6a4dff', dark: true },
    ambient: 'star', props: ['🪐', '👾', '🛸', '🌙'], tempo: 110, tune: [0, 5, 7, 12, 10, 7, 5, 3],
    up: { staff: 6, slots: 5, move: 4, cook: 4, price: 6, dish: 1 },
  },
  {
    id: 'matsuri', name: '夏祭りの大屋台', emoji: '🎆', scale: 6e12, target: 150, growth: 1.129,
    dishes: [
      { name: 'かき氷', icon: '🍧', machine: 'blender', color: '#8fe0ff', cook: 2 },
      { name: '焼きとうもろこし', icon: '🌽', machine: 'grill', color: '#ffcf3d', cook: 2.2 },
      { name: 'ラムネ', icon: { k: 'glass', c: '#a8ecff', c2: '#3fb8e8' }, machine: 'dispenser', color: '#6fd3f5', cook: 2.4 },
      { name: 'フランクフルト', icon: '🌭', machine: 'grill', color: '#c8553a', cook: 2.6 },
      { name: 'りんご飴', icon: '🍎', machine: 'pot', color: '#ef3340', cook: 2.8 },
      { name: '屋台串焼き', icon: '🍢', machine: 'wok', color: '#d98a45', cook: 3.1 },
    ],
    pal: { outside: '#2a2350', outside2: '#30285c', path: '#6b5a8c', wall: '#b5202e', wall2: '#cc2f3c', trim: '#ffe08a', floor: '#c99a63', floor2: '#bd8d57', hall: '#5e4a86', hall2: '#56427c', counter: '#e23b3b', counterTop: '#ffe9bd', accent: '#e2402f', dark: true },
    ambient: 'ember', props: ['🏮', '🎏', '🏮', '🎐'], tempo: 132, tune: [0, 2, 7, 9, 12, 9, 7, 2],
    up: { staff: 6, slots: 5, move: 4, cook: 4, price: 6, dish: 1 },
  },
  {
    id: 'sea', name: '海底レストラン', emoji: '🐠', scale: 8e14, target: 175, growth: 1.119,
    dishes: [
      { name: '焼き魚定食', icon: '🐟', machine: 'grill', color: '#7fb6d9', cook: 2 },
      { name: 'エビフライ', icon: '🍤', machine: 'fryer', color: '#f2a04b', cook: 2.2 },
      { name: 'カニ鍋', icon: '🦀', machine: 'pot', color: '#ff6a4a', cook: 2.4 },
      { name: '海の幸カレー', icon: '🍛', machine: 'pot', color: '#d99a2b', cook: 2.6 },
      { name: '真珠牡蠣', icon: '🦪', machine: 'board', color: '#cfd6e6', cook: 2.8 },
      { name: 'ロブスター', icon: '🦞', machine: 'oven', color: '#ef3b32', cook: 3.2 },
    ],
    pal: { outside: '#0d4a75', outside2: '#0f5585', path: '#2f7fa3', wall: '#0f6f9c', wall2: '#1682b0', trim: '#ffd98a', floor: '#e9dcb0', floor2: '#dfcf9d', hall: '#1f7f94', hall2: '#1a7287', counter: '#1a5f8a', counterTop: '#bff3f0', accent: '#0f93a8', dark: true },
    ambient: 'bubble', props: ['🪸', '🐚', '🐡', '🐙'], tempo: 92, tune: [0, 4, 9, 11, 14, 11, 9, 4],
    up: { staff: 6, slots: 5, move: 4, cook: 4, price: 6, dish: 1 },
  },
  {
    id: 'castle', name: '魔法のお城の大宴会', emoji: '🏰', scale: 1e17, target: 200, growth: 1.112,
    dishes: [
      { name: '王様ステーキ', icon: '🥩', machine: 'grill', color: '#d9535f', cook: 2 },
      { name: '魔女のスープ', icon: '🍲', machine: 'pot', color: '#8bd450', cook: 2.2 },
      { name: '妖精のはちみつ', icon: '🍯', machine: 'dispenser', color: '#ffb52e', cook: 2.4 },
      { name: 'とろけるチーズ', icon: '🧀', machine: 'oven', color: '#ffd84a', cook: 2.6 },
      { name: 'ドラゴンエッグ', icon: '🥚', machine: 'wok', color: '#fff0c9', cook: 2.8 },
      { name: '宮廷ワイン', icon: '🍷', machine: 'bottles', color: '#a3244f', cook: 3.2 },
    ],
    pal: { outside: '#1d2a4f', outside2: '#22305a', path: '#5a6491', wall: '#4b3a78', wall2: '#584689', trim: '#ffd34d', floor: '#b9b3cf', floor2: '#aba4c4', hall: '#7a1f3d', hall2: '#6e1a36', counter: '#5b2a86', counterTop: '#ffe49a', accent: '#8a3fd1', dark: true },
    ambient: 'star', props: ['🌹', '🕯️', '🦄', '🔮'], tempo: 100, tune: [0, 3, 7, 8, 12, 8, 7, 3],
    up: { staff: 6, slots: 5, move: 4, cook: 4, price: 6, dish: 1 },
  },
];

export const LOOP_SCALE = 2e19;

/** レベル節目: 収入倍率。到達ごとに調理時間も15%短縮 */
export const MILESTONES: [level: number, mult: number][] = [[10, 2], [25, 2], [50, 3], [75, 2], [100, 3], [125, 2], [150, 3], [175, 2], [200, 3]];

export const ECON = {
  price: 3, priceStep: 2.4, unlock: 60, unlockStep: 8, upCost: 6, upStep: 6,
  upStart: 45, starBonus: 0.2, offlineRate: 0.5, offlineCap: 8 * 3600,
  feverTime: 30, feverCd: 150, freeBoxCd: 600, vipMul: 5,
};

// ---------- 装備 ----------
export type Slot = 'hat' | 'outfit' | 'tool';
export type Rarity = 0 | 1 | 2 | 3;
export type Effect = 'speed' | 'cook' | 'profit' | 'tip' | 'instant' | 'offline' | 'vip';
export type HatShape = 'band' | 'cap' | 'straw' | 'chef' | 'beret' | 'cat' | 'crown' | 'halo' | 'helmet' | 'pirate' | 'wizard';

export const RARITY = [
  { name: 'コモン', color: '#8a97a8' }, { name: 'レア', color: '#2f8fff' },
  { name: 'エピック', color: '#a644f0' }, { name: 'レジェンダリー', color: '#ff9500' },
] as const;
export const SLOT_NAME: Record<Slot, string> = { hat: '帽子', outfit: '服', tool: '調理器具' };
export const EFFECT_NAME: Record<Effect, string> = {
  speed: '移動速度', cook: '調理速度', profit: '利益', tip: 'チップ額', instant: '即完成率', offline: 'オフライン収益', vip: 'VIP来店率',
};

export interface Item { id: string; name: string; slot: Slot; rarity: Rarity; icon: string; fx: [Effect, number][]; color: string; shape?: HatShape }

const it = (id: string, name: string, slot: Slot, rarity: Rarity, icon: string, color: string, fx: [Effect, number][], shape?: HatShape): Item =>
  ({ id, name, slot, rarity, icon, color, fx, shape });

export const ITEMS: Item[] = [
  it('h1', 'ねじりはちまき', 'hat', 0, '🎀', '#ffffff', [['speed', 0.05]], 'band'),
  it('h2', '店員キャップ', 'hat', 0, '🧢', '#3f8cff', [['profit', 0.08]], 'cap'),
  it('h3', '麦わら帽子', 'hat', 1, '👒', '#f3c85a', [['speed', 0.12]], 'straw'),
  it('h4', 'コック帽', 'hat', 1, '👨‍🍳', '#ffffff', [['cook', 0.12]], 'chef'),
  it('h5', '芸術家のベレー帽', 'hat', 2, '🎨', '#c9365e', [['profit', 0.3], ['tip', 0.2]], 'beret'),
  it('h6', 'まねき猫の耳', 'hat', 2, '🐱', '#ffb84d', [['tip', 0.6], ['offline', 0.2]], 'cat'),
  it('h7', '王様のかんむり', 'hat', 3, '👑', '#ffcc22', [['profit', 0.8], ['tip', 0.5]], 'crown'),
  it('h8', '天使のわっか', 'hat', 3, '😇', '#fff07a', [['speed', 0.35], ['instant', 0.06]], 'halo'),
  it('o1', '白いエプロン', 'outfit', 0, '🥼', '#f7f7f7', [['cook', 0.05]]),
  it('o2', 'ボーダーシャツ', 'outfit', 0, '👕', '#5aa7e8', [['speed', 0.05]]),
  it('o3', 'デニムつなぎ', 'outfit', 1, '👖', '#3b62b8', [['speed', 0.12]]),
  it('o4', '藍染はっぴ', 'outfit', 1, '👘', '#27407f', [['profit', 0.15]]),
  it('o5', '一流シェフコート', 'outfit', 2, '🤵', '#30303c', [['cook', 0.25], ['profit', 0.15]]),
  it('o6', 'カンフー道着', 'outfit', 2, '🥋', '#f28a1d', [['speed', 0.25], ['cook', 0.1]]),
  it('o7', '黄金のタキシード', 'outfit', 3, '🕴️', '#f2b705', [['profit', 1.0], ['offline', 0.3]]),
  it('o8', '宇宙服', 'outfit', 3, '🧑‍🚀', '#dfe8f5', [['speed', 0.35], ['cook', 0.3]]),
  it('t1', '木べら', 'tool', 0, '🥄', '#c98f4e', [['cook', 0.05]]),
  it('t2', 'アルミ鍋', 'tool', 0, '🥘', '#aab4c0', [['profit', 0.08]]),
  it('t3', '鋼の包丁', 'tool', 1, '🔪', '#c8d2dd', [['cook', 0.12]]),
  it('t4', '鉄のフライパン', 'tool', 1, '🍳', '#4a4f59', [['profit', 0.15]]),
  it('t5', '魔法のスパイス', 'tool', 2, '🧂', '#b065f0', [['instant', 0.06], ['tip', 0.3]]),
  it('t6', '龍火のコンロ', 'tool', 2, '🔥', '#ff5a1f', [['cook', 0.3]]),
  it('t7', '伝説の名刀', 'tool', 3, '⚔️', '#7fe3ff', [['cook', 0.45], ['profit', 0.4]]),
  it('t8', '打ち出の小槌', 'tool', 3, '🔨', '#ffc400', [['profit', 0.9], ['instant', 0.05]]),
  it('h9', '龍のはちまき', 'hat', 1, '🐲', '#e8472b', [['cook', 0.1], ['speed', 0.05]], 'band'),
  it('h10', '宇宙ヘルメット', 'hat', 2, '👩‍🚀', '#dfe8f5', [['speed', 0.2], ['offline', 0.2]], 'helmet'),
  it('h11', '海賊船長の帽子', 'hat', 1, '🏴‍☠️', '#2f2b3d', [['profit', 0.16]], 'pirate'),
  it('h12', '大魔法使いの帽子', 'hat', 2, '🧙', '#6a3fc9', [['instant', 0.05], ['cook', 0.15]], 'wizard'),
  it('o9', '福ふくちゃんちゃんこ', 'outfit', 1, '🧧', '#e2402f', [['tip', 0.4], ['profit', 0.08]]),
  it('o10', '天使のころも', 'outfit', 3, '👼', '#fffbe6', [['speed', 0.4], ['tip', 0.8]]),
  it('o11', '海賊のベスト', 'outfit', 0, '🦺', '#7a4327', [['profit', 0.08]]),
  it('o12', '星くずローブ', 'outfit', 2, '🌌', '#3b3a8f', [['profit', 0.3], ['instant', 0.04]]),
  it('t9', '招き小判', 'tool', 0, '🪙', '#ffcc22', [['tip', 0.25]]),
  it('t10', 'レーザー調理器', 'tool', 2, '🔦', '#5ff2ff', [['cook', 0.28], ['speed', 0.08]]),
  it('t11', '黄金のコンパス', 'tool', 1, '🧭', '#e2b64a', [['speed', 0.12]]),
  it('t12', '賢者の杖', 'tool', 3, '🪄', '#c17bff', [['instant', 0.1], ['profit', 0.6]]),
];
export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const ITEM_MAX = 10;

/** セット装備: 2つで fx2、3つでさらに fx3 */
export interface GearSet { id: string; name: string; items: [string, string, string]; fx2: [Effect, number]; fx3: [Effect, number] }
export const SETS: GearSet[] = [
  { id: 'part', name: 'バイトデビュー', items: ['h2', 'o2', 't1'], fx2: ['profit', 0.1], fx3: ['speed', 0.2] },
  { id: 'fest', name: 'お祭り大将', items: ['h1', 'o4', 't8'], fx2: ['speed', 0.1], fx3: ['profit', 0.5] },
  { id: 'chef', name: '一流シェフ', items: ['h4', 'o5', 't3'], fx2: ['cook', 0.12], fx3: ['profit', 0.45] },
  { id: 'luck', name: '福まねき', items: ['h6', 'o9', 't9'], fx2: ['tip', 0.5], fx3: ['vip', 0.8] },
  { id: 'kung', name: 'カンフーマスター', items: ['h9', 'o6', 't6'], fx2: ['speed', 0.15], fx3: ['cook', 0.35] },
  { id: 'pirate', name: '海賊団', items: ['h11', 'o11', 't11'], fx2: ['profit', 0.2], fx3: ['profit', 0.4] },
  { id: 'magic', name: '大魔法使い', items: ['h12', 'o12', 't12'], fx2: ['instant', 0.05], fx3: ['profit', 0.9] },
  { id: 'space', name: '宇宙飛行士', items: ['h10', 'o8', 't10'], fx2: ['offline', 0.5], fx3: ['speed', 0.4] },
  { id: 'angel', name: '天使の休日', items: ['h8', 'o10', 't5'], fx2: ['tip', 1], fx3: ['speed', 0.4] },
  { id: 'royal', name: '王家の威光', items: ['h7', 'o7', 't7'], fx2: ['profit', 0.5], fx3: ['profit', 1.2] },
];

/** 料理図鑑: 提供回数で★が増え、その料理の価格が★ごとに上がる（転生しても残る） */
export const MASTERY = { tiers: [30, 150, 600, 2500, 10000], gems: [2, 4, 8, 15, 30], bonus: 0.2, global: 0.01 };
export const dishKey = (stage: StageDef, k: number) => `${stage.id}:${k}`;
export const starsOf = (n: number) => MASTERY.tiers.filter((t) => n >= t).length;

// ---------- チャレンジ営業 ----------
export interface ChallengeMods { staff?: boolean; upgrades?: boolean; move?: number; cook?: number; instant?: number; slots?: number; spawn?: number; vip?: boolean; fly?: number; fever?: boolean }
export interface Challenge { id: string; name: string; icon: string; stage: number; rule: string; score: 'served' | 'earned' | 'flies'; sec: number; money: number; goals: [number, number, number]; mods: ChallengeMods }
const ch = (id: string, name: string, icon: string, stage: number, rule: string, score: Challenge['score'], money: number, goals: [number, number, number], mods: ChallengeMods): Challenge =>
  ({ id, name, icon, stage, rule, score, sec: 120, money, goals, mods });
/** money と、売上の goals は店舗のスケール倍率を掛ける前の値 */
export const CHALLENGES: Challenge[] = [
  ch('c1', '開店ダッシュ', '🏃', 0, '資金多めでスタート。とにかく多く提供しよう', 'served', 600, [16, 24, 32], {}),
  ch('c2', 'ハチの大群', '🐝', 0, 'ゴールデンフライが次々に飛んでくる', 'flies', 0, [12, 20, 30], { fly: 1.2 }),
  ch('c3', 'セレブ貸し切り', '👑', 1, 'お客さん全員がVIP！', 'earned', 300, [150000, 500000, 1200000], { vip: true }),
  ch('c4', '大行列', '🙋', 1, '最初から満席。お客さんが途切れない', 'served', 1500, [20, 30, 40], { slots: 7, spawn: 0.3 }),
  ch('c5', '音速の店員', '💨', 2, '全員の移動速度が2.5倍', 'served', 1500, [18, 28, 37], { move: 2.5 }),
  ch('c6', 'ワンオペ', '😵', 3, 'スタッフは雇えない。ひとりで回せ！', 'served', 5000, [9, 14, 18], { staff: false }),
  ch('c7', '神速の包丁', '⚡', 4, 'すべての調理が一瞬で終わる', 'earned', 1000, [15000, 45000, 90000], { instant: 1 }),
  ch('c8', '改善禁止令', '🚫', 5, '店舗の改善が使えない。料理レベルだけで勝負', 'earned', 1500, [1500, 3500, 6500], { upgrades: false }),
  ch('c9', '無重力厨房', '🪐', 6, '全員の移動速度が半分', 'served', 8000, [13, 20, 26], { move: 0.5 }),
  ch('c10', '終わらない夏祭り', '🎆', 7, '2分間ずっとフィーバー！', 'earned', 1000, [50000, 120000, 240000], { fever: true }),
  ch('c11', '深海の圧力', '🌊', 8, '調理速度が半分。設備への投資がカギ', 'served', 10000, [15, 23, 30], { cook: 0.5 }),
  ch('c12', '王様の晩餐会', '🏰', 9, '満席・全員VIP・ずっとフィーバー', 'earned', 3000, [5000000, 18000000, 45000000], { vip: true, slots: 7, spawn: 0.5, fever: true }),
];
export const CHAL_REWARD: Reward[] = [{ gems: 15 }, { gems: 25 }, { box: 'gold', n: 1 }];

// ---------- 常連客 ----------
export interface GuestLook { sp: 'human' | 'cat' | 'bear' | 'bunny' | 'dog' | 'frog' | 'panda' | 'alien'; skin: string; hair: string; shirt: string; style: number; hat?: { shape: HatShape; color: string }; shades?: boolean; stripes?: boolean; apron?: string }
export interface Guest { id: string; name: string; line: string; /** 出会える店舗（0始まり、最高到達） */ need: number; fx: [Effect, number]; look: GuestLook }
const gu = (id: string, name: string, line: string, need: number, fx: [Effect, number], look: GuestLook): Guest => ({ id, name, line, need, fx, look });
/** fx はハート1つごとの効果 */
export const GUESTS: Guest[] = [
  gu('farmer', '農家のタネじい', '「うちのレモンは世界一じゃ」', 0, ['profit', 0.03], { sp: 'human', skin: '#ffd3ad', hair: '#f2f2f2', shirt: '#6aa84f', style: 0, hat: { shape: 'straw', color: '#f3c85a' }, apron: '#d9b27a' }),
  gu('idol', 'うさぎアイドル ミミ', '「差し入れ、100個くださいっ」', 0, ['tip', 0.08], { sp: 'bunny', skin: '#ffffff', hair: '#fff', shirt: '#ff7dbb', style: 0, stripes: true }),
  gu('boss', 'ねこ社長', '「経費で落とすニャ」', 0, ['profit', 0.04], { sp: 'cat', skin: '#fff1df', hair: '#fff', shirt: '#30303c', style: 0, shades: true }),
  gu('painter', '画家のルネ', '「この一杯は…芸術だ」', 1, ['tip', 0.1], { sp: 'human', skin: '#ffe0c2', hair: '#e6a93a', shirt: '#5a8fd8', style: 1, hat: { shape: 'beret', color: '#c9365e' }, apron: '#fff' }),
  gu('frog', 'カエル探偵', '「においで分かる。犯人は…焼きたてだ」', 1, ['vip', 0.05], { sp: 'frog', skin: '#86d15a', hair: '#fff', shirt: '#b98a5a', style: 0, hat: { shape: 'cap', color: '#a5764a' } }),
  gu('bear', 'くま親方', '「腹が減っては家は建たん」', 2, ['cook', 0.02], { sp: 'bear', skin: '#b57b4a', hair: '#fff', shirt: '#3b62b8', style: 0, hat: { shape: 'band', color: '#ffffff' } }),
  gu('racer', '爆走レーサー ハヤテ', '「注文は0.1秒で頼む」', 2, ['speed', 0.02], { sp: 'dog', skin: '#f1d0a0', hair: '#fff', shirt: '#e5262f', style: 0, hat: { shape: 'helmet', color: '#ff5b3d' }, stripes: true }),
  gu('ninja', '忍者カゲマル', '「拙者、替え玉を所望する」', 3, ['speed', 0.025], { sp: 'human', skin: '#ffd3ad', hair: '#2f2b3d', shirt: '#2f2b3d', style: 3, hat: { shape: 'band', color: '#4b4766' } }),
  gu('panda', 'パンダ老師', '「食とは、すなわち宇宙」', 3, ['cook', 0.025], { sp: 'panda', skin: '#ffffff', hair: '#fff', shirt: '#f28a1d', style: 0 }),
  gu('chef', '三つ星シェフ ガストン', '「弟子にしてくれないか」', 4, ['cook', 0.03], { sp: 'human', skin: '#eab98d', hair: '#4b2e2a', shirt: '#f7f7f7', style: 0, hat: { shape: 'chef', color: '#ffffff' } }),
  gu('pirate', '海賊キャプテン・ドク', '「宝の地図と交換でどうだ」', 5, ['profit', 0.05], { sp: 'human', skin: '#b97f57', hair: '#8c5230', shirt: '#7a1f2b', style: 1, hat: { shape: 'pirate', color: '#2f2b3d' } }),
  gu('astro', '宇宙飛行士ソラ', '「地球の味がする…」', 6, ['offline', 0.08], { sp: 'human', skin: '#ffe0c2', hair: '#8c5230', shirt: '#dfe8f5', style: 0, hat: { shape: 'helmet', color: '#ffffff' } }),
  gu('alien', 'ピポ星人', '「ピポポ（おいしい）」', 6, ['instant', 0.004], { sp: 'alien', skin: '#8df0a8', hair: '#fff', shirt: '#7a6bff', style: 0 }),
  gu('witch', '魔女のグリモ', '「隠し味は、ひみつ」', 7, ['instant', 0.005], { sp: 'human', skin: '#ffe0c2', hair: '#6a5acd', shirt: '#3b2a6b', style: 1, hat: { shape: 'wizard', color: '#6a3fc9' } }),
  gu('angel', '見習い天使リル', '「天国にも出前できますか？」', 8, ['tip', 0.2], { sp: 'human', skin: '#ffe9d6', hair: '#ffe08a', shirt: '#fffbe6', style: 1, hat: { shape: 'halo', color: '#fff07a' } }),
  gu('king', 'はらぺこ王', '「国ごと買おう」', 9, ['profit', 0.08], { sp: 'human', skin: '#ffe0c2', hair: '#e6a93a', shirt: '#a3244f', style: 0, hat: { shape: 'crown', color: '#ffcc22' } }),
];
export const GUEST_BY_ID = new Map(GUESTS.map((g) => [g.id, g]));
export const FRIEND = { tiers: [1, 4, 10, 25, 60], medals: [2, 3, 5, 8, 15], mul: 3 };
export const heartsOf = (n: number) => FRIEND.tiers.filter((t) => n >= t).length;

// ---------- 店内イベント ----------
export type EventKind = 'group' | 'critic' | 'thief' | 'sale';
export const EVENTS: Record<EventKind, { name: string; icon: string; desc: string; sec: number; medals: number }> = {
  group: { name: '団体客', icon: '🚌', desc: 'お客さんが次々にやってくる！', sec: 20, medals: 2 },
  critic: { name: '料理評論家', icon: '🧐', desc: 'タップして優先！ 待たせると帰っちゃう', sec: 40, medals: 4 },
  thief: { name: 'どろぼうネコ', icon: '🐈‍⬛', desc: '逃げる前にタップでつかまえろ！', sec: 9, medals: 3 },
  sale: { name: 'タイムセール', icon: '📣', desc: '', sec: 25, medals: 2 },
};
export const CRITIC_WAIT = 13;

// ---------- 内装（メダルで購入。持っているだけで効果がたまり、飾るものは自由） ----------
export type DecorSlot = 'floor' | 'rug' | 'garland' | 'counter' | 'statue';
export const DECOR_SLOT: Record<DecorSlot, string> = { floor: 'ゆか', rug: 'ラグ', garland: 'ガーランド', counter: 'カウンター飾り', statue: '入口の置物' };
export interface Decor { id: string; slot: DecorSlot; name: string; cost: number; fx: [Effect, number]; icon: string; colors: string[] }
const de = (id: string, slot: DecorSlot, name: string, cost: number, fx: [Effect, number], icon: string, ...colors: string[]): Decor => ({ id, slot, name, cost, fx, icon, colors });
export const DECOR: Decor[] = [
  de('f1', 'floor', 'ウォールナットの床', 12, ['speed', 0.03], '🪵', '#a8744a', '#996840'),
  de('f2', 'floor', 'さくらタイル', 30, ['tip', 0.2], '🌸', '#ffe3ec', '#ffcfdf'),
  de('f3', 'floor', '大理石の床', 70, ['profit', 0.15], '🏛️', '#f4f4f8', '#dcdde8'),
  de('f4', 'floor', '黄金の床', 160, ['profit', 0.35], '✨', '#ffdf70', '#ffcf45'),
  de('r1', 'rug', 'レッドカーペット', 10, ['vip', 0.1], '🟥', '#d3263a', '#ffcf45'),
  de('r2', 'rug', '花がらラグ', 25, ['tip', 0.2], '🌼', '#6cc3a0', '#fff3c2'),
  de('r3', 'rug', 'ペルシャじゅうたん', 65, ['vip', 0.25], '🧞', '#2f3f8f', '#f0b13c'),
  de('r4', 'rug', '銀河のラグ', 140, ['profit', 0.3], '🌌', '#2a1d5e', '#8ff0ff'),
  de('g1', 'garland', '三角フラッグ', 10, ['speed', 0.03], '🎏', '#ff5b6e', '#ffce3a', '#4dc3ff', '#6ddc7f'),
  de('g2', 'garland', 'お花のガーランド', 28, ['offline', 0.2], '💐', '#ff9ac0', '#fff', '#ffd76a'),
  de('g3', 'garland', 'イルミネーション', 60, ['speed', 0.08], '💡', '#fff27a', '#7ae8ff', '#ff9af0'),
  de('g4', 'garland', '星のガーランド', 130, ['cook', 0.15], '⭐', '#ffd23f', '#fff6b0'),
  de('c1', 'counter', '一輪ざし', 8, ['tip', 0.1], '🌷'), de('c2', 'counter', '招きねこ', 30, ['vip', 0.15], '🐱'),
  de('c3', 'counter', 'ミラーボール', 75, ['cook', 0.1], '🪩'), de('c4', 'counter', '優勝トロフィー', 150, ['profit', 0.35], '🏆'),
  de('s1', 'statue', '観葉植物', 10, ['cook', 0.03], '🪴'), de('s2', 'statue', 'モアイ像', 35, ['offline', 0.3], '🗿'),
  de('s3', 'statue', '噴水', 80, ['speed', 0.1], '⛲'), de('s4', 'statue', '守り神ドラゴン', 180, ['profit', 0.5], '🐉'),
];
export const DECOR_BY_ID = new Map(DECOR.map((d) => [d.id, d]));

// ---------- スキル星（転生でもらえる星で習得） ----------
export type SkillId = 'mgr' | 'mgr2' | 'afever' | 'afly' | 'twin' | 'fever3' | 'spoon' | 'crew' | 'fame' | 'medal' | 'vein' | 'nova';
export interface Skill { id: SkillId; name: string; icon: string; branch: 0 | 1 | 2; max: number; cost: number; req?: SkillId; desc: (l: number) => string }
export const BRANCHES = ['自動化', '売上', '名声'];
export const SKILLS: Skill[] = [
  { id: 'mgr', name: '見習い店長', icon: '🧑‍💼', branch: 0, max: 1, cost: 3, desc: () => '料理の解放とレベルアップを自動でおこなう（所持金の20%以内の買い物だけ）' },
  { id: 'mgr2', name: '敏腕店長', icon: '👩‍💼', branch: 0, max: 1, cost: 4, req: 'mgr', desc: () => '店舗の改善も自動で購入する（所持金の50%以内の買い物だけ）' },
  { id: 'afever', name: 'お祭り係', icon: '🎇', branch: 0, max: 1, cost: 4, req: 'mgr2', desc: () => '使えるようになったフィーバーを自動で発動する' },
  { id: 'afly', name: 'ハチ使い', icon: '🐝', branch: 0, max: 1, cost: 5, req: 'afever', desc: () => 'ゴールデンフライを4秒で自動的につかまえる' },
  { id: 'twin', name: 'おかわり上手', icon: '🍽️', branch: 1, max: 5, cost: 2, desc: (l) => `${l * 8}%の確率で、お客さんが2倍払う` },
  { id: 'fever3', name: '大フィーバー', icon: '🔥', branch: 1, max: 2, cost: 4, req: 'twin', desc: (l) => `フィーバー中の売上が${2 + l}倍になる` },
  { id: 'spoon', name: '金のスプーン', icon: '🥄', branch: 1, max: 5, cost: 3, req: 'fever3', desc: (l) => `すべての利益 ${(1.5 ** l).toFixed(1)}倍` },
  { id: 'nova', name: '超新星', icon: '💫', branch: 1, max: 50, cost: 5, req: 'spoon', desc: (l) => `すべての利益 ${(1.25 ** l).toFixed(1)}倍` },
  { id: 'crew', name: '頼れる仲間', icon: '👨‍🍳', branch: 2, max: 2, cost: 2, desc: (l) => `どの店でも最初からスタッフ+${l}人` },
  { id: 'fame', name: '名店のうわさ', icon: '📰', branch: 2, max: 3, cost: 2, req: 'crew', desc: (l) => `常連客と店内イベントの頻度 +${l * 25}%` },
  { id: 'medal', name: 'メダル職人', icon: '🏅', branch: 2, max: 3, cost: 3, req: 'fame', desc: (l) => `もらえるメダル +${l * 35}%` },
  { id: 'vein', name: 'ジェム鉱脈', icon: '💎', branch: 2, max: 4, cost: 4, req: 'medal', desc: (l) => `転生でもらえるジェム +${l * 25}%` },
];
export const SKILL_BY_ID = new Map(SKILLS.map((x) => [x.id, x]));
export const skillCost = (x: Skill, lv: number) => x.cost + lv * (x.id === 'nova' ? 2 : 1);
export const prestigeStars = (cleared: number) => (cleared < PRESTIGE.need ? 0 : cleared - 2);

/** ログインボーナス（7日で一周。休んでもリセットされない） */
export const LOGIN: Reward[] = [{ gems: 10 }, { box: 'wood', n: 1 }, { gems: 20 }, { box: 'wood', n: 2 }, { gems: 30 }, { box: 'silver', n: 2 }, { box: 'gold', n: 1 }];

export type BoxKind = 'wood' | 'silver' | 'gold';
export const BOXES: Record<BoxKind, { name: string; gems: number; odds: number[]; color: string; edge: string }> = {
  wood: { name: '木箱', gems: 10, odds: [70, 26, 4, 0], color: '#c98a4b', edge: '#8a5627' },
  silver: { name: '銀箱', gems: 35, odds: [32, 48, 17, 3], color: '#c3d0de', edge: '#7c8da0' },
  gold: { name: '金箱', gems: 100, odds: [0, 42, 44, 14], color: '#ffce3a', edge: '#c78a00' },
};
export const BOX_KINDS: BoxKind[] = ['wood', 'silver', 'gold'];

// ---------- 目標 ----------
export const STATS = ['served', 'levels', 'boxes', 'flies', 'vips', 'clears', 'fevers', 'cheers', 'items',
  'staff', 'upgrades', 'topLevel', 'prestiges', 'pets', 'petOrders', 'petTips', 'dailies', 'vault', 'stars', 'chalStars', 'logins', 'guests', 'hearts', 'events', 'critics', 'thieves', 'decor', 'skills'] as const;
export type Stat = (typeof STATS)[number];
export const GOALS: { id: Stat; name: string; icon: string; tiers: number[]; gems: number }[] = [
  { id: 'served', name: '料理を{n}皿とどける', icon: '🍽️', tiers: [20, 100, 400, 1500, 5000, 15000, 50000, 200000], gems: 6 },
  { id: 'levels', name: '料理のレベルを合計{n}上げる', icon: '⬆️', tiers: [20, 100, 300, 800, 1800, 3500, 7000, 15000], gems: 6 },
  { id: 'vips', name: 'VIP客を{n}人もてなす', icon: '👑', tiers: [1, 5, 20, 60, 150, 400, 1000], gems: 6 },
  { id: 'flies', name: 'ゴールデンフライを{n}匹つかまえる', icon: '✨', tiers: [1, 5, 20, 60, 150, 400, 1000], gems: 6 },
  { id: 'fevers', name: 'フィーバーを{n}回発動する', icon: '🔥', tiers: [1, 5, 20, 60, 150, 400], gems: 6 },
  { id: 'cheers', name: 'スタッフを{n}回応援する', icon: '📣', tiers: [3, 20, 100, 400, 1500], gems: 4 },
  { id: 'boxes', name: '箱を{n}個あける', icon: '🎁', tiers: [1, 5, 15, 40, 100, 300], gems: 8 },
  { id: 'items', name: '装備を{n}種類あつめる', icon: '🎩', tiers: [3, 8, 14, 20, 24, 30, 36], gems: 15 },
  { id: 'clears', name: '店舗を{n}回リニューアルする', icon: '🚚', tiers: [1, 2, 3, 4, 5, 6, 7, 10, 15, 20, 30, 50], gems: 20 },
];

// ---------- 実績（1回きり） ----------
export interface Reward { gems?: number; box?: BoxKind; n?: number }
/** stat のほか、装備の状態から計算する特別な指標も使える */
export type Metric = Stat | 'legend' | 'maxGear' | 'fullSet' | 'hours' | 'setBonus' | 'shops' | 'friends';
export interface Achievement { id: string; name: string; icon: string; metric: Metric; goal: number; reward: Reward }
const ac = (id: string, name: string, icon: string, metric: Metric, goal: number, reward: Reward): Achievement => ({ id, name, icon, metric, goal, reward });
export const ACHIEVEMENTS: Achievement[] = [
  ac('serve100', '料理を100回提供する', '🍽️', 'served', 100, { gems: 10 }),
  ac('serve2k', '料理を2,000回提供する', '🍱', 'served', 2000, { box: 'silver' }),
  ac('serve20k', '料理を20,000回提供する', '🏅', 'served', 20000, { box: 'gold', n: 2 }),
  ac('staff5', 'スタッフを5人雇う', '🧑‍🍳', 'staff', 5, { box: 'wood', n: 2 }),
  ac('staff30', 'スタッフを累計30人雇う', '👥', 'staff', 30, { box: 'gold' }),
  ac('vip10', 'VIP客を10人接客する', '👑', 'vips', 10, { gems: 15 }),
  ac('vip100', 'VIP客を100人接客する', '💎', 'vips', 100, { box: 'gold' }),
  ac('up50', '店舗の改善を50回おこなう', '📈', 'upgrades', 50, { box: 'silver' }),
  ac('up200', '店舗の改善を200回おこなう', '🏗️', 'upgrades', 200, { box: 'gold' }),
  ac('lv50', '料理をLv.50まで育てる', '⭐', 'topLevel', 50, { gems: 15 }),
  ac('lv100', '料理をLv.100まで育てる', '🌟', 'topLevel', 100, { gems: 30 }),
  ac('fly30', 'ゴールデンフライを30匹つかまえる', '✨', 'flies', 30, { box: 'silver' }),
  ac('fever25', 'フィーバーを25回発動する', '🔥', 'fevers', 25, { gems: 20 }),
  ac('move1', 'はじめてのリニューアル移転', '🚚', 'clears', 1, { gems: 10 }),
  ac('move5', '寿司レストランを制覇する', '🍣', 'clears', 5, { box: 'gold' }),
  ac('pre1', 'はじめての転生', '🌈', 'prestiges', 1, { gems: 50 }),
  ac('pre5', '転生を5回おこなう', '♾️', 'prestiges', 5, { box: 'gold', n: 3 }),
  ac('pet1', '相棒をむかえる', '🐹', 'pets', 1, { gems: 15 }),
  ac('pet7', '相棒を7匹すべてそろえる', '🐾', 'pets', 7, { gems: 150 }),
  ac('petOrd', '相棒が注文を100回とる', '📝', 'petOrders', 100, { box: 'silver' }),
  ac('petTip', '相棒がチップを100回はこぶ', '🪙', 'petTips', 100, { box: 'silver' }),
  ac('legend', 'レジェンダリー装備を手に入れる', '🎩', 'legend', 1, { gems: 30 }),
  ac('gearMax', '装備をLv.10まで育てる', '⚔️', 'maxGear', 10, { box: 'gold' }),
  ac('fullset', '帽子・服・調理器具をぜんぶ装備する', '🦸', 'fullSet', 3, { box: 'wood' }),
  ac('daily10', 'デイリーミッションを10個達成する', '📅', 'dailies', 10, { box: 'gold' }),
  ac('vault10', '永続パークを合計10回強化する', '🏛️', 'vault', 10, { box: 'silver', n: 2 }),
  ac('star10', '料理図鑑の★を10個あつめる', '📖', 'stars', 10, { gems: 20 }),
  ac('star60', '料理図鑑の★を60個あつめる', '📚', 'stars', 60, { box: 'gold', n: 2 }),
  ac('star150', '料理図鑑の★を150個あつめる', '🏆', 'stars', 150, { box: 'gold', n: 5 }),
  ac('chal1', 'チャレンジ営業で★を1個とる', '🏁', 'chalStars', 1, { gems: 15 }),
  ac('chal18', 'チャレンジ営業で★を18個とる', '🥈', 'chalStars', 18, { box: 'gold', n: 2 }),
  ac('chal36', 'チャレンジ営業を全制覇する', '🥇', 'chalStars', 36, { box: 'gold', n: 5 }),
  ac('set3', 'セット装備を3つそろえて装備する', '👗', 'setBonus', 3, { box: 'gold' }),
  ac('shop10', '10店舗目にたどりつく', '🏰', 'shops', 10, { box: 'gold', n: 3 }),
  ac('login7', '7日ログインする', '🗓️', 'logins', 7, { box: 'gold' }),
  ac('guest8', '常連客8人と知り合う', '🤝', 'friends', 8, { box: 'gold' }),
  ac('guest16', '常連客16人全員と知り合う', '🎊', 'friends', 16, { box: 'gold', n: 3 }),
  ac('heart20', '常連客とのハートを20個あつめる', '💗', 'hearts', 20, { gems: 60 }),
  ac('heart80', '常連客全員と大親友になる', '💖', 'hearts', 80, { box: 'gold', n: 10 }),
  ac('event30', '店内イベントを30回成功させる', '🎪', 'events', 30, { box: 'gold', n: 2 }),
  ac('critic10', '料理評論家を10回うならせる', '🧐', 'critics', 10, { box: 'gold' }),
  ac('thief10', 'どろぼうネコを10回つかまえる', '🐈‍⬛', 'thieves', 10, { box: 'silver', n: 2 }),
  ac('decor5', '内装を5つ手に入れる', '🪴', 'decor', 5, { gems: 40 }),
  ac('decor20', '内装をすべて手に入れる', '🏛️', 'decor', 20, { box: 'gold', n: 5 }),
  ac('skill5', 'スキル星を合計5回習得する', '🌠', 'skills', 5, { box: 'gold', n: 2 }),
  ac('play5', '合計5時間プレイする', '⏰', 'hours', 5, { box: 'gold' }),
];

// ---------- デイリーミッション ----------
export interface Mission { id: string; name: string; icon: string; stat: Stat; goal: number; gems: number; pet?: boolean }
export const MISSIONS: Mission[] = [
  { id: 'd_serve', name: '料理を100回提供する', icon: '🍽️', stat: 'served', goal: 100, gems: 8 },
  { id: 'd_serve2', name: '料理を300回提供する', icon: '🍱', stat: 'served', goal: 300, gems: 14 },
  { id: 'd_level', name: '料理のレベルを50上げる', icon: '⬆️', stat: 'levels', goal: 50, gems: 10 },
  { id: 'd_vip', name: 'VIP客を5人接客する', icon: '👑', stat: 'vips', goal: 5, gems: 10 },
  { id: 'd_fly', name: 'ゴールデンフライを5匹つかまえる', icon: '✨', stat: 'flies', goal: 5, gems: 10 },
  { id: 'd_fever', name: 'フィーバーを3回発動する', icon: '🔥', stat: 'fevers', goal: 3, gems: 8 },
  { id: 'd_cheer', name: 'スタッフを10回応援する', icon: '📣', stat: 'cheers', goal: 10, gems: 6 },
  { id: 'd_box', name: '箱を2個あける', icon: '🎁', stat: 'boxes', goal: 2, gems: 10 },
  { id: 'd_up', name: '店舗の改善を5回おこなう', icon: '📈', stat: 'upgrades', goal: 5, gems: 8 },
  { id: 'd_guest', name: '常連客を5回もてなす', icon: '🤝', stat: 'guests', goal: 5, gems: 10 },
  { id: 'd_event', name: '店内イベントを3回成功させる', icon: '🎪', stat: 'events', goal: 3, gems: 12 },
  { id: 'd_pet', name: '相棒がチップを10回はこぶ', icon: '🐾', stat: 'petTips', goal: 10, gems: 8, pet: true },
];
export const MISSION_BY_ID = new Map(MISSIONS.map((m) => [m.id, m]));
export const DAILY_COUNT = 4;
export const DAILY_BONUS = { gems: 15, box: 'silver' as BoxKind };

// ---------- 永続パーク（Vault） ----------
export type PerkId = 'seed' | 'profit' | 'offline' | 'cap' | 'luck' | 'vip' | 'speed' | 'cook' | 'fever' | 'fly' | 'pet';
export interface Perk { id: PerkId; name: string; icon: string; max: number; cost: number; grow: number; desc: (lv: number) => string }
export const PERKS: Perk[] = [
  { id: 'seed', name: '開店資金', icon: '💰', max: 8, cost: 40, grow: 1.5, desc: (l) => (l ? `次の店舗から 最初の解放費用の${(seedFunds(l) / 60).toLocaleString('ja-JP', { maximumFractionDigits: 0 })}倍を持って開店` : '資金なしで開店') },
  { id: 'profit', name: '老舗ののれん', icon: '🏮', max: 20, cost: 50, grow: 1.25, desc: (l) => `すべての利益 +${l * 20}%` },
  { id: 'offline', name: '夜勤マニュアル', icon: '🌙', max: 10, cost: 40, grow: 1.35, desc: (l) => `オフライン収益 +${l * 25}%` },
  { id: 'cap', name: '24時間営業', icon: '🕰️', max: 8, cost: 50, grow: 1.4, desc: (l) => `オフライン収益の上限 ${8 + l * 2}時間` },
  { id: 'luck', name: '四つ葉のクローバー', icon: '🍀', max: 10, cost: 60, grow: 1.35, desc: (l) => `箱からエピック以上が +${l * 15}% 出やすい` },
  { id: 'vip', name: 'VIPラウンジ', icon: '🎬', max: 10, cost: 40, grow: 1.35, desc: (l) => `VIP客の来店率 +${l * 15}%` },
  { id: 'speed', name: '風のくつ', icon: '👟', max: 10, cost: 50, grow: 1.35, desc: (l) => `全員の移動速度 +${l * 5}%` },
  { id: 'cook', name: '秘伝のレシピ', icon: '📜', max: 10, cost: 50, grow: 1.35, desc: (l) => `全員の調理速度 +${l * 5}%` },
  { id: 'fever', name: '終わらない祭り', icon: '🎆', max: 10, cost: 40, grow: 1.35, desc: (l) => `フィーバー時間 +${l * 3}秒` },
  { id: 'fly', name: '黄金のみつ', icon: '🍯', max: 10, cost: 30, grow: 1.35, desc: (l) => `ゴールデンフライの報酬 +${l * 25}%` },
  { id: 'pet', name: '相棒のきずな', icon: '🦴', max: 8, cost: 50, grow: 1.4, desc: (l) => `相棒が注文をとる間隔 -${l * 6}%` },
];
export const PERK_BY_ID = new Map(PERKS.map((x) => [x.id, x]));
export const perkCost = (x: Perk, lv: number) => Math.round(x.cost * x.grow ** lv);
/** 開店資金（店舗のコストの桁を掛ける前の値） */
export function seedFunds(lv: number) { return lv ? 120 * 4 ** (lv - 1) : 0; }
/** 幸運パークを反映した排出率（合計100） */
export function boxOdds(kind: BoxKind, luck: number): number[] {
  const w = BOXES[kind].odds.map((o, i) => o * (i >= 2 ? 1 + 0.15 * luck : 1)), sum = w.reduce((a, b) => a + b);
  return w.map((x) => (x / sum) * 100);
}
export const PRESTIGE = { need: 5, base: 200, extra: 100, bonus: 0.15 };

// ---------- ペット ----------
export type PetId = 'ham' | 'cat' | 'dog' | 'rabbit' | 'penguin' | 'fox' | 'dragon';
export interface Pet { id: PetId; name: string; gems: number; /** 注文をとる間隔(秒) */ every: number; /** 運ぶチップ（売上に対する割合） */ tip: number; fx: [Effect, number]; line: string }
export const PETS: Pet[] = [
  { id: 'ham', name: 'ハムスター', gems: 0, every: 14, tip: 0.3, fx: ['tip', 0.1], line: 'ほっぺにチップをつめこむ' },
  { id: 'cat', name: 'ねこ', gems: 60, every: 13, tip: 0.6, fx: ['tip', 0.4], line: 'チップ集めが大とくい' },
  { id: 'dog', name: 'いぬ', gems: 60, every: 8, tip: 0.35, fx: ['speed', 0.06], line: '注文とりが大とくい' },
  { id: 'rabbit', name: 'うさぎ', gems: 120, every: 9, tip: 0.4, fx: ['speed', 0.12], line: 'みんなの足どりが軽くなる' },
  { id: 'penguin', name: 'ペンギン', gems: 180, every: 9, tip: 0.45, fx: ['cook', 0.15], line: 'キッチンをてきぱき手伝う' },
  { id: 'fox', name: 'きつね', gems: 280, every: 8, tip: 0.6, fx: ['vip', 0.4], line: 'VIP客をまねきよせる' },
  { id: 'dragon', name: 'ちびドラゴン', gems: 600, every: 6, tip: 0.8, fx: ['profit', 0.4], line: '炎のちからで利益アップ' },
];
export const PET_BY_ID = new Map(PETS.map((x) => [x.id, x]));
export const PET_MAX = 10;
export const petCost = (x: Pet, lv: number) => 10 + Math.round((x.gems * 0.12 + 5) * lv);

// ---------- 店舗アップグレード ----------
export type UpKind = 'staff' | 'slots' | 'move' | 'cook' | 'price' | 'dish' | 'instant' | 'spawn' | 'tip' | 'vip' | 'fever';
export interface Upgrade { id: string; kind: UpKind; dish: number; name: string; desc: string; icon: IconSpec; cost: number }

export interface StageInfo { def: StageDef; index: number; loop: number; /** 売上の桁 */ scale: number; /** コストの桁（周回すると装備の強さぶん重くなる） */ cost: number }
export function stageInfo(index: number): StageInfo {
  const loop = Math.floor(index / STAGES.length);
  const def = STAGES[index % STAGES.length];
  const scale = def.scale * LOOP_SCALE ** loop;
  return { def, index, loop, scale, cost: loop ? scale * 120 * 3 ** (loop - 1) : scale };
}

export const upgradeCache = new Map<number, Upgrade[]>();
export function upgradesFor(index: number): Upgrade[] {
  const hit = upgradeCache.get(index);
  if (hit) return hit;
  const { def, cost } = stageInfo(index);
  const D = def.dishes.length;
  const endCost = ECON.upCost * ECON.upStep ** (D - 1) * def.growth ** (def.target * 0.97) * 3;
  const list: (Omit<Upgrade, 'cost'> & { pos: number })[] = [];
  const add = (kind: UpKind, n: number, from: number, to: number, name: (i: number) => string, desc: string, icon: IconSpec, dish = -1) => {
    for (let i = 0; i < n; i++) {
      const pos = n === 1 ? from : from + ((to - from) * i) / (n - 1);
      list.push({ id: `${kind}${dish >= 0 ? dish : ''}_${i}`, kind, dish, name: name(i), desc, icon, pos });
    }
  };
  const num = [1, 2, 3, 4, 5, 6, 7];
  const u = def.up;
  add('staff', u.staff, 0.02, 0.72, (i) => ['新人スタッフ', '元気なバイト', '頼れるベテラン', 'カリスマ店員', '凄腕シェフ', '伝説の料理人'][i], 'スタッフ +1人', '🧑‍🍳');
  add('slots', u.slots, 0.05, 0.66, (i) => ['チラシ配り', '口コミサイト', 'SNSでバズる', 'テレビ取材', '行列のできる店'][i], '同時に来るお客さん +1人', '🙋');
  add('spawn', u.move + 1, 0.14, 0.78, (i) => `客引き看板 ${num[i]}`, '来店間隔を20%短縮', '📢');
  add('move', u.move, 0.1, 0.7, (i) => `すいすいシューズ ${num[i]}`, '全員の移動速度 +25%', '👟');
  add('cook', u.cook, 0.18, 0.75, (i) => `最新キッチン ${num[i]}`, '全員の調理速度 +25%', '⏱️');
  add('price', u.price, 0.35, 0.95, (i) => ['ブランド化', '高級食材', 'ミシュラン掲載', '世界進出', '王室御用達', '銀河遺産登録'][i], 'すべての料理の価格 2倍', '💰');
  add('instant', Math.min(3, 1 + Math.floor(def.target / 50)), 0.3, 0.85, (i) => `ひらめき調理 ${num[i]}`, '調理が一瞬で終わる確率 +7%', '⚡');
  add('tip', Math.min(3, u.move), 0.25, 0.8, (i) => `笑顔の接客 ${num[i]}`, 'チップをもらえる確率 +10%', '😊');
  add('vip', 1, 0.45, 0.45, () => 'レッドカーペット', 'VIP客の来店頻度 1.6倍', '🎬');
  add('fever', 1, 0.55, 0.55, () => 'お祭り騒ぎ', 'フィーバー時間 +10秒', '🎆');
  def.dishes.forEach((d, i) => {
    add('dish', 1, 0.12 + (0.72 * i) / D, 0, () => `特製${d.name}`, `${d.name}の価格 2倍`, d.icon, i);
    if (def.target >= 75) add('dish', 1, 0, 0, () => '', '', d.icon, i + 100);
  });
  // 後半ステージ: 料理ごとの第2段階（3倍）
  for (const x of list) if (x.dish >= 100) {
    const i = x.dish - 100;
    x.id = `dishB${i}_0`; x.dish = i; x.pos = 0.4 + (0.6 * i) / D;
    x.name = `究極の${def.dishes[i].name}`; x.desc = `${def.dishes[i].name}の価格 3倍`;
  }
  const out = list.map(({ pos, ...x }) => {
    const raw = ECON.upStart * (endCost / ECON.upStart) ** pos;
    const mag = 10 ** Math.max(0, Math.floor(Math.log10(raw)) - 1);
    return { ...x, cost: Math.round(raw / mag) * mag * cost };
  }).sort((a, b) => a.cost - b.cost);
  upgradeCache.set(index, out);
  return out;
}
