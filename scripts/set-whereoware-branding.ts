import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { orgSettings } from '@/lib/db/schema';
import { BRANDS } from '@/lib/brands';
import path from 'node:path';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

async function setWhereowareBranding() {
  const databaseUrl = process.env.WHEREOWARE_DATABASE_URL;

  if (!databaseUrl) {
    console.error(
      'Error: WHEREOWARE_DATABASE_URL environment variable is not set',
    );
    process.exit(1);
  }

  console.log('Setting Whereoware branding...\n');

  const client = postgres(databaseUrl);
  const db = drizzle(client);

  try {
    // Get Whereoware brand configuration
    const brandConfig = BRANDS.whereoware;

    if (!brandConfig) {
      console.error(
        'Error: Whereoware brand configuration not found in lib/brands.ts',
      );
      process.exit(1);
    }

    console.log('Brand configuration:');
    console.log(`  Name: ${brandConfig.name}`);
    console.log(`  Prompt: ${brandConfig.prompt?.substring(0, 80)}...`);
    console.log(
      `  Suggested Actions: ${brandConfig.suggestedActions.length} actions`,
    );

    // Check if org settings exist
    const [existing] = await db.select().from(orgSettings).limit(1);

    if (existing) {
      // Update existing settings
      await db
        .update(orgSettings)
        .set({
          customPrompt: brandConfig.prompt || null,
          suggestedActions: brandConfig.suggestedActions,
          updatedAt: new Date(),
        })
        .where(db.$count(orgSettings)); // Update all records (should only be one)

      console.log('\n✅ Successfully updated Whereoware branding!');
      console.log('   Settings ID:', existing.id);
    } else {
      // Insert new settings
      const [inserted] = await db
        .insert(orgSettings)
        .values({
          customPrompt: brandConfig.prompt || null,
          suggestedActions: brandConfig.suggestedActions,
        })
        .returning();

      console.log('\n✅ Successfully created Whereoware branding!');
      console.log('   Settings ID:', inserted.id);
    }

    console.log('\nBranding details:');
    console.log('  Custom Prompt: Set ✓');
    console.log('  Suggested Actions:');
    brandConfig.suggestedActions.forEach((action, index) => {
      console.log(`    ${index + 1}. ${action.title}`);
    });
  } catch (error) {
    console.error('❌ Error setting Whereoware branding:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setWhereowareBranding();
