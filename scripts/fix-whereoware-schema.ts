import { config } from 'dotenv';
import postgres from 'postgres';
import { resolve } from 'node:path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

async function fixWhereowareSchema() {
  const databaseUrl = process.env.WHEREOWARE_DATABASE_URL_UNPOOLED;

  if (!databaseUrl) {
    console.error('Error: WHEREOWARE_DATABASE_URL_UNPOOLED not set');
    process.exit(1);
  }

  console.log('🔧 Fixing Whereoware database schema...\n');

  const client = postgres(databaseUrl);

  try {
    // Check if tenantId column exists
    const checkColumn = await client`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'Chat' 
      AND column_name = 'tenantId'
    `;

    if (checkColumn.length > 0) {
      console.log('✓ tenantId column already exists');
    } else {
      console.log('Adding tenantId column to Chat table...');
      await client`
        ALTER TABLE "Chat" 
        ADD COLUMN IF NOT EXISTS "tenantId" uuid
      `;
      console.log('✅ Added tenantId column');
    }

    // Add index
    console.log('Creating index on tenantId...');
    await client`
      CREATE INDEX IF NOT EXISTS "Chat_tenantId_idx" 
      ON "Chat"("tenantId")
    `;
    console.log('✅ Created index');

    // Verify the column exists now
    const verify = await client`
      SELECT column_name, data_type
      FROM information_schema.columns 
      WHERE table_name = 'Chat' 
      AND column_name = 'tenantId'
    `;

    if (verify.length > 0) {
      console.log('\n✨ Schema fix completed successfully!');
      console.log(`   Column: ${verify[0].column_name}`);
      console.log(`   Type: ${verify[0].data_type}`);
    } else {
      console.error('\n❌ Failed to verify tenantId column');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

fixWhereowareSchema();
