import { drizzle } from 'drizzle-orm/postgres-js';
import { eq } from 'drizzle-orm';
import postgres from 'postgres';
import { config } from 'dotenv';
import { tenant } from '@/lib/db/schema';
import {
  encryptNeo4jPassword,
  type Neo4jCredentials,
} from '@/lib/db/neo4j-credentials';

// Load environment variables
config({ path: '.env.local' });

/**
 * Script to set or update Neo4j credentials for a tenant
 *
 * Usage:
 *   pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> <uri> <user> <password> [database]
 *
 * Example:
 *   pnpm tsx scripts/set-tenant-neo4j-credentials.ts usi neo4j+s://xxxxx.databases.neo4j.io neo4j mypassword neo4j
 *
 * To clear credentials and revert to shared instance:
 *   pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> --clear
 */

async function setTenantNeo4jCredentials() {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.error(
      'Usage: pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> [options]',
    );
    console.error('');
    console.error('Set credentials:');
    console.error(
      '  pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> <uri> <user> <password> [database]',
    );
    console.error('');
    console.error('Clear credentials:');
    console.error(
      '  pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> --clear',
    );
    console.error('');
    console.error('Examples:');
    console.error(
      '  pnpm tsx scripts/set-tenant-neo4j-credentials.ts usi neo4j+s://xxxxx.databases.neo4j.io neo4j mypassword',
    );
    console.error(
      '  pnpm tsx scripts/set-tenant-neo4j-credentials.ts usi --clear',
    );
    process.exit(1);
  }

  const tenantSlug = args[0];

  // Check if this is a clear operation
  if (args[1] === '--clear') {
    await clearCredentials(tenantSlug);
    return;
  }

  // Validate arguments for setting credentials
  if (args.length < 4) {
    console.error('Error: Missing required arguments');
    console.error('Required: <tenant-slug> <uri> <user> <password>');
    console.error('Optional: [database] (defaults to "neo4j")');
    process.exit(1);
  }

  const uri = args[1];
  const user = args[2];
  const password = args[3];
  const database = args[4] || 'neo4j';

  const credentials: Neo4jCredentials = {
    uri,
    user,
    password,
    database,
  };

  await setCredentials(tenantSlug, credentials);
}

async function setCredentials(
  tenantSlug: string,
  credentials: Neo4jCredentials,
) {
  // biome-ignore lint: Forbidden non-null assertion.
  const client = postgres(process.env.POSTGRES_URL!);
  const db = drizzle(client);

  try {
    // Find tenant by slug
    const [tenantRecord] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.slug, tenantSlug))
      .limit(1);

    if (!tenantRecord) {
      console.error(`Error: Tenant "${tenantSlug}" not found`);
      process.exit(1);
    }

    console.log(
      `Setting Neo4j credentials for tenant: ${tenantRecord.name} (${tenantSlug})`,
    );
    console.log(`  URI: ${credentials.uri}`);
    console.log(`  User: ${credentials.user}`);
    console.log(`  Database: ${credentials.database}`);
    console.log(
      `  Password: ${'*'.repeat(credentials.password.length)} (encrypted)`,
    );

    // Encrypt password
    const encryptedPassword = encryptNeo4jPassword(credentials.password);

    // Update tenant with credentials
    await db
      .update(tenant)
      .set({
        neo4jUri: credentials.uri,
        neo4jUser: credentials.user,
        neo4jPassword: encryptedPassword,
        neo4jDatabase: credentials.database,
      })
      .where(eq(tenant.id, tenantRecord.id));

    console.log('✅ Neo4j credentials successfully set!');
    console.log('');
    console.log('This tenant will now use its dedicated Neo4j database.');
    console.log('To revert to the shared instance, run:');
    console.log(
      `  pnpm tsx scripts/set-tenant-neo4j-credentials.ts ${tenantSlug} --clear`,
    );
  } catch (error) {
    console.error('Error setting Neo4j credentials:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

async function clearCredentials(tenantSlug: string) {
  // biome-ignore lint: Forbidden non-null assertion.
  const client = postgres(process.env.POSTGRES_URL!);
  const db = drizzle(client);

  try {
    // Find tenant by slug
    const [tenantRecord] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.slug, tenantSlug))
      .limit(1);

    if (!tenantRecord) {
      console.error(`Error: Tenant "${tenantSlug}" not found`);
      process.exit(1);
    }

    console.log(
      `Clearing Neo4j credentials for tenant: ${tenantRecord.name} (${tenantSlug})`,
    );

    // Clear credentials
    await db
      .update(tenant)
      .set({
        neo4jUri: null,
        neo4jUser: null,
        neo4jPassword: null,
        neo4jDatabase: null,
      })
      .where(eq(tenant.id, tenantRecord.id));

    console.log('✅ Neo4j credentials cleared!');
    console.log('');
    console.log(
      'This tenant will now use the shared Neo4j instance from environment variables.',
    );
  } catch (error) {
    console.error('Error clearing Neo4j credentials:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

// Run the script
setTenantNeo4jCredentials().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
