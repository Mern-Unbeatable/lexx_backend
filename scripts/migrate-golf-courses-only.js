require('dotenv').config();

const { Client } = require('pg');

const OLD_DATABASE_URL = process.env.OLD_DATABASE_URL || process.env.DATABASE_URL;
const NEW_DATABASE_URL = process.env.NEW_DATABASE_URL;

if (!OLD_DATABASE_URL) {
  console.error('Missing OLD_DATABASE_URL or DATABASE_URL (old database).');
  process.exit(1);
}

if (!NEW_DATABASE_URL) {
  console.error('Missing NEW_DATABASE_URL environment variable (new database).');
  process.exit(1);
}

const PUBLIC_TABLES = [
  'notifications',
  'message_read_receipts',
  'messages',
  'conversations',
  'join_requests',
  'reviews',
  'games',
  'otps',
  'users',
  'golf_courses',
];

async function tableCount(client, table) {
  const result = await client.query(`SELECT COUNT(*)::int AS c FROM "${table}"`);
  return result.rows[0].c;
}

async function main() {
  const oldClient = new Client({ connectionString: OLD_DATABASE_URL });
  const newClient = new Client({ connectionString: NEW_DATABASE_URL });

  await oldClient.connect();
  await newClient.connect();

  try {
    const sourceRows = await oldClient.query(
      'SELECT id, name, "createdAt", "updatedAt" FROM golf_courses ORDER BY id',
    );

    console.log(`Found ${sourceRows.rowCount} golf courses in old database.`);

    await newClient.query('BEGIN');

    const tableList = PUBLIC_TABLES.map((table) => `"${table}"`).join(', ');
    await newClient.query(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`);

    if (sourceRows.rowCount > 0) {
      const values = [];
      const placeholders = sourceRows.rows.map((row, index) => {
        const base = index * 4;
        values.push(row.id, row.name, row.createdAt, row.updatedAt);
        return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4})`;
      });

      await newClient.query(
        `INSERT INTO golf_courses (id, name, "createdAt", "updatedAt") VALUES ${placeholders.join(', ')}`,
        values,
      );
    }

    await newClient.query('COMMIT');

    const inserted = await tableCount(newClient, 'golf_courses');
    console.log(`Inserted ${inserted} golf courses into new database.`);

    for (const table of PUBLIC_TABLES) {
      if (table === 'golf_courses') continue;
      const count = await tableCount(newClient, table);
      if (count > 0) {
        throw new Error(`Expected ${table} to be empty, found ${count} rows.`);
      }
    }

    console.log('All other tables are empty. Migration completed successfully.');
  } catch (error) {
    await newClient.query('ROLLBACK');
    throw error;
  } finally {
    await oldClient.end();
    await newClient.end();
  }
}

main().catch((error) => {
  console.error('Migration failed:', error.message);
  process.exit(1);
});
