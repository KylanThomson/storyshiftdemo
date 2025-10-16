import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { config } from 'dotenv';
import { resolve } from 'node:path';
import { tenant } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';

config({ path: resolve(process.cwd(), '.env.local') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL not set');
}

async function addTenantIdColumn() {
  console.log('🔧 Adding tenantId column to tenant databases...\n');

  // Get tenant URLs from central database
  // biome-ignore lint: Forbidden non-null assertion.
  const centralClient = postgres(process.env.POSTGRES_URL!);
  const centralDb = drizzle(centralClient);

  const allTenants = await centralDb
    .select({
      name: tenant.name,
      url: tenant.databaseUrl,
    })
    .from(tenant)
    .where(inArray(tenant.slug, ['usi', 'osaic', 'letsgobegreat']));

  await centralClient.end();

  // Filter out tenants without database URLs
  const tenants = allTenants.filter((t) => t.url !== null);

  if (tenants.length === 0) {
    console.log('⚠️  No tenants with database URLs found');
    return;
  }

  for (const t of tenants) {
    try {
      console.log(`📊 Processing ${t.name}...`);

      // biome-ignore lint: We filtered out nulls above
      const client = postgres(t.url!);
      const db = drizzle(client);

      // Add column if it doesn't exist
      await client`
        ALTER TABLE "Chat" 
        ADD COLUMN IF NOT EXISTS "tenantId" uuid;
      `;

      // Add index if it doesn't exist
      await client`
        CREATE INDEX IF NOT EXISTS "Chat_tenantId_idx" 
        ON "Chat"("tenantId");
      `;

      console.log(`   ✅ ${t.name} updated\n`);

      await client.end();
    } catch (error) {
      console.error(`   ❌ Error updating ${t.name}:`, error);
    }
  }

  console.log('✨ Tenant database updates complete!');
}

addTenantIdColumn();
