import { config } from 'dotenv';
import postgres from 'postgres';
import path from 'node:path';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });

async function fixAsntOrgSettings() {
  const databaseUrl = process.env.ASNT_DATABASE_URL;

  if (!databaseUrl) {
    console.error('Error: ASNT_DATABASE_URL not found in environment');
    process.exit(1);
  }

  console.log('Fixing ASNT org settings...');

  const client = postgres(databaseUrl);

  try {
    // Create table if it doesn't exist
    await client`
      CREATE TABLE IF NOT EXISTS "OrgSettings" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "customPrompt" text,
        "suggestedActions" jsonb,
        "createdAt" timestamp DEFAULT now() NOT NULL,
        "updatedAt" timestamp DEFAULT now() NOT NULL
      );
    `;

    console.log('✅ OrgSettings table created/verified');

    // Check if any records exist
    const existing = await client`SELECT * FROM "OrgSettings" LIMIT 1;`;

    if (existing.length > 0) {
      console.log('✅ Org settings already initialized');
      console.log('   Record count:', existing.length);
    } else {
      // Insert initial record
      await client`
        INSERT INTO "OrgSettings" ("customPrompt", "suggestedActions")
        VALUES (NULL, NULL);
      `;

      console.log(
        '✅ Successfully initialized org settings with empty record!',
      );
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

fixAsntOrgSettings();
