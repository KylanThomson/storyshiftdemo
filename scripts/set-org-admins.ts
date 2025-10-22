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

async function setOrgAdmins() {
  try {
    console.log('Setting organization admins...\n');

    // List all users first to see what exists
    const allUsers = await db.select().from(user);
    console.log('Available users in database:');
    allUsers.forEach((u) => {
      console.log(`   - ${u.email} (${u.id})`);
    });
    console.log('');

    // Find the users (checking variations)
    const demoEmails = ['demo@storyshift', 'demo@storyshift.ai'];
    const adminEmails = ['admin@storyshift', 'admin@storyshift.ai'];

    let demoUser = null;
    let adminUser = null;

    for (const email of demoEmails) {
      const [foundUser] = await db
        .select()
        .from(user)
        .where(eq(user.email, email));
      if (foundUser) {
        demoUser = foundUser;
        break;
      }
    }

    for (const email of adminEmails) {
      const [foundUser] = await db
        .select()
        .from(user)
        .where(eq(user.email, email));
      if (foundUser) {
        adminUser = foundUser;
        break;
      }
    }

    if (!demoUser) {
      console.error(
        '❌ Demo user not found (tried: demo@storyshift, demo@storyshift.ai)',
      );
    }

    if (!adminUser) {
      console.error(
        '❌ Admin user not found (tried: admin@storyshift, admin@storyshift.ai)',
      );
    }

    if (!demoUser && !adminUser) {
      console.error('\n❌ No users found to set as org admins');
      return;
    }

    console.log('✅ Found users to update:');
    if (demoUser) console.log(`   - ${demoUser.email} (${demoUser.id})`);
    if (adminUser) console.log(`   - ${adminUser.email} (${adminUser.id})`);
    console.log('');

    // Find the tenants - check all three requested tenants
    const allTenants = await db.select().from(tenant);

    console.log('All available tenants:');
    allTenants.forEach((t) => {
      console.log(`   - ${t.name} (${t.slug})`);
    });
    console.log('');

    const requestedSlugs = [
      'usi',
      'storyshift',
      'letsgobegreat',
      'osaic',
      'asnt',
      'whereoware',
    ];
    const tenants = allTenants.filter((t) =>
      requestedSlugs.includes(t.slug.toLowerCase()),
    );

    console.log('✅ Found tenants:');
    tenants.forEach((t) => {
      console.log(`   - ${t.name} (${t.slug})`);
    });
    console.log('');

    // Update or insert UserTenant records for demo user
    if (demoUser) {
      console.log(`Updating ${demoUser.email} to admin role...`);
      for (const t of tenants) {
        const [existing] = await db
          .select()
          .from(userTenant)
          .where(
            and(
              eq(userTenant.userId, demoUser.id),
              eq(userTenant.tenantId, t.id),
            ),
          );

        if (existing) {
          // Update existing record
          await db
            .update(userTenant)
            .set({ role: 'admin' })
            .where(
              and(
                eq(userTenant.userId, demoUser.id),
                eq(userTenant.tenantId, t.id),
              ),
            );
          console.log(`   ✅ Updated ${t.name} (${t.slug}) to admin`);
        } else {
          // Insert new record
          await db.insert(userTenant).values({
            userId: demoUser.id,
            tenantId: t.id,
            role: 'admin',
          });
          console.log(`   ✅ Added ${t.name} (${t.slug}) as admin`);
        }
      }
    }

    console.log('');

    // Update or insert UserTenant records for admin user
    if (adminUser) {
      console.log(`Updating ${adminUser.email} to admin role...`);
      for (const t of tenants) {
        const [existing] = await db
          .select()
          .from(userTenant)
          .where(
            and(
              eq(userTenant.userId, adminUser.id),
              eq(userTenant.tenantId, t.id),
            ),
          );

        if (existing) {
          // Update existing record
          await db
            .update(userTenant)
            .set({ role: 'admin' })
            .where(
              and(
                eq(userTenant.userId, adminUser.id),
                eq(userTenant.tenantId, t.id),
              ),
            );
          console.log(`   ✅ Updated ${t.name} (${t.slug}) to admin`);
        } else {
          // Insert new record
          await db.insert(userTenant).values({
            userId: adminUser.id,
            tenantId: t.id,
            role: 'admin',
          });
          console.log(`   ✅ Added ${t.name} (${t.slug}) as admin`);
        }
      }
    }

    console.log('\n✅ Successfully set organization admins!');
  } catch (error) {
    console.error('❌ Error setting organization admins:', error);
    throw error;
  } finally {
    await client.end();
  }
}

setOrgAdmins();
