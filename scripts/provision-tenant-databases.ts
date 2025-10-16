import { config } from 'dotenv';
import { resolve } from 'node:path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

const VERCEL_TOKEN = process.env.VERCEL_TOKEN;
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID;

if (!VERCEL_TOKEN) {
  throw new Error('VERCEL_TOKEN environment variable is not set');
}

interface NeonDatabase {
  name: string;
  region: string;
}

interface DatabaseResult {
  tenantSlug: string;
  tenantName: string;
  databaseName: string;
  connectionString?: string;
  error?: string;
}

async function createNeonDatabase(
  databaseName: string,
): Promise<{ connectionString?: string; error?: string }> {
  try {
    console.log(`  📡 Creating database: ${databaseName}...`);

    const url = VERCEL_TEAM_ID
      ? `https://api.vercel.com/v1/storage/neon/databases?teamId=${VERCEL_TEAM_ID}`
      : 'https://api.vercel.com/v1/storage/neon/databases';

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${VERCEL_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: databaseName,
        region: 'us-east-1', // Same region as your current database
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        `Vercel API error: ${response.status} - ${JSON.stringify(errorData)}`,
      );
    }

    const data = await response.json();
    console.log(`  ✅ Database created: ${databaseName}`);

    // Extract connection string
    if (data.connectionString) {
      return { connectionString: data.connectionString };
    }

    // If connection string not in response, might need to fetch it
    console.log('  ⚠️  Connection string not in response, checking data:', data);
    return { connectionString: data.url || data.connectionUrl };
  } catch (error) {
    console.error(`  ❌ Failed to create ${databaseName}:`, error);
    return {
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

async function provisionTenantDatabases() {
  console.log('🔧 Provisioning tenant databases via Vercel API...\n');

  const tenants = [
    { slug: 'usi', name: 'USI', dbName: 'storyshift-usi' },
    { slug: 'osaic', name: 'Osaic', dbName: 'storyshift-osaic' },
    {
      slug: 'letsgobegreat',
      name: "Let's Go Be Great",
      dbName: 'storyshift-letsgobegreat',
    },
  ];

  const results: DatabaseResult[] = [];

  for (const tenant of tenants) {
    console.log(`\n🏢 Processing tenant: ${tenant.name} (${tenant.slug})`);

    const result = await createNeonDatabase(tenant.dbName);

    results.push({
      tenantSlug: tenant.slug,
      tenantName: tenant.name,
      databaseName: tenant.dbName,
      connectionString: result.connectionString,
      error: result.error,
    });

    // Wait a bit between requests to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  console.log('\n\n✨ Database provisioning complete!\n');
  console.log('📊 Results Summary:\n');

  for (const result of results) {
    console.log(`${result.tenantName} (${result.tenantSlug}):`);
    if (result.error) {
      console.log(`  ❌ Error: ${result.error}`);
    } else if (result.connectionString) {
      console.log(`  ✅ Database: ${result.databaseName}`);
      console.log(
        `  🔗 Connection: ${result.connectionString.substring(0, 50)}...`,
      );
    } else {
      console.log(`  ⚠️  Created but no connection string returned`);
    }
    console.log('');
  }

  // Save to file for reference
  const fs = await import('node:fs/promises');
  const outputPath = resolve(process.cwd(), 'tenant-databases.json');
  await fs.writeFile(outputPath, JSON.stringify(results, null, 2), 'utf-8');
  console.log(`\n💾 Results saved to: tenant-databases.json`);
  console.log('\n⚠️  IMPORTANT: Add these connection strings to .env.local:');
  results.forEach((r) => {
    if (r.connectionString) {
      console.log(
        `${r.tenantSlug.toUpperCase()}_DATABASE_URL=${r.connectionString}`,
      );
    }
  });
}

provisionTenantDatabases().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
