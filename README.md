# CODE MONSTER

ブラウザ向けMVPです。

GitHub に上げる対象はこの `projects/code-monster/` フォルダです。

## ローカル起動

```bash
npm install
npm run dev
```

## ビルド確認

```bash
npm run build
```

## フロント環境変数

Supabase 接続時は以下を使います。

```bash
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

未設定でも、MVP確認用に `localStorage` モードで動きます。

## Supabase でやること

すべて Supabase コンソール画面で進める前提です。

1. プロジェクト作成
   `New project` で新規作成します。

2. Anonymous Auth を有効化
   `Authentication` -> `Providers` -> `Anonymous Sign-Ins` を `Enable` にします。

3. DB テーブル作成
   `SQL Editor` を開いて、[001_mvp_schema.sql](/Users/tsujiryuma/Documents/コドモン/projects/code-monster/supabase/migrations/001_mvp_schema.sql) の中身をそのまま実行します。

4. Edge Functions を作成
   `Edge Functions` で以下 5 本を作成します。
   `generate-codemon`
   `battle-start`
   `battle-process`
   `salvage`
   `rebuild`

5. 共通ファイルを配置
   Edge Functions のエディタが複数ファイル対応なら、[_shared/game.ts](/Users/tsujiryuma/Documents/コドモン/projects/code-monster/supabase/functions/_shared/game.ts) を `_shared/game.ts` として追加します。
   そのうえで各関数に対応する `index.ts` を貼ります。

6. 各 Function に貼るファイル
   `generate-codemon` -> [index.ts](/Users/tsujiryuma/Documents/コドモン/projects/code-monster/supabase/functions/generate-codemon/index.ts)
   `battle-start` -> [index.ts](/Users/tsujiryuma/Documents/コドモン/projects/code-monster/supabase/functions/battle-start/index.ts)
   `battle-process` -> [index.ts](/Users/tsujiryuma/Documents/コドモン/projects/code-monster/supabase/functions/battle-process/index.ts)
   `salvage` -> [index.ts](/Users/tsujiryuma/Documents/コドモン/projects/code-monster/supabase/functions/salvage/index.ts)
   `rebuild` -> [index.ts](/Users/tsujiryuma/Documents/コドモン/projects/code-monster/supabase/functions/rebuild/index.ts)

7. Function Secrets を設定
   `Edge Functions` か `Project Settings` 側の secrets 設定で以下が見える状態にします。
   `SUPABASE_URL`
   `SUPABASE_ANON_KEY`

8. フロント用キーを取得
   `Project Settings` -> `API` から `Project URL` と `anon public key` を取得し、フロントの `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` に設定します。

## Supabase コンソール作業メモ

- DB スキーマはこの 4 テーブルだけです。
  `players`
  `cores`
  `codemons`
  `inventory_items`
- 追加テーブルは不要です。
- ゲームロジックは Functions 側にあります。
- 初回アクセス時のプレイヤー作成と初期コア 3 個は Functions の共通処理で面倒を見ます。

## GitHub に上げる前に不要なもの

このフォルダには以下を残していません。

- `node_modules`
- `dist`
- `tmp`
- 重複ファイルの `App 2.tsx`
- 重複ファイルの `index 2.css`
- 未使用画像の `hero.png` `react.svg` `vite.svg`
