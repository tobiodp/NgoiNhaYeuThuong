import { envConfig } from './src/config/env.config.js';
import { db, initDatabase } from './src/config/database.config.js';
import app from './src/app.js';

await initDatabase();

app.listen(envConfig.port, () => {
  const dbLabel = db.isPostgres ? 'Supabase PostgreSQL' : 'SQLite';
  console.log(`Ngôi nhà yêu thương is running on http://localhost:${envConfig.port} (${dbLabel})`);
});
