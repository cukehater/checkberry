import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  worker: { format: 'es' },
  // 미리 묶으면 옆에 있는 wasm 경로를 잃는다
  optimizeDeps: { exclude: ['@journeyapps/wa-sqlite'] },
  test: { globals: true, include: ['src/**/*.test.ts'] },
});
