import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq } from 'drizzle-orm';
import { tenant } from '@/lib/db/schema';
import path from 'node:path';

// Load .env.local first, then .env
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function setTenantPlan() {
  try {
    const args = process.argv.slice(2);

    if (args.length < 2) {
      console.error(
        'Usage: pnpm tsx scripts/set-tenant-plan.ts <tenant-slug> <plan>',
      );
      console.error('Plans: free, pro, enterprise');
      console.error(
        'Example: pnpm tsx scripts/set-tenant-plan.ts asnt enterprise',
      );
      process.exit(1);
    }

    const tenantSlug = args[0];
    const plan = args[1] as 'free' | 'team' | 'enterprise';

    if (!['free', 'team', 'enterprise'].includes(plan)) {
      console.error('Invalid plan. Must be: free, team, or enterprise');
      process.exit(1);
    }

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
      `Setting plan for tenant: ${tenantRecord.name} (${tenantSlug})`,
    );
    console.log(
      `  Current: Team=${tenantRecord.isTeamPlan}, Enterprise=${tenantRecord.isEnterprisePlan}`,
    );
    console.log(`  New plan: ${plan}`);

    // Update tenant plan flags
    const updates: { isTeamPlan: boolean; isEnterprisePlan: boolean } = {
      isTeamPlan: plan === 'team',
      isEnterprisePlan: plan === 'enterprise',
    };

    await db.update(tenant).set(updates).where(eq(tenant.id, tenantRecord.id));

    console.log('✅ Successfully updated tenant plan!');
  } catch (error) {
    console.error('❌ Error setting tenant plan:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setTenantPlan();
