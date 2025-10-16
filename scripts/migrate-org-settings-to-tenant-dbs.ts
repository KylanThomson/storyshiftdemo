import { config } from 'dotenv';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tenant } from '@/lib/db/schema';

// Load environment variables from .env.local
config({ path: '.env.local' });

async function main() {
  console.log('Migrating org settings to tenant databases...\n');

  try {
    // Connect to main database
    const client = postgres(process.env.POSTGRES_URL!);
    const db = drizzle(client);

    // Get all tenants
    const tenants = await db.select().from(tenant);

    console.log(`Found ${tenants.length} tenants to migrate\n`);

    // Read migration SQL
    const migrationPath = join(
      process.cwd(),
      'lib/db/migrations/tenant/0001_add_org_settings.sql',
    );
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    for (const t of tenants) {
      console.log(`Processing tenant: ${t.name} (${t.slug})`);

      if (!t.databaseUrl) {
        console.log(`  ⚠️  No database URL, skipping...`);
        continue;
      }

      try {
        // Connect to tenant database
        const client = postgres(t.databaseUrl);
        const tenantDb = drizzle(client);

        // Run migration
        await client.unsafe(migrationSQL);

        console.log(`  ✅ Migration applied successfully`);

        // Close connection
        await client.end();
      } catch (error) {
        console.error(`  ❌ Error migrating tenant ${t.slug}:`, error);
      }

      console.log('');
    }

    console.log('✅ Migration process completed!');
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

main();
