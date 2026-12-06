import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const api = { '/api': 'http://localhost:3001' };

export default defineConfig({
  plugins: [react()],
  // `npm run dev:api` serves the API locally; on Vercel it is a serverless function.
  server: { proxy: api },
  preview: { proxy: api },
});
