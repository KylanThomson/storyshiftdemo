import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { tenant } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import path from 'node:path';
import fs from 'node:fs/promises';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

if (!process.env.POSTGRES_URL) {
  throw new Error('POSTGRES_URL environment variable is not set');
}

const client = postgres(process.env.POSTGRES_URL);
const db = drizzle(client);

async function convertImageToBase64(imagePath: string): Promise<string | null> {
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

async function setWhereowareTenantBranding() {
  try {
    console.log('Setting Whereoware tenant branding colors and logo...\n');

    // Original Whereoware brand configuration from the old brands.ts
    const brandConfig = {
      name: 'Whereoware',
      logo: '/images/whereoware-logo.svg',
      colors: {
        primary: '#34bddd',
        secondary: '#092f4e',
        accent: '#dc137d',
      },
      prompt:
        "You are a digital experience consultant representing Whereoware, the outcomes-driven digital consultancy. Use the retrieved information to provide expert guidance on digital strategy, marketing activation, UX design, digital platforms, and data analytics. Focus on delivering actionable insights that drive growth, satisfaction, loyalty, and revenue. Ground your responses in Whereoware's proven approach: outcome-focused strategies, composable solutions, and data-driven execution.",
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

    // Convert logo to base64
    console.log(`\nConverting logo: ${brandConfig.logo}`);
    const logoData = await convertImageToBase64(brandConfig.logo);

    if (!logoData) {
      console.error('Failed to convert Whereoware logo to base64');
      process.exit(1);
    }

    console.log('Logo converted successfully');

    // Update tenant with brand data
    const [updatedTenant] = await db
      .update(tenant)
      .set({
        name: brandConfig.name,
        logoData: logoData,
        logoMimeType: 'image/svg+xml',
        brandPrimaryColor: brandConfig.colors.primary,
        brandSecondaryColor: brandConfig.colors.secondary,
        brandAccentColor: brandConfig.colors.accent,
        customPrompt: brandConfig.prompt,
      })
      .where(eq(tenant.slug, 'whereoware'))
      .returning();

    console.log('\n✅ Successfully updated Whereoware tenant branding!');
    console.log(`   Tenant ID: ${updatedTenant.id}`);
    console.log(`   Updated name: ${updatedTenant.name}`);
    console.log(`   Logo set: ${updatedTenant.logoData ? 'Yes' : 'No'}`);
    console.log(`   Brand colors:`);
    console.log(`     Primary: ${updatedTenant.brandPrimaryColor}`);
    console.log(`     Secondary: ${updatedTenant.brandSecondaryColor}`);
    console.log(`     Accent: ${updatedTenant.brandAccentColor}`);
  } catch (error) {
    console.error('❌ Error setting Whereoware logo and colors:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setWhereowareTenantBranding();
