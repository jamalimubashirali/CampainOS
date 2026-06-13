const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const connectionString = process.env.SUPABASE_DATA_BASE_CONNECTION_STRING;
if (!connectionString) {
  console.error("Error: SUPABASE_DATA_BASE_CONNECTION_STRING is not set in environment!");
  process.exit(1);
}

const command = process.argv[2] || 'up';
if (command !== 'up' && command !== 'down') {
  console.error("Usage: node migrate.js [up|down]");
  process.exit(1);
}

const migrationsDir = path.join(__dirname, '../../packages/db/migrations');
const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

async function run() {
  console.log(`Connecting to database to execute migrations (${command})...`);
  const client = new Client({ connectionString });
  await client.connect();

  try {
    // 1. Create schema_migrations table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        migration_name VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    // 2. Fetch applied migrations
    const { rows } = await client.query('SELECT migration_name FROM schema_migrations');
    const applied = new Set(rows.map(r => r.migration_name));

    if (command === 'up') {
      for (const file of files) {
        if (applied.has(file)) {
          console.log(`Migration ${file} is already applied. Skipping.`);
          continue;
        }

        console.log(`Applying migration: ${file}...`);
        const filePath = path.join(migrationsDir, file);
        const content = fs.readFileSync(filePath, 'utf8');

        // Extract the migrate:up section
        const parts = content.split('-- migrate:down');
        const upPart = parts[0].split('-- migrate:up')[1] || parts[0];

        // Execute queries in a transaction
        await client.query('BEGIN');
        try {
          await client.query(upPart);
          await client.query('INSERT INTO schema_migrations (migration_name) VALUES ($1)', [file]);
          await client.query('COMMIT');
          console.log(`Migration ${file} applied successfully.`);
        } catch (err) {
          await client.query('ROLLBACK');
          console.error(`Error applying migration ${file}:`, err);
          throw err;
        }
      }
    } else if (command === 'down') {
      // Run down migrations in reverse order
      const reverseFiles = [...files].reverse();
      for (const file of reverseFiles) {
        if (!applied.has(file)) {
          console.log(`Migration ${file} is not applied. Skipping.`);
          continue;
        }

        console.log(`Rolling back migration: ${file}...`);
        const filePath = path.join(migrationsDir, file);
        const content = fs.readFileSync(filePath, 'utf8');

        // Extract the migrate:down section
        const parts = content.split('-- migrate:down');
        const downPart = parts[1];

        if (!downPart || !downPart.trim()) {
          console.log(`No down migration defined for ${file}. Skipping query execution.`);
          await client.query('DELETE FROM schema_migrations WHERE migration_name = $1', [file]);
          continue;
        }

        await client.query('BEGIN');
        try {
          await client.query(downPart);
          await client.query('DELETE FROM schema_migrations WHERE migration_name = $1', [file]);
          await client.query('COMMIT');
          console.log(`Migration ${file} rolled back successfully.`);
        } catch (err) {
          await client.query('ROLLBACK');
          console.error(`Error rolling back migration ${file}:`, err);
          throw err;
        }
      }
    }
    console.log("All migrations executed successfully!");
  } catch (err) {
    console.error("Migration runner failed:", err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
