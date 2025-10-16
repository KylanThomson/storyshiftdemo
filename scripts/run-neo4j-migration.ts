import postgres from 'postgres';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.local' });

/**
 * Run the Neo4j credentials migration
 */
async function runMigration() {
  if (!process.env.POSTGRES_URL) {
    console.error('❌ POSTGRES_URL environment variable not found');
    console.error('Make sure .env.local exists with POSTGRES_URL configured');
    process.exit(1);
  }

  // biome-ignore lint: Forbidden non-null assertion.
  const client = postgres(process.env.POSTGRES_URL!);

  try {
    console.log('Running Neo4j credentials migration...');

    // Read the migration SQL file
    const migrationPath = join(
      process.cwd(),
      'lib',
      'db',
      'migrations',
      '0004_add_neo4j_credentials_to_tenant.sql',
    );
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    // Execute the migration
    await client.unsafe(migrationSQL);

    console.log('✅ Migration completed successfully!');
    console.log('');
    console.log('The following fields have been added to the Tenant table:');
    console.log('  - neo4jUri');
    console.log('  - neo4jUser');
    console.log('  - neo4jPassword (encrypted)');
    console.log('  - neo4jDatabase');
    console.log('');
    console.log(
      'You can now configure tenant-specific Neo4j credentials using:',
    );
    console.log(
      '  pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> <uri> <user> <password>',
    );
  } catch (error) {
    // Check if columns already exist
    if (error instanceof Error && error.message.includes('already exists')) {
      console.log('ℹ️  Migration already applied - columns already exist');
    } else {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    }
  } finally {
    await client.end();
  }
}

// Run the migration
runMigration().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
