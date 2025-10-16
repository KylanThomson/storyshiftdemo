import { eq, and, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { user, userTenant, tenant } from '@/lib/db/schema';

// Load environment variables
import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '.env.local') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

// biome-ignore lint: Forbidden non-null assertion.
const client = postgres(process.env.POSTGRES_URL!);
const db = drizzle(client);

async function removeTestTenants() {
  console.log('🔧 Removing test tenant associations...\n');

  try {
    // Get admin user
    const [adminUser] = await db
      .select()
      .from(user)
      .where(eq(user.email, 'admin'));

    // Get demo user
    const [demoUser] = await db
      .select()
      .from(user)
      .where(eq(user.email, 'demo@storyshift.ai'));

    if (!adminUser && !demoUser) {
      console.log('⚠️  No admin or demo users found');
      return;
    }

    // Get test tenant IDs
    const testTenants = await db
      .select()
      .from(tenant)
      .where(inArray(tenant.slug, ['tenant-a', 'tenant-b', 'tenant-c']));

    if (testTenants.length === 0) {
      console.log('⚠️  No test tenants found');
      return;
    }

    const testTenantIds = testTenants.map((t) => t.id);
    const userIds = [adminUser?.id, demoUser?.id].filter(Boolean) as string[];

    if (userIds.length === 0) {
      console.log('⚠️  No users to process');
      return;
    }

    // Remove associations
    const result = await db
      .delete(userTenant)
      .where(
        and(
          inArray(userTenant.userId, userIds),
          inArray(userTenant.tenantId, testTenantIds),
        ),
      )
      .returning();

    console.log(`✅ Removed ${result.length} test tenant associations\n`);

    // Show remaining tenants for each user
    for (const userId of userIds) {
      const [u] = await db.select().from(user).where(eq(user.id, userId));
      const remaining = await db
        .select({
          tenantName: tenant.name,
          tenantSlug: tenant.slug,
        })
        .from(userTenant)
        .innerJoin(tenant, eq(userTenant.tenantId, tenant.id))
        .where(eq(userTenant.userId, userId));

      console.log(`📊 ${u.email} now has access to:`);
      remaining.forEach((t) => {
        console.log(`   ✓ ${t.tenantName} (${t.tenantSlug})`);
      });
      console.log('');
    }

    console.log('✨ Test tenant cleanup complete!');
  } catch (error) {
    console.error('❌ Error removing test tenants:', error);
    throw error;
  } finally {
    await client.end();
  }
}

removeTestTenants();
