import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDatabase, disconnectDatabase } from './database/connection.js';
import { ensureBootstrapData } from './database/bootstrap.js';

async function startServer() {
  try {
    await connectDatabase();
    await ensureBootstrapData();
  } catch (error) {
    logger.error('Failed to connect to MongoDB on startup', { error: error.message });
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`DukaanGo API server listening on port ${env.PORT}`, {
      prefix: env.API_PREFIX,
      env: env.NODE_ENV,
    });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
