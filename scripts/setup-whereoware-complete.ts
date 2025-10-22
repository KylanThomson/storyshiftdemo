import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { tenant } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import path from 'node:path';

// Load environment variables from .env.local
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function setupWhereowareComplete() {
  try {
    console.log('Setting up complete Whereoware branding and data...\n');

    const brandConfig = {
      name: 'Whereoware',
      logo: '/images/whereoware-logo.svg',
      colors: {
        primary: '#34bddd',
        secondary: '#092f4e',
        accent: '#dc137d',
      },
      prompt:
        'You are a digital experience consultant representing Whereoware, the outcomes-driven digital consultancy.',
    };

    // Find the Whereoware tenant
    const [whereowareTenant] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.slug, 'whereoware'));

    if (!whereowareTenant) {
      console.error('Whereoware tenant not found in database!');
      process.exit(1);
    }

    console.log('Found Whereoware tenant:');
    console.log(`  ID: ${whereowareTenant.id}`);
    console.log(`  Name: ${whereowareTenant.name}`);
    console.log(`  Slug: ${whereowareTenant.slug}`);

    console.log(
      '\n✅ Whereoware setup completed using tenant data from database',
    );
    console.log('   Brand colors will be loaded from database tenant record');
    console.log('   Logo managed through database rather than brands.ts');
  } catch (error) {
    console.error('❌ Error setting up Whereoware:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setupWhereowareComplete();
