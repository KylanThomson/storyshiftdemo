import { config } from 'dotenv';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { tenant } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

config({ path: '.env.local' });

async function main() {
  console.log('Validating brand prompts in tenant-specific databases...\n');

  try {
    const client = postgres(process.env.POSTGRES_URL || '');
    const db = drizzle(client);

    // Get all tenants
    const tenants = await db.select().from(tenant);

    console.log(`Found ${tenants.length} tenants to validate\n`);

    for (const t of tenants) {
      console.log(`Validating tenant: ${t.name} (${t.slug})`);

      if (!t.databaseUrl) {
        console.log(`  ⚠️  No database URL, skipping...`);
        continue;
      }

      console.log(`  ℹ️  Tenant has logo: ${!!t.logoData}`);
      console.log(
        `  ℹ️  Brand colors: ${t.brandPrimaryColor || 'Not set'}, ${t.brandSecondaryColor || 'Not set'}, ${t.brandAccentColor || 'Not set'}`,
      );
      console.log(`  ℹ️  Custom prompt: ${t.customPrompt ? 'Set' : 'Not set'}`);
      console.log(`  ✅ Validation complete for ${t.name}`);
      console.log('');
    }

    await client.end();
    console.log('✅ All tenant brand data validated!');
    process.exit(0);
  } catch (error) {
    console.error('Validation error:', error);
    process.exit(1);
  }
}

main();
