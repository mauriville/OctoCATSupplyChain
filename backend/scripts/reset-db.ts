import { mkdirSync, rmSync, existsSync } from 'fs';
import Database from 'better-sqlite3';
import { schema } from '../src/db/schema.js';
import { seedDatabase } from '../src/db/seed.js';
import { config } from '../src/config/index.js';

const dbPath = config.dbPath;
const dir = dbPath.substring(0, dbPath.lastIndexOf('/'));

if (dir && existsSync(dbPath)) {
  rmSync(dbPath);
  console.log(`Removed existing database: ${dbPath}`);
}

if (dir) {
  mkdirSync(dir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(schema);
seedDatabase(db);
db.close();

console.log(`Database initialized and seeded at: ${dbPath}`);
