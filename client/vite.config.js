import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET = 'http://127.0.0.1:3000' } = loadEnv(mode, process.cwd(), 'API_');

  return {
    plugins: [react()],
    server: { proxy: { '/api': API_PROXY_TARGET } }
  };
});
