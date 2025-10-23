import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { tenant } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// Load environment variables
config({ path: '.env.local' });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function convertImageToBase64(imagePath: string): Promise<string | null> {
  try {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');

    const fullPath = path.join(process.cwd(), 'public', imagePath);
    const imageBuffer = await fs.readFile(fullPath);

    const ext = path.extname(imagePath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
    };

    const mimeType = mimeTypes[ext] || 'image/png';
    const base64 = imageBuffer.toString('base64');
    const dataUrl = `data:${mimeType};base64,${base64}`;

    return dataUrl;
  } catch (error) {
    console.error(`Failed to read image ${imagePath}:`, error);
    return null;
  }
}

async function setASNTBranding() {
  try {
    console.log('Setting ASNT branding (colors and logo)...\n');

    const brandConfig = {
      name: 'ASNT',
      logo: '/images/asnt-logo.png',
      colors: {
        primary: '#00adee',
        secondary: '#00324e',
        accent: '#faa72d',
      },
      prompt:
        'You are a dedicated professional representing ASNT, the premier professional society for nondestructive testing professionals.',
    };

    const [asntTenant] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.slug, 'asnt'));

    if (!asntTenant) {
      console.error('ASNT tenant not found in database!');
      process.exit(1);
    }

    console.log('Found ASNT tenant:');
    console.log(`  ID: ${asntTenant.id}`);
    console.log(`  Name: ${asntTenant.name}`);
    console.log(`  Slug: ${asntTenant.slug}`);

    const logoData = await convertImageToBase64(brandConfig.logo);

    if (!logoData) {
      console.error('Failed to convert ASNT logo to base64');
      process.exit(1);
    }

    console.log('Logo converted successfully');

    const [updatedTenant] = await db
      .update(tenant)
      .set({
        name: brandConfig.name,
        logoData: logoData,
        logoMimeType: 'image/png',
        brandPrimaryColor: brandConfig.colors.primary,
        brandSecondaryColor: brandConfig.colors.secondary,
        brandAccentColor: brandConfig.colors.accent,
        customPrompt: brandConfig.prompt,
      })
      .where(eq(tenant.slug, 'asnt'))
      .returning();

    console.log('\n✅ Successfully updated ASNT tenant branding!');
    console.log(`   Tenant ID: ${updatedTenant.id}`);
    console.log(`   Updated name: ${updatedTenant.name}`);
    console.log(`   Logo set: ${updatedTenant.logoData ? 'Yes' : 'No'}`);
    console.log(`   Brand colors:`);
    console.log(`     Primary: ${updatedTenant.brandPrimaryColor}`);
    console.log(`     Secondary: ${updatedTenant.brandSecondaryColor}`);
    console.log(`     Accent: ${updatedTenant.brandAccentColor}`);
  } catch (error) {
    console.error('❌ Error setting ASNT logo and colors:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setASNTBranding();
