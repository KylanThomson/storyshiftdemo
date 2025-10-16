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

async function createDemoUser() {
  try {
    console.log('🔧 Creating demo user...');

    const demoEmail = 'demo@storyshift.ai';
    const demoPassword = 'BradDemo2025';

    // Check if demo user already exists
    const existingDemo = await db
      .select()
      .from(user)
      .where(eq(user.email, demoEmail));

    let demoUser: User;

    if (existingDemo.length > 0) {
      console.log('✅ Demo user already exists');
      demoUser = existingDemo[0];
    } else {
      // Create demo user
      const hashedPassword = generateHashedPassword(demoPassword);

      const [newDemo] = await db
        .insert(user)
        .values({
          email: demoEmail,
          password: hashedPassword,
          oauthProvider: 'credentials',
        })
        .returning();

      demoUser = newDemo;
      console.log('✅ Created demo user');
      console.log(`   Email: ${demoEmail}`);
      console.log(`   Password: ${demoPassword}`);
    }

    // Get all tenants
    const allTenants = await db.select().from(tenant);

    if (allTenants.length === 0) {
      console.log(
        '⚠️  No tenants found. Create tenants first, then run this script again.',
      );
    } else {
      console.log(`\n🏢 Adding demo user to ${allTenants.length} tenant(s)...`);

      for (const t of allTenants) {
        // Check if demo user is already a member
        const existingMembership = await db
          .select()
          .from(userTenant)
          .where(
            and(
              eq(userTenant.userId, demoUser.id),
              eq(userTenant.tenantId, t.id),
            ),
          );

        if (existingMembership.length === 0) {
          await db.insert(userTenant).values({
            userId: demoUser.id,
            tenantId: t.id,
            role: 'member',
          });
          console.log(`   ✅ Added to tenant: ${t.name}`);
        } else {
          console.log(`   ℹ️  Already member of tenant: ${t.name}`);
        }
      }
    }

    console.log('\n✨ Demo user setup complete!');
    console.log('\n📝 Login credentials:');
    console.log(`   Email: ${demoEmail}`);
    console.log(`   Password: ${demoPassword}`);
  } catch (error) {
    console.error('❌ Error creating demo user:', error);
    throw error;
  } finally {
    await client.end();
  }
}

createDemoUser();
