import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api = 'http://localhost:4000';
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: Number(process.env.WEB_PORT ?? 5180), strictPort: true, proxy: { '/api': api, '/uploads': api, '/sitemap.xml': api, '/robots.txt': api } },
});
