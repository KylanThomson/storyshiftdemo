import { config } from 'dotenv';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { tenant } from '@/lib/db/schema';
import { BRANDS } from '@/lib/brands';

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

      // Get brand data for this tenant
      const brandData = BRANDS[t.slug as keyof typeof BRANDS];

      if (!brandData) {
        console.log(
          `  ⚠️  No brand data found for slug "${t.slug}", skipping...`,
        );
        continue;
      }

      console.log(
        `  📝 Found ${brandData.suggestedActions.length} suggested actions in brands.ts`,
      );

      try {
        // Connect to tenant database
        const tenantClient = postgres(t.databaseUrl);

        // Update the OrgSettings record with suggested actions and custom prompt
        const updateSQL = `
          UPDATE "OrgSettings" 
          SET 
            "suggestedActions" = $1::jsonb,
            "customPrompt" = $2,
            "updatedAt" = now()
          WHERE id = 1
        `;

        await tenantClient.unsafe(updateSQL, [
          JSON.stringify(brandData.suggestedActions),
          brandData.prompt || null,
        ]);

        console.log(
          `  ✅ Migrated ${brandData.suggestedActions.length} actions and custom prompt`,
        );

        // Close connection
        await tenantClient.end();
      } catch (error) {
        console.error(`  ❌ Error migrating tenant ${t.slug}:`, error);
      }

      console.log('');
    }

    await client.end();
    console.log('✅ Migration process completed!');
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

main();
