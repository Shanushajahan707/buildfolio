import { loadEnv } from './config/env.js';
import { createApp } from './app.js';

const env = loadEnv();
const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`Project Universe API listening on port ${env.PORT}`);
});

server.on('error', (error) => {
  console.error('Failed to start Project Universe API:', error);
  process.exit(1);
});

function shutdown(): void {
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
