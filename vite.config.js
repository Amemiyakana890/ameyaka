import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import discordNotifyPlugin from './server/discordNotifyPlugin';

// Vite設定ファイル（GitHub Pagesのサブディレクトリ公開にも対応するよう base: './' を指定）
export default defineConfig({
  base: './',
  plugins: [react(), discordNotifyPlugin()],
  server: {
    port: 5173,
    host: true
  }
});
