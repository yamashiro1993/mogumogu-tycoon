# もぐもぐタイクーン

Eatventure 風の店舗経営・放置ゲーム。Vite + TypeScript + Canvas 2D。画像・音声ファイルは不使用（すべて図形・絵文字・Web Audio で生成）。

**遊ぶ:** https://yamashiro1993.github.io/mogumogu-tycoon/ （`main` に入るたびに `.github/workflows/pages.yml` がテスト・ビルドして更新）

```bash
npm install
npm run dev      # 開発サーバー http://localhost:5173
npm run build    # dist/index.html を生成（1ファイル完結。ダブルクリックでも遊べる）
npm test         # ロジックのテスト + 全店舗の自動プレイ通しクリア
```

| ファイル | 役割 |
|---|---|
| `src/data.ts` | 店舗・料理・改善・装備・目標・実績・デイリー・永続パーク・ペット・図鑑・セット・チャレンジ営業・常連客・店内イベント・内装・スキル星のデータと経済定数（バランス調整はここ） |
| `src/game.ts` | ゲームロジック（DOM非依存） |
| `src/state.ts` | セーブデータの型・検証・保存 |
| `src/render.ts` / `src/art.ts` | Canvas描画・演出 / キャラと機械と料理の部品 |
| `src/pets.ts` | 相棒ペットの描画 |
| `src/ui.ts` / `src/style.css` | HUD・パネル・ダイアログ |
| `src/audio.ts` | 効果音とBGMの合成 |
| `src/main.ts` | 起動・入力・メインループ |
| `tests/` | テスト。`TUNE=1 npx vitest run tests/tune.test.ts --silent=false --disable-console-intercept` で目標時間に合うコスト成長率を再計算 |

開発サーバーではコンソールから `game.s.money = 1e12` のように状態を触れます。
