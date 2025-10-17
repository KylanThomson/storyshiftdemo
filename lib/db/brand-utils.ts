import { db } from '@/lib/db/queries';
import { tenant } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export type BrandId = string; // Now just a string alias for tenant slug

// UI sizing hints for logo placements (kept from original brands.ts)
export const UI_SIZES = {
  sidebar: 96,
  header: 40,
  default: 32,
} as const;

export const defaultBrandId: BrandId = 'letsgobegreat';

/**
 * Get brand/tenant information from database
 */
export async function getBrandBySlug(slug: string) {
  const [tenantRecord] = await db
    .select()
    .from(tenant)
    .where(eq(tenant.slug, slug));

  if (!tenantRecord) {
    return null;
  }

  return {
    id: tenantRecord.slug,
    name: tenantRecord.name,
    logo: tenantRecord.logoData || `/images/${tenantRecord.slug}-logo.png`, // Fallback to file path if no DB logo
    logoMimeType: tenantRecord.logoMimeType,
    colors: tenantRecord.brandPrimaryColor
      ? {
          primary: tenantRecord.brandPrimaryColor,
          secondary: tenantRecord.brandSecondaryColor || '#9ca3af',
          accent: tenantRecord.brandAccentColor || '#cbfa40',
        }
      : null,
    customPrompt: tenantRecord.customPrompt,
  };
}

/**
 * Get all brands/tenants from database
 */
export async function getAllBrands() {
  const tenants = await db.select().from(tenant);

  return tenants.map((t: typeof tenant.$inferSelect) => ({
    id: t.slug,
    name: t.name,
    logo: t.logoData || `/images/${t.slug}-logo.png`,
    logoMimeType: t.logoMimeType,
    colors: t.brandPrimaryColor
      ? {
          primary: t.brandPrimaryColor,
          secondary: t.brandSecondaryColor || '#9ca3af',
          accent: t.brandAccentColor || '#cbfa40',
        }
      : null,
    customPrompt: t.customPrompt,
  }));
}
