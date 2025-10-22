import { config } from 'dotenv';
import postgres from 'postgres';
import { BRANDS } from '@/lib/brands';
import path from 'node:path';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });

async function setupWhereoware() {
  const databaseUrl = process.env.WHEREOWARE_DATABASE_URL;

  if (!databaseUrl) {
    console.error('Error: WHEREOWARE_DATABASE_URL not set');
    process.exit(1);
  }

  console.log('Setting up Whereoware tenant database...\n');

  const client = postgres(databaseUrl);

  try {
    // Get Whereoware brand configuration
    const brandConfig = BRANDS.whereoware;

    // Create OrgSettings table if it doesn't exist
    console.log('Creating OrgSettings table...');
    await client`
      CREATE TABLE IF NOT EXISTS "OrgSettings" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "customPrompt" text,
        "suggestedActions" jsonb,
        "createdAt" timestamp DEFAULT now() NOT NULL,
        "updatedAt" timestamp DEFAULT now() NOT NULL
      )
    `;
    console.log('✅ OrgSettings table ready');

    // Check if settings exist
    const existing = await client`
      SELECT * FROM "OrgSettings" LIMIT 1
    `;

    if (existing.length > 0) {
      // Update existing
      await client`
        UPDATE "OrgSettings"
        SET 
          "customPrompt" = ${brandConfig.prompt || null},
          "suggestedActions" = ${JSON.stringify(brandConfig.suggestedActions)}::jsonb,
          "updatedAt" = NOW()
      `;
      console.log('✅ Updated existing Whereoware branding');
      console.log('   Settings ID:', existing[0].id);
    } else {
      // Insert new
      const inserted = await client`
        INSERT INTO "OrgSettings" ("customPrompt", "suggestedActions")
        VALUES (
          ${brandConfig.prompt || null},
          ${JSON.stringify(brandConfig.suggestedActions)}::jsonb
        )
        RETURNING *
      `;
      console.log('✅ Created Whereoware branding');
      console.log('   Settings ID:', inserted[0].id);
    }

    console.log('\nBranding configuration:');
    console.log('  Name:', brandConfig.name);
    console.log('  Custom Prompt: Set ✓');
    console.log('  Suggested Actions:');
    brandConfig.suggestedActions.forEach((action, index) => {
      console.log(`    ${index + 1}. ${action.title}`);
    });

    console.log('\n✨ Whereoware tenant setup complete!');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setupWhereoware();
