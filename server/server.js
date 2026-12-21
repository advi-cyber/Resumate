const { env, validateEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const app = require('./app');

let server;

const startServer = async () => {
  try {
    validateEnv();
    await connectDB();

    server = app.listen(env.port, () => {
      console.log(`[server] Resumate API running in ${env.nodeEnv} mode on port ${env.port}`);
      console.log(`[server] Allowed origins: ${env.clientOrigins.join(', ')}`);
      console.log(`[server] Optional Ollama integration: ${env.ollamaEnabled ? 'enabled' : 'disabled (default)'}`);
    });
  } catch (err) {
    console.error(`[startup] Failed to start Resumate API: ${err.message}`);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  console.log(`[server] Received ${signal}. Closing gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[process] Unhandled Promise Rejection:', reason?.message || reason);
});

startServer();
