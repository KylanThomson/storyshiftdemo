import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { userTenant, user, tenant } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import path from 'node:path';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function removeDemoUnitTestAccess() {
  try {
    console.log(
      'Removing demo@storyshift.ai access from unit testing tenants...\n',
    );

    // Find the demo user
    const [demoUser] = await db
      .select()
      .from(user)
      .where(eq(user.email, 'demo@storyshift.ai'))
      .limit(1);

    if (!demoUser) {
      console.error('demo@storyshift.ai user not found!');
      process.exit(1);
    }

    console.log('Found demo user:');
    console.log(`  ID: ${demoUser.id}`);
    console.log(`  Email: ${demoUser.email}`);

    // Find the unit testing tenants
    const unitTestSlugs = ['tenant-a', 'tenant-b', 'tenant-c'];
    const unitTestTenants = await db
      .select()
      .from(tenant)
      .where(eq(tenant.slug, unitTestSlugs[0])); // Using first slug to test

    console.log('Unit testing tenants found:');

    // Remove access to each unit testing tenant
    let removedCount = 0;

    for (const slug of unitTestSlugs) {
      const [tenantData] = await db
        .select()
        .from(tenant)
        .where(eq(tenant.slug, slug))
        .limit(1);

      if (!tenantData) {
        console.log(`  ⚠️  Tenant ${slug} not found`);
        continue;
      }

      console.log(`Checking access for ${slug}...`);

      // Check if user has access
      const [existing] = await db
        .select()
        .from(userTenant)
        .where(
          and(
            eq(userTenant.userId, demoUser.id),
            eq(userTenant.tenantId, tenantData.id),
          ),
        )
        .limit(1);

      if (existing) {
        // Remove the membership
        const result = await db
          .delete(userTenant)
          .where(
            and(
              eq(userTenant.userId, demoUser.id),
              eq(userTenant.tenantId, tenantData.id),
            ),
          );

        console.log(`  ✅ Removed access to ${slug}`);
        removedCount++;
      } else {
        console.log(`  ℹ️  No existing access to ${slug}`);
      }
    }

    console.log(
      `\n🎉 Complete! Removed access to ${removedCount} unit testing tenants`,
    );
  } catch (error) {
    console.error('❌ Error removing demo access:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

removeDemoUnitTestAccess();
