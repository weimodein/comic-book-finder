import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './app.js';
import { PORT, DB_PATH } from './config.js';

const isProd = process.argv.includes('--prod');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// Until M2: no database or graph yet.
const app = createApp({ db: null, graphStore: null });

if (isProd) {
  const distDir = path.resolve('client/dist');
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
    configFile: 'vite.config.js',
  });
  app.use(vite.middlewares);
}

app.listen(PORT, () => {
  console.log(`Comic Book Finder running at http://localhost:${PORT}`);
});
