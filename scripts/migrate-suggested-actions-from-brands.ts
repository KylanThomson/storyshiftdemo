import { config } from 'dotenv';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { tenant } from '@/lib/db/schema';

// Load environment variables from .env.local
config({ path: '.env.local' });

async function main() {
  console.log(
    'Migrating suggested actions from brands.ts to tenant databases...\n',
  );

  try {
    // Connect to main database
    const client = postgres(process.env.POSTGRES_URL || '');
    const db = drizzle(client);

    // Get all tenants
    const tenants = await db.select().from(tenant);

    console.log(`Found ${tenants.length} tenants to migrate\n`);

    for (const t of tenants) {
      console.log(`Processing tenant: ${t.name} (${t.slug})`);

      if (!t.databaseUrl) {
        console.log(`  ⚠️  No database URL, skipping...`);
        continue;
      }

      // Skip migration - brands.ts no longer exists
      console.log(`  ℹ️  brands.ts has been removed, skipping migration`);

      console.log('');
    }

    await client.end();
    console.log(
      '✅ Migration process completed! No actions were migrated (brands.ts removed).',
    );
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

main();
