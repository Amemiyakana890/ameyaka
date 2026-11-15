# 技術構成表

この表は現在のデモ実装を記載しています。製品版に向けた計画は[仕様書](./spec.md)を参照してください。

| 分類 | 技術・構成 | 現在の用途・実装状況 |
|---|---|---|
| アプリ | React `^18.3.1` / JSX | 画面表示と画面内状態の管理 |
| 開発・ビルド | Vite `^5.4.10`、`@vitejs/plugin-react` `^4.3.3` | 開発サーバー、Reactの変換、本番ビルド |
| UIアイコン | lucide-react `^0.460.0` | 各画面のアイコン |
| スタイル | CSS（`src/index.css`） | PC・スマートフォン向けレイアウト |
| 天気 | Open-Meteo Forecast API | 初期表示は固定の雨／晴れデモ値。「実天気API」選択時に取得。APIキー不要 |
| 地域 | `src/data/regions.js` のプリセット | 選択した地域の座標を使用。GPSによる位置取得はしない |
| 設定・履歴 | ブラウザーのLocalStorage | 設定とサンプル／手動テスト履歴を端末内に保存 |
| 傘の状態 | React state内のデモプリセット | 画面操作で切り替える。センサーやスマートタグとの通信は未実装 |
| 通知 | Browser Notification API、画面内プレビュー | 手動テストのみ。設定時刻での自動配信、Push通知、サーバー処理は未実装 |
| PWA | Web App Manifest、HTMLメタ情報 | インストールを想定した基本情報を設定。Service Worker、オフライン対応は未実装 |
| サーバー・DB | なし | Firebase、Supabaseなどとの接続は未実装 |
| 外部通知 | なし | Discord Webhook送信は無効。Webhook URLをブラウザーやLocalStorageに保存しない |
| IoT | なし | 傘立てセンサー用のHTTP受信APIや実機接続は未実装 |

## 開発コマンド

| コマンド | 用途 |
|---|---|
| `npm install` | 依存パッケージのインストール |
| `npm run dev` | 開発サーバーの起動（通常 `http://localhost:5173/`） |
| `npm run build` | `dist/` への本番向けビルド |
| `npm run preview` | ビルド成果物のローカル確認 |

## データとセキュリティ上の注意

- 設定と通知履歴は利用中のブラウザーのLocalStorageに保存され、サーバーには同期されません。
- 実天気APIを選ぶと、選択した地域の緯度・経度をOpen-Meteoへリクエストします。GPS情報は取得しません。
- 外部通知を将来実装する場合、Webhook URLなどの秘密情報はサーバー側で管理し、ブラウザーから直接送信しないでください。
