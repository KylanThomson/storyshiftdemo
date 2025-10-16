import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { user, tenant, userTenant, type User } from '@/lib/db/schema';
import { generateHashedPassword } from '@/lib/db/utils';
import { eq, and } from 'drizzle-orm';
import { resolve } from 'node:path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function createSuperAdmin() {
  try {
    console.log('🔧 Creating super admin user...');

    // Check if admin user already exists
    const existingAdmin = await db
      .select()
      .from(user)
      .where(eq(user.email, 'admin'));

    let adminUser: User;

    if (existingAdmin.length > 0) {
      console.log('✅ Admin user already exists');
      adminUser = existingAdmin[0];
    } else {
      const hashedPassword = generateHashedPassword('ldivFnso3#kic(M2h');

      const [newAdmin] = await db
        .insert(user)
        .values({
          email: 'admin@storyshift.ai',
          password: hashedPassword,
          oauthProvider: 'credentials',
        })
        .returning();

      adminUser = newAdmin;
      console.log('✅ Created admin user');
      console.log('   Username: admin');
      console.log('   Password: admin123');
      console.log('   ⚠️  IMPORTANT: Change this password in production!');
    }

    // Get all tenants
    const allTenants = await db.select().from(tenant);

    if (allTenants.length === 0) {
      console.log(
        '⚠️  No tenants found. Create tenants first, then run this script again.',
      );
    } else {
      console.log(`\n🏢 Adding admin to ${allTenants.length} tenant(s)...`);

      for (const t of allTenants) {
        // Check if admin is already a member
        const existingMembership = await db
          .select()
          .from(userTenant)
          .where(
            eq(userTenant.userId, adminUser.id) &&
              eq(userTenant.tenantId, t.id),
          );

        if (existingMembership.length === 0) {
          await db.insert(userTenant).values({
            userId: adminUser.id,
            tenantId: t.id,
            role: 'admin',
          });
          console.log(`   ✅ Added to tenant: ${t.name}`);
        } else {
          console.log(`   ℹ️  Already member of tenant: ${t.name}`);
        }
      }
    }

    console.log('\n✨ Super admin setup complete!');
    console.log('\n📝 Login credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin123');
  } catch (error) {
    console.error('❌ Error creating super admin:', error);
    throw error;
  } finally {
    await client.end();
  }
}

createSuperAdmin();
