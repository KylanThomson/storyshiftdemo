import { config } from 'dotenv';
import postgres from 'postgres';
import { resolve } from 'node:path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

async function syncUsersToWhereoware() {
  const mainDbUrl = process.env.POSTGRES_URL;
  const whereowareDbUrl = process.env.WHEREOWARE_DATABASE_URL_UNPOOLED;

  if (!mainDbUrl || !whereowareDbUrl) {
    console.error('Error: Database URLs not set');
    process.exit(1);
  }

  console.log('🔄 Syncing users to Whereoware database...\n');

  const mainDb = postgres(mainDbUrl);
  const whereowareDb = postgres(whereowareDbUrl);

  try {
    // Get all users from main database that have access to whereoware
    const users = await mainDb`
      SELECT u.id, u.email, u.password, u."oauthProvider", u."oauthId", 
             u."appMetadata", u."userMetadata", u."createdAt"
      FROM "User" u
      INNER JOIN "UserTenant" ut ON u.id = ut."userId"
      INNER JOIN "Tenant" t ON ut."tenantId" = t.id
      WHERE t.slug = 'whereoware'
    `;

    console.log(`Found ${users.length} users with access to whereoware\n`);

    for (const user of users) {
      // Check if user already exists in whereoware database
      const existing = await whereowareDb`
        SELECT id FROM "User" WHERE id = ${user.id}
      `;

      if (existing.length > 0) {
        console.log(`✓ User already exists: ${user.email}`);
      } else {
        // Insert user into whereoware database
        await whereowareDb`
          INSERT INTO "User" (
            id, 
            email, 
            password, 
            "oauthProvider", 
            "oauthId", 
            "appMetadata", 
            "userMetadata", 
            "createdAt"
          )
          VALUES (
            ${user.id},
            ${user.email},
            ${user.password},
            ${user.oauthProvider},
            ${user.oauthId},
            ${user.appMetadata},
            ${user.userMetadata},
            ${user.createdAt}
          )
        `;
        console.log(`✅ Added user: ${user.email}`);
      }
    }

    console.log('\n✨ User sync completed successfully!');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await mainDb.end();
    await whereowareDb.end();
  }
}

syncUsersToWhereoware();
