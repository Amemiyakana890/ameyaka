# 技術構成表

この表は現在の実装内容を記載しています。製品版に向けた全体計画は[仕様書](./spec.md)を参照してください。

| 分類 | 技術・構成 | 現在の用途・実装状況 |
|---|---|---|
| アプリ | React `^18.3.1` / JSX | 画面表示と画面内状態の管理 |
| 開発・ビルド | Vite `^5.4.10`、`@vitejs/plugin-react` `^4.3.3` | 開発サーバー、Reactの変換、本番ビルド |
| UIアイコン | lucide-react `^0.460.0` | 各画面のアイコン |
| スタイル | CSS（`src/index.css`） | PC・スマートフォン向けレイアウト |
| 天気 | Open-Meteo Forecast API | 初期表示は固定の雨／晴れデモ値。「実天気API」選択時に取得。APIキー不要 |
| 地域 | `src/data/regions.js` のプリセット | 選択した地域の座標を使用。GPSによる位置取得はしない |
| 設定・履歴 | ブラウザーのLocalStorage | 設定・通知履歴・1日1回の重複防止ログを端末内に保存 |
| 傘の状態 | React state内のデモプリセット | 画面操作で切り替える。センサーやスマートタグとの実機通信は未実装 |
| 通知 | 定刻自動スケジューラー、Browser Notification API、画面内プレビュー | アプリ起動中の定刻自動通知（出発前・強化通知・帰宅前A/B・追加予定）および手動テストに対応。重複通知の自動抑制（1日1回）実装済み |
| PWA | Web App Manifest、HTMLメタ情報 | インストールを想定した基本情報を設定。Service Worker、オフライン対応は未実装 |
| サーバー・DB | Viteサーバーミドルウェア（`server/discordNotifyPlugin.js`） | `/api/notify` エンドポイントを提供。外部クラウドDB（Firebase/Supabase）は未接続 |
| 外部通知 | サーバー管理型Discord Webhook連携 | Webhook URLはブラウザーやLocalStorageに一切保存せず、サーバー側の環境変数 `DISCORD_WEBHOOK_URL` のみで管理・送信 |
| IoT | なし | 傘立てセンサー用のHTTP受信APIや実機接続は未実装 |

## 開発コマンド

| コマンド | 用途 |
|---|---|
| `npm install` | 依存パッケージのインストール |
| `npm run dev` | 開発サーバーの起動（通常 `http://localhost:5173/`） |
| `npm run build` | `dist/` への本番向けビルド |
| `npm run preview` | ビルド成果物のローカル確認 |

## データとセキュリティ上の注意

- 設定と通知履歴は利用中のブラウザーのLocalStorageに保存され、外部DBには同期されません。
- 実天気APIを選ぶと、選択した地域の緯度・経度をOpen-Meteoへリクエストします。GPS情報は取得しません。
- Discord外部通知を利用する場合は、プロジェクト直下の `.env.example` を参考にサーバー環境変数 `DISCORD_WEBHOOK_URL` を設定してください。Webhook URLはサーバー側（`server/discordNotifyPlugin.js`）のみで処理され、ブラウザーには一切公開されません。
