import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite設定ファイル（開発サーバーおよびビルド設定）
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true
  }
});
