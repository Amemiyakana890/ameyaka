# 技術構成表

> **クイック移動**： [🏠 GitHubトップ (README)](../README.md) ｜ [🌐 Webアプリを開く (GitHub Pages)](https://amemiyakana890.github.io/Rainy-Reminder/) ｜ [📘 仕様書](./spec.md) ｜ [📙 プロジェクト憲法](../ANTIGRAVITY.md) ｜ [🛡️ プライバシー・規約](./privacy-terms.md)

この表は現在の実装内容を記載しています。全体の機能仕様や画面仕様については[仕様書](./spec.md)を参照してください。

| 分類 | 技術・構成 | 現在の用途・実装状況 |
|---|---|---|
| アプリ | React `^18.3.1` / JSX | 全4画面（ホーム・設定・通知履歴・傘の状態）の描画と状態管理 |
| 開発・ビルド | Vite `^5.4.10`、`@vitejs/plugin-react` `^4.3.3` | 開発サーバー、Reactの変換、本番ビルド |
| UIアイコン | lucide-react `^0.460.0` | 各画面のアイコン・ステータス表示 |
| スタイル | CSS（`src/index.css`） | PCワイド表示・スマホ画面プレビュー（390×844px）・実機レスポンシブ対応、時間帯別降水確率ミニチャート、マイクロアニメーション |
| 天気取得（ハイブリッド） | Open-Meteo API ＋ 気象庁（JMA）防災JSON自動フォールバック ＋ 15分キャッシュ | 初期表示は固定の雨／晴れデモ値。「実天気API」選択時は15分キャッシュ（`ameyaka_weather_cache_v1`）を優先し、通信時はOpen-Meteo（4.5秒タイムアウト）から国内CDNの気象庁データへ自動フォールバック。APIキー不要・完全無料 |
| 地域 | `src/data/regions.js` のプリセット10都市 | 選択した地域の緯度・経度および気象庁予報区コードを使用。GPSによる位置取得は行わないプライバシー保護設計 |
| 設定・履歴・傘登録 | ブラウザーのLocalStorage | 設定（`ameyaka_settings`）、通知履歴（`ameyaka_history`）、マイ傘1本デモ登録情報（`ameyaka_umbrella_profile_v2`）、1日1回の重複防止ログを端末内に保存 |
| 傘の状態・マイ傘登録 | React state内のデモプリセット ＋ 1本限定のマイ傘デモ登録UI | 初期状態は「マイ傘未登録（実機未接続）」。画面操作で「玄関／会社／持ち出し中」の切り替えと、マイ傘1本のデモ登録（名前・5色カラー連動イラスト・タグ方式・ペアリングID）・未登録リセット、3ステップ図解表示が可能 |
| 通知 | 定刻自動スケジューラー、Browser Notification API、画面内ロック画面風プレビュー | アプリ起動中の定刻自動通知（出発前・出発10分前の強化通知・帰宅前A/B・追加予定）および予定行・設定画面からの1タップ手動テストに対応。重複通知の自動抑制（1日1回）実装済み |
| PWA | Web App Manifest、HTMLメタ情報、iPhone導入案内モーダル | ホーム画面への追加を想定したManifestおよびSafari向け3ステップ導入案内モーダルを搭載 |
| サーバー・外部通知 | Viteサーバーミドルウェア（`server/discordNotifyPlugin.js`） | `/api/notify` エンドポイントを提供。Webhook URLはブラウザーやLocalStorageに一切保存せず、サーバー側の環境変数 `DISCORD_WEBHOOK_URL` のみで安全に管理・送信 |

## 開発コマンド

| コマンド | 用途 |
|---|---|
| `npm install` | 依存パッケージのインストール |
| `npm run dev` | 開発サーバーの起動（通常 `http://localhost:5173/`） |
| `npm run build` | `dist/` への本番向けビルド |
| `npm run preview` | ビルド成果物のローカル確認 |

## データとセキュリティ上の注意

- 設定・通知履歴・マイ傘登録情報は利用中のブラウザーのLocalStorageに保存され、外部DBには同期されません（ログイン不要設計）。
- 実天気APIを選ぶと、選択した地域の座標・予報区コードをもとにOpen-Meteoまたは気象庁へリクエストします。ブラウザーのGPS情報は取得しません。
- Discord外部通知を利用する場合は、プロジェクト直下の `.env.example` を参考にサーバー環境変数 `DISCORD_WEBHOOK_URL` を設定してください。Webhook URLはサーバー側（`server/discordNotifyPlugin.js`）のみで処理され、ブラウザーには一切公開されません。
