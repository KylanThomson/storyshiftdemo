import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { tenant } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { resolve } from 'node:path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function updateTenantDatabases() {
  try {
    console.log('🔧 Updating tenant database URLs...\n');

    const tenantDatabases = [
      {
        slug: 'usi',
        databaseUrl: process.env.USI_DATABASE_URL,
        databaseUrlUnpooled: process.env.USI_DATABASE_URL_UNPOOLED,
      },
      {
        slug: 'osaic',
        databaseUrl: process.env.OSAIC_DATABASE_URL,
        databaseUrlUnpooled: process.env.OSAIC_DATABASE_URL_UNPOOLED,
      },
      {
        slug: 'letsgobegreat',
        databaseUrl: process.env.LETSGOBEGREAT_DATABASE_URL,
        databaseUrlUnpooled: process.env.LETSGOBEGREAT_DATABASE_URL_UNPOOLED,
      },
    ];

    for (const tenantDb of tenantDatabases) {
      if (!tenantDb.databaseUrl || !tenantDb.databaseUrlUnpooled) {
        console.log(
          `⚠️  Missing database URL for tenant: ${tenantDb.slug.toUpperCase()}`,
        );
        continue;
      }

      const [updated] = await db
        .update(tenant)
        .set({
          databaseUrl: tenantDb.databaseUrl,
          databaseUrlUnpooled: tenantDb.databaseUrlUnpooled,
        })
        .where(eq(tenant.slug, tenantDb.slug))
        .returning();

      if (updated) {
        console.log(`✅ Updated ${updated.name} tenant database URLs`);
      } else {
        console.log(`⚠️  Tenant not found: ${tenantDb.slug}`);
      }
    }

    console.log('\n✨ Tenant database URLs updated!\n');

    // Display all tenants with their database info
    const allTenants = await db.select().from(tenant);
    console.log('📊 Current tenant database configuration:\n');
    allTenants.forEach((t) => {
      console.log(`${t.name} (${t.slug}):`);
      if (t.databaseUrl) {
        console.log(`  ✅ Has dedicated database`);
        console.log(`  🔗 ${t.databaseUrl.substring(0, 50)}...`);
      } else {
        console.log(`  ⚠️  No dedicated database (using central DB)`);
      }
      console.log('');
    });
  } catch (error) {
    console.error('❌ Error updating tenant databases:', error);
    throw error;
  } finally {
    await client.end();
  }
}

updateTenantDatabases();
