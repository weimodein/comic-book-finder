import express from 'express';

/**
 * Builds the Express app. Later milestones mount the /api router here.
 * @param {{ db: object|null, graphStore: object|null }} deps
 */
export function createApp({ db, graphStore }) {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.json({ ok: true });
  });

  // JSON 404 for unknown /api routes.
  app.use('/api', (req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found.' } });
  });

  return app;
}
