import express from 'express';
import cors from 'cors';
import type Database from 'better-sqlite3';
import { createRouter } from './routes/index.js';

export function createApp(db: Database.Database) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use('/api', createRouter(db));

  return app;
}
