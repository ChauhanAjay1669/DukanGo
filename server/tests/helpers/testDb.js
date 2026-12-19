import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import mongoose from 'mongoose';

const DEFAULT_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

function waitForPort(port, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.createConnection({ host: '127.0.0.1', port });
      socket.once('connect', () => {
        socket.end();
        resolve();
      });
      socket.once('error', () => {
        if (Date.now() - start >= timeoutMs) {
          reject(new Error(`Timed out waiting for MongoDB on port ${port}`));
          return;
        }
        setTimeout(attempt, 150);
      });
    };
    attempt();
  });
}

export async function startTestDatabase(dbName = 'dukaango_test') {
  if (process.env.TEST_MONGODB_URI) {
    await mongoose.connect(process.env.TEST_MONGODB_URI);
    return async () => {
      await mongoose.disconnect();
    };
  }

  const mongodPath = process.env.MONGOD_PATH || DEFAULT_MONGOD_PATH;
  const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), 'dukaango-mongo-'));
  const port = await getFreePort();

  const mongod = spawn(
    mongodPath,
    ['--dbpath', dbPath, '--port', String(port), '--bind_ip', '127.0.0.1', '--quiet'],
    { stdio: 'ignore' }
  );

  try {
    await waitForPort(port);
    await mongoose.connect(`mongodb://127.0.0.1:${port}/${dbName}`);
  } catch (err) {
    mongod.kill('SIGTERM');
    fs.rmSync(dbPath, { recursive: true, force: true });
    throw err;
  }

  return async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    await new Promise((resolve) => {
      mongod.once('exit', resolve);
      mongod.kill('SIGTERM');
      setTimeout(resolve, 2000);
    });
    fs.rmSync(dbPath, { recursive: true, force: true });
  };
}

export async function clearDatabase() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}
