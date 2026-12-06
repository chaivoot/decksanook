// Local API server for development: runs the same handler Vercel deploys.
// Usage: DATABASE_URL=... AUTH_SECRET=... SETUP_TOKEN=... npm run dev:api
import { createServer } from 'node:http';
import handler from '../api/index.js';

const port = Number(process.env.API_PORT ?? 3001);
createServer((req, res) => {
  void handler(req, res);
}).listen(port, () => console.log(`API on http://localhost:${port}`));
