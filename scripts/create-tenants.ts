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
      {
        name: 'USI',
        slug: 'usi',
        databaseUrl: process.env.USI_DATABASE_URL,
        databaseUrlUnpooled: process.env.USI_DATABASE_URL_UNPOOLED,
      },
      {
        name: 'Osaic',
        slug: 'osaic',
        databaseUrl: process.env.OSAIC_DATABASE_URL,
        databaseUrlUnpooled: process.env.OSAIC_DATABASE_URL_UNPOOLED,
      },
      {
        name: "Let's Go Be Great",
        slug: 'letsgobegreat',
        databaseUrl: process.env.LETSGOBEGREAT_DATABASE_URL,
        databaseUrlUnpooled: process.env.LETSGOBEGREAT_DATABASE_URL_UNPOOLED,
      },
      {
        name: 'ASNT',
        slug: 'asnt',
        databaseUrl: process.env.ASNT_DATABASE_URL,
        databaseUrlUnpooled: process.env.ASNT_DATABASE_URL_UNPOOLED,
      },
      {
        name: 'Whereoware',
        slug: 'whereoware',
        databaseUrl: process.env.WHEREOWARE_DATABASE_URL,
        databaseUrlUnpooled: process.env.WHEREOWARE_DATABASE_URL_UNPOOLED,
      },
    ];

    for (const tenantData of tenantsToCreate) {
      // Check if tenant already exists
      const [existing] = await db
        .select()
        .from(tenant)
        .where(eq(tenant.slug, tenantData.slug));

      if (existing) {
        console.log(`ℹ️  Tenant "${tenantData.name}" already exists`);

        // Update database URLs if they've changed
        if (tenantData.databaseUrl && tenantData.databaseUrlUnpooled) {
          await db
            .update(tenant)
            .set({
              databaseUrl: tenantData.databaseUrl,
              databaseUrlUnpooled: tenantData.databaseUrlUnpooled,
            })
            .where(eq(tenant.slug, tenantData.slug));
          console.log(`   ✅ Updated database URLs for ${tenantData.name}`);
        }
      } else {
        const [newTenant] = await db
          .insert(tenant)
          .values({
            name: tenantData.name,
            slug: tenantData.slug,
            databaseUrl: tenantData.databaseUrl,
            databaseUrlUnpooled: tenantData.databaseUrlUnpooled,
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
