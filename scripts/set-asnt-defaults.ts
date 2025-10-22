import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { tenant } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

config({ path: '.env.local' });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function setASNTDefaults() {
  try {
    console.log('Setting ASNT org settings defaults...\n');

    const [asntTenant] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.slug, 'asnt'));

    if (!asntTenant) {
      console.error('ASNT tenant not found in database!');
      process.exit(1);
    }

    console.log(`Found ASNT tenant: ${asntTenant.name} (${asntTenant.slug})`);
    console.log(`Tenant ID: ${asntTenant.id}`);

    // Skip this migration - brands.ts has been removed
    console.log('✅ Migration skipped - brands.ts no longer exists in project');
  } catch (error) {
    console.error('❌ Error in migrations:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setASNTDefaults();
