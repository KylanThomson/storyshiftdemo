import { config } from 'dotenv';
import postgres from 'postgres';
import path from 'node:path';
import { BRANDS } from '@/lib/brands';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });

async function setAsntDefaults() {
  const databaseUrl = process.env.ASNT_DATABASE_URL;

  if (!databaseUrl) {
    console.error('Error: ASNT_DATABASE_URL not found in environment');
    process.exit(1);
  }

  console.log('Setting ASNT org settings defaults from brands.ts...');

  const client = postgres(databaseUrl);

  try {
    const asntBrand = BRANDS.asnt;

    const customPrompt = asntBrand.prompt || null;
    const suggestedActions = asntBrand.suggestedActions || null;

    console.log('\nDefaults to set:');
    console.log(
      'Custom Prompt:',
      customPrompt ? `${customPrompt.substring(0, 100)}...` : 'null',
    );
    console.log(
      'Suggested Actions:',
      suggestedActions ? `${suggestedActions.length} actions` : 'null',
    );

    // Update the org settings record
    await client`
      UPDATE "OrgSettings"
      SET "customPrompt" = ${customPrompt},
          "suggestedActions" = ${JSON.stringify(suggestedActions)},
          "updatedAt" = NOW()
    `;

    console.log('\n✅ Successfully updated ASNT org settings with defaults!');

    // Verify the update
    const [result] = await client`SELECT * FROM "OrgSettings" LIMIT 1;`;
    console.log('\nVerified settings:');
    console.log('  Has custom prompt:', !!result.customPrompt);
    console.log('  Has suggested actions:', !!result.suggestedActions);
    if (result.suggestedActions) {
      console.log('  Number of actions:', result.suggestedActions.length);
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setAsntDefaults();
