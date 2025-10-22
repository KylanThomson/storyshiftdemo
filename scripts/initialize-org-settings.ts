import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { orgSettings } from '@/lib/db/schema';
import path from 'node:path';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

/**
 * Initialize org settings for a tenant database
 */
async function initializeOrgSettings() {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.error(
      'Usage: pnpm tsx scripts/initialize-org-settings.ts <database-url>',
    );
    console.error('');
    console.error('Example:');
    console.error(
      '  pnpm tsx scripts/initialize-org-settings.ts "$ASNT_DATABASE_URL"',
    );
    process.exit(1);
  }

  const databaseUrl = args[0];

  if (!databaseUrl) {
    console.error('Error: Database URL is required');
    process.exit(1);
  }

  console.log('Initializing org settings...');

  const client = postgres(databaseUrl);
  const db = drizzle(client);

  try {
    // Check if table exists
    const tableCheck = await client`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'OrgSettings'
      );
    `;

    if (!tableCheck[0].exists) {
      console.log(
        '❌ OrgSettings table does not exist. Running migrations first...',
      );
      await client.end();
      process.exit(1);
    }

    // Check if any records exist
    const [existing] = await db.select().from(orgSettings).limit(1);

    if (existing) {
      console.log('✅ Org settings already initialized');
      console.log('   ID:', existing.id);
      console.log('   Has custom prompt:', !!existing.customPrompt);
      console.log('   Has suggested actions:', !!existing.suggestedActions);
    } else {
      // Insert initial empty record
      const [inserted] = await db
        .insert(orgSettings)
        .values({
          customPrompt: null,
          suggestedActions: null,
        })
        .returning();

      console.log('✅ Successfully initialized org settings!');
      console.log('   ID:', inserted.id);
    }
  } catch (error) {
    console.error('❌ Error initializing org settings:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

initializeOrgSettings();
