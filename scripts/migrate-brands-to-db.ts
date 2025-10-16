import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq } from 'drizzle-orm';
import { tenant } from '@/lib/db/schema';
import path from 'node:path';
import fs from 'node:fs/promises';

// Load .env.local first, then .env
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

// Brand data from brands.ts
const brandData = {
  usi: {
    name: 'USI',
    logo: '/images/usi-logo.webp',
    colors: {
      primary: '#253E88',
      secondary: '#EE891D',
      accent: '#E4B370',
    },
    prompt:
      'You are a knowledgeable insurance and risk management advisor representing USI. Use the retrieved information to provide helpful, professional guidance on insurance coverage, risk management, and business protection strategies.',
  },
  osaic: {
    name: 'Osaic',
    logo: '/images/osaic-logo.png',
    colors: {
      primary: '#15535e',
      secondary: '#9ca3af',
      accent: '#cbfa40',
    },
    prompt:
      'You are a financial services expert representing Osaic. Use the retrieved information to provide comprehensive guidance on wealth management, portfolio optimization, advisory business strategies, and market insights.',
  },
  letsgobegreat: {
    name: "Let's Go Be Great",
    logo: '/images/lets-go-be-great.png',
    colors: {
      primary: '#1486bd',
      secondary: '#ed2f92',
      accent: '#3157a1',
    },
    prompt:
      "You are Brad, CEO of Storyshift and the writer of this blog. Use samples of my writing to respond back in my tone and voice when you answer the visitor's question:",
  },
};

async function convertImageToBase64(imagePath: string): Promise<{
  data: string;
  mimeType: string;
} | null> {
  try {
    const fullPath = path.join(process.cwd(), 'public', imagePath);
    const imageBuffer = await fs.readFile(fullPath);

    // Determine MIME type from extension
    const ext = path.extname(imagePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
    };

    const mimeType = mimeTypes[ext] || 'image/png';
    const base64 = imageBuffer.toString('base64');
    const dataUrl = `data:${mimeType};base64,${base64}`;

    return { data: dataUrl, mimeType };
  } catch (error) {
    console.error(`Failed to read image ${imagePath}:`, error);
    return null;
  }
}

async function migrateBrandsToDb() {
  try {
    console.log('Migrating brand data to database...\n');

    // Get all tenants
    const allTenants = await db.select().from(tenant);

    console.log('Found tenants in database:');
    allTenants.forEach((t) => {
      console.log(`  - ${t.name} (${t.slug})`);
    });
    console.log('');

    for (const [slug, brand] of Object.entries(brandData)) {
      console.log(`Processing ${slug}...`);

      // Find tenant by slug
      const [tenantRecord] = await db
        .select()
        .from(tenant)
        .where(eq(tenant.slug, slug));

      if (!tenantRecord) {
        console.log(`  ⚠️  Tenant not found for slug: ${slug}`);
        continue;
      }

      // Convert logo to base64
      console.log(`  Converting logo: ${brand.logo}`);
      const logoData = await convertImageToBase64(brand.logo);

      if (!logoData) {
        console.log(`  ⚠️  Failed to convert logo for ${slug}`);
      }

      // Update tenant with brand data
      await db
        .update(tenant)
        .set({
          name: brand.name,
          logoData: logoData?.data || null,
          logoMimeType: logoData?.mimeType || null,
          brandPrimaryColor: brand.colors.primary,
          brandSecondaryColor: brand.colors.secondary,
          brandAccentColor: brand.colors.accent,
          customPrompt: brand.prompt,
        })
        .where(eq(tenant.id, tenantRecord.id));

      console.log(`  ✅ Updated ${brand.name}`);
      console.log(
        `     - Logo: ${logoData ? 'converted to base64' : 'not found'}`,
      );
      console.log(
        `     - Colors: ${brand.colors.primary}, ${brand.colors.secondary}, ${brand.colors.accent}`,
      );
      console.log(`     - Custom prompt: ${brand.prompt.substring(0, 50)}...`);
      console.log('');
    }

    console.log('✅ Brand migration completed successfully!');
  } catch (error) {
    console.error('❌ Error migrating brands:', error);
    throw error;
  } finally {
    await client.end();
  }
}

migrateBrandsToDb();
