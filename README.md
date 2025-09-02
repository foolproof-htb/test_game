# エンジン構築 × すごろく

バニラ TypeScript で実装された「エンジン構築 × すごろく」ゲームのプロトタイプです。

## ゲーム概要

- **プレイヤー**: 2 ～ 4 人（ホットシート制）
- **ラウンド**: 全 10 ラウンド
- **勝利条件**: 10 ラウンド終了時、総得点（得点+資源 B）が最大のプレイヤーが勝利

### 資源

- **資源 A（基礎資源）**: 行動コスト・カード配置・変換に使用
- **資源 B（得点資源）**: 主に得点化の核（1 個=1 点）

### 行動

各手番で以下の 3 つから 1 つを選択：

1. **カード配置**: 資源 A を支払い、自分または相手のルートにカードを配置
2. **前進**: 自分のコマを 1 歩進め、そのマスの効果を解決
3. **資源獲得**: 資源 A×2 を獲得

### カードタイプ

1. **資源マス** (コスト: A2) - 通過時、A×2 を獲得
2. **得点マス** (コスト: A3) - 通過時、得点+2
3. **トラップマス** (コスト: A1) - 通過時、A×2 を失う
4. **変換マス** (コスト: A2) - 通過時、A×3→B×1 に変換
5. **エンジンマス** (コスト: A4) - 配置者は各ラウンド開始時に B×1 を獲得

## 技術仕様

- **フレームワーク**: Vite + TypeScript（フレームワークなし）
- **TypeScript**: 厳密モード（`"strict": true`）
- **依存関係**: 最小限（Vite のみ）
- **乱数**: シード可能（mulberry32 実装）
- **状態管理**: JSON 形式で Import/Export 対応

## インストール・実行

### 必要環境

- Node.js 18+
- npm または pnpm

### セットアップ

```bash
# 依存関係のインストール
npm install

# 開発サーバー起動
npm run dev

# プロダクションビルド
npm run build

# ビルド結果のプレビュー
npm run preview
```

### 開発サーバー

開発サーバーを起動後、ブラウザで `http://localhost:5173/` にアクセスしてゲームを開始できます。

## 操作方法

### ゲーム開始

1. プレイヤー数（2 ～ 4 人）を選択
2. シード値を設定（乱数の再現性のため）
3. 「ゲーム開始」ボタンをクリック

### 手番の流れ

1. **手札補充**: 手番開始時に手札が 3 枚になるまで自動ドロー
2. **行動選択**: 以下から 1 つを選択
   - **カード配置**: 手札からカードを選択し、配置先のプレイヤーを選択
   - **前進**: 自分のコマを 1 歩進める
   - **資源 A+2**: 固定で資源 A を 2 獲得

### 状態の保存・復元

- **エクスポート**: 現在のゲーム状態を JSON ファイルとしてダウンロード
- **インポート**: 保存した JSON ファイルを読み込んでゲームを再開

## ファイル構成

```
src/
├── main.ts              # エントリポイント
├── game/
│   ├── state.ts         # 型定義・ゲーム状態管理
│   ├── rng.ts          # mulberry32 乱数生成器
│   ├── deck.ts         # デッキ管理
│   ├── engine.ts       # エンジンマス処理
│   └── actions.ts      # ゲームアクション
├── ui/
│   ├── dom.ts          # DOM操作・描画
│   └── controls.ts     # イベントハンドラ
├── persist/
│   └── io.ts          # Import/Export機能
└── util/
    └── log.ts         # ログ整形
```

## GitHub Pages デプロイ

### 自動デプロイ設定

1. GitHub リポジトリで Pages 機能を有効化
2. `.github/workflows/deploy.yml` を作成:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"

      - name: Install dependencies
        run: npm install

      - name: Build
        run: npm run build

      - name: Deploy to GitHub Pages
        uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

### 手動デプロイ

```bash
# ビルド
npm run build

# dist/ フォルダの内容をGitHub Pagesにアップロード
```

**注意**: リポジトリ名がある場合は `vite.config.ts` で `base` を設定してください：

```typescript
import { defineConfig } from "vite";

export default defineConfig({
  base: "/your-repository-name/",
});
```

## 開発情報

### 設計思想

- **ロジックと UI の分離**: 将来的に Phaser 等への移行を容易にするため
- **型安全性**: TypeScript 厳密モードで`any`を使用しない
- **設定の外部化**: カードコスト・効果を定数化し、調整しやすい設計
- **完全再現性**: 同一シード・同一操作で完全に同じ結果を保証

### 拡張ポイント

- カード効果の追加・変更は `TILE_CONFIGS` を編集
- 新しいアクションは `actions.ts` に追加
- UI 改善は `ui/` フォルダ内を編集
- 他フレームワーク移行時は `game/` フォルダを再利用可能

## ライセンス

MIT License

## 作成日

2025 年 9 月 1 日
