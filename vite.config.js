import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import discordNotifyPlugin from './server/discordNotifyPlugin';

// Vite設定ファイル（開発サーバー・プレビューサーバーおよびサーバー側通知APIプラグイン）
export default defineConfig({
  plugins: [react(), discordNotifyPlugin()],
  server: {
    port: 5173,
    host: true
  }
});
