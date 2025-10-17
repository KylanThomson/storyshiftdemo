import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq, and } from 'drizzle-orm';
import { user, tenant, userTenant } from '@/lib/db/schema';
import path from 'node:path';

// Load .env.local first, then .env
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function checkUserAdminStatus() {
  try {
    console.log('Checking user admin status...\n');

    // Find demo user
    const [demoUser] = await db
      .select()
      .from(user)
      .where(eq(user.email, 'demo@storyshift.ai'));

    if (!demoUser) {
      console.error('❌ demo@storyshift.ai not found');
      return;
    }

    console.log(`✅ Found user: ${demoUser.email} (${demoUser.id})\n`);

    // Get all tenants for this user
    const userTenants = await db
      .select({
        tenantId: userTenant.tenantId,
        role: userTenant.role,
        tenantName: tenant.name,
        tenantSlug: tenant.slug,
      })
      .from(userTenant)
      .innerJoin(tenant, eq(userTenant.tenantId, tenant.id))
      .where(eq(userTenant.userId, demoUser.id));

    console.log('User tenant memberships:');
    userTenants.forEach((ut) => {
      console.log(
        `   - ${ut.tenantName} (${ut.tenantSlug}): ${ut.role === 'admin' ? '✅ ADMIN' : '❌ ' + ut.role}`,
      );
    });
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await client.end();
  }
}

checkUserAdminStatus();
