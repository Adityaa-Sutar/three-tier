import cors from 'cors';
import express from 'express';
import { createTodosRouter } from './routes/todos.js';

export function createApp(dbPool) {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || '*',
    })
  );
  app.use(express.json());

  app.get('/api/health', async (_req, res) => {
    try {
      await dbPool.query('SELECT 1');
      res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      res.status(503).json({
        status: 'error',
        database: 'disconnected',
        message: error.message,
      });
    }
  });

  app.use('/api/todos', createTodosRouter(dbPool));

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

