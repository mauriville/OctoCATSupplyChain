import { getDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';
import { config } from './config/index.js';

const db = getDb();
seedDatabase(db);

const app = createApp(db);

app.listen(config.port, () => {
  console.log(`OctoCAT Supply Chain API running on http://localhost:${config.port}`);
});
