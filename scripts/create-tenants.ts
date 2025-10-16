import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { tenant, type Tenant } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { resolve } from 'node:path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function createTenants() {
  try {
    console.log('🔧 Creating tenants...\n');

    // Tenants are the brands from lib/brands.ts
    const tenantsToCreate = [
      { name: 'USI', slug: 'usi' },
      { name: 'Osaic', slug: 'osaic' },
      { name: "Let's Go Be Great", slug: 'letsgobegreat' },
    ];

    for (const tenantData of tenantsToCreate) {
      // Check if tenant already exists
      const [existing] = await db
        .select()
        .from(tenant)
        .where(eq(tenant.slug, tenantData.slug));

      if (existing) {
        console.log(`ℹ️  Tenant "${tenantData.name}" already exists`);
      } else {
        const [newTenant] = await db
          .insert(tenant)
          .values({
            name: tenantData.name,
            slug: tenantData.slug,
          })
          .returning();

        console.log(`✅ Created tenant: ${newTenant.name} (${newTenant.slug})`);
      }
    }

    console.log('\n✨ Tenants setup complete!');

    // Show all tenants
    const allTenants = await db.select().from(tenant);
    console.log(`\n📊 Total tenants: ${allTenants.length}`);
    allTenants.forEach((t) => {
      console.log(`   - ${t.name} (${t.slug})`);
    });
  } catch (error) {
    console.error('❌ Error creating tenants:', error);
    throw error;
  } finally {
    await client.end();
  }
}

createTenants();
