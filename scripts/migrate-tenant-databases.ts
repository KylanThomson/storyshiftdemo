import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { resolve } from 'node:path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

interface TenantDatabase {
  name: string;
  slug: string;
  url: string | undefined;
}

async function migrateTenantDatabase(tenant: TenantDatabase) {
  if (!tenant.url) {
    console.log(`⚠️  Skipping ${tenant.name}: No database URL configured`);
    return false;
  }

  try {
    console.log(`\n🔧 Migrating ${tenant.name} database...`);

    const client = postgres(tenant.url);
    const db = drizzle(client);

    await migrate(db, {
      migrationsFolder: resolve(process.cwd(), 'lib/db/migrations'),
    });

    // Also run tenant-specific migrations
    await migrate(db, {
      migrationsFolder: resolve(process.cwd(), 'lib/db/migrations/tenant'),
    });

    await client.end();

    console.log(`✅ ${tenant.name} migration completed`);
    return true;
  } catch (error) {
    console.error(`❌ Error migrating ${tenant.name}:`, error);
    return false;
  }
}

async function migrateTenantDatabases() {
  console.log('🚀 Starting tenant database migrations...\n');

  const tenants: TenantDatabase[] = [
    {
      name: 'USI',
      slug: 'usi',
      url: process.env.USI_DATABASE_URL_UNPOOLED,
    },
    {
      name: 'Osaic',
      slug: 'osaic',
      url: process.env.OSAIC_DATABASE_URL_UNPOOLED,
    },
    {
      name: "Let's Go Be Great",
      slug: 'letsgobegreat',
      url: process.env.LETSGOBEGREAT_DATABASE_URL_UNPOOLED,
    },
    {
      name: 'ASNT',
      slug: 'asnt',
      url: process.env.ASNT_DATABASE_URL_UNPOOLED,
    },
    {
      name: 'Whereoware',
      slug: 'whereoware',
      url: process.env.WHEREOWARE_DATABASE_URL_UNPOOLED,
    },
  ];

  const results = {
    success: 0,
    failed: 0,
    skipped: 0,
  };

  for (const tenant of tenants) {
    const result = await migrateTenantDatabase(tenant);
    if (result) {
      results.success++;
    } else if (!tenant.url) {
      results.skipped++;
    } else {
      results.failed++;
    }
  }

  console.log('\n\n✨ Tenant database migrations complete!');
  console.log(`   ✅ Success: ${results.success}`);
  console.log(`   ❌ Failed: ${results.failed}`);
  console.log(`   ⚠️  Skipped: ${results.skipped}`);

  if (results.failed > 0) {
    process.exit(1);
  }
}

migrateTenantDatabases();
