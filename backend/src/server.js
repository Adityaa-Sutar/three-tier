import 'dotenv/config';
import { createApp } from './app.js';
import { initDatabase, pool } from './db.js';

const PORT = Number(process.env.PORT || 5000);

async function start() {
  await initDatabase();
  const app = createApp(pool);

  const server = app.listen(PORT, () => {
    console.log(`Todo API listening on port ${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Closing server and database pool...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

