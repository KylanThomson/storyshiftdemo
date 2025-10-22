import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { eq } from 'drizzle-orm';
import { tenant } from '@/lib/db/schema';
import { BRANDS } from '@/lib/brands';
import path from 'node:path';
import fs from 'node:fs';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });

async function setAsntBranding() {
  if (!process.env.POSTGRES_URL) {
    console.error('Error: POSTGRES_URL not found in environment');
    process.exit(1);
  }

  console.log('Setting ASNT branding (colors and logo) from brands.ts...');

  const client = postgres(process.env.POSTGRES_URL);
  const db = drizzle(client);

  try {
    const asntBrand = BRANDS.asnt;

    // Read logo file and convert to base64
    const logoPath = path.resolve(
      process.cwd(),
      'public',
      asntBrand.logo.replace(/^\//, ''),
    );
    let logoData: string | null = null;
    let logoMimeType: string | null = null;

    if (fs.existsSync(logoPath)) {
      const logoBuffer = fs.readFileSync(logoPath);
      const base64Data = logoBuffer.toString('base64');

      // Determine mime type from extension
      const ext = path.extname(logoPath).toLowerCase();
      if (ext === '.png') logoMimeType = 'image/png';
      else if (ext === '.jpg' || ext === '.jpeg') logoMimeType = 'image/jpeg';
      else if (ext === '.svg') logoMimeType = 'image/svg+xml';
      else if (ext === '.webp') logoMimeType = 'image/webp';

      // Store as data URL format
      logoData = `data:${logoMimeType};base64,${base64Data}`;

      console.log('✅ Logo file found and encoded as data URL');
    } else {
      console.warn(`⚠️  Logo file not found at: ${logoPath}`);
    }

    console.log('\nBranding to set:');
    console.log('Colors:');
    console.log('  Primary:', asntBrand.colors?.primary);
    console.log('  Secondary:', asntBrand.colors?.secondary);
    console.log('  Accent:', asntBrand.colors?.accent);
    console.log(
      'Logo:',
      logoData ? `${logoMimeType} (${logoData.length} bytes)` : 'Not found',
    );

    // Update tenant branding
    await db
      .update(tenant)
      .set({
        brandPrimaryColor: asntBrand.colors?.primary || null,
        brandSecondaryColor: asntBrand.colors?.secondary || null,
        brandAccentColor: asntBrand.colors?.accent || null,
        logoData: logoData,
        logoMimeType: logoMimeType,
      })
      .where(eq(tenant.slug, 'asnt'));

    console.log('\n✅ Successfully updated ASNT branding!');

    // Verify the update
    const [result] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.slug, 'asnt'));

    console.log('\nVerified branding:');
    console.log('  Primary color:', result.brandPrimaryColor);
    console.log('  Secondary color:', result.brandSecondaryColor);
    console.log('  Accent color:', result.brandAccentColor);
    console.log('  Has logo:', !!result.logoData);
    console.log('  Logo mime type:', result.logoMimeType);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setAsntBranding();
