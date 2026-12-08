import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import discordNotifyPlugin from './server/discordNotifyPlugin';

// Vite設定ファイル（本番ビルド時はGitHub Pagesのサブディレクトリ /ameyaka/、開発時は / を使用）
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/ameyaka/' : '/',
  plugins: [react(), discordNotifyPlugin()],
  server: {
    port: 5173,
    host: true
  }
}));
