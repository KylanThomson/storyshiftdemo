import { auth } from '@/app/(auth)/auth';
import { NextResponse } from 'next/server';
import {
  getUserRoleForTenant,
  getTenantById,
  updateTenantSettings,
  getOrgSettings,
  updateOrgSettings,
} from '@/lib/db/queries';
import { getUserTenants } from '@/lib/db/queries';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes
const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
];

export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get tenant ID from query params
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');

    if (!tenantId) {
      return NextResponse.json(
        { error: 'Tenant ID is required' },
        { status: 400 },
      );
    }

    // Verify user is admin of this specific tenant
    const userRole = await getUserRoleForTenant({
      userId: session.user.id,
      tenantId,
    });

    if (userRole !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required for this organization' },
        { status: 403 },
      );
    }

    // Get tenant settings
    const tenant = await getTenantById({ id: tenantId });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Get org settings from tenant database
    const orgSettings = await getOrgSettings({ tenantSlug: tenant.slug });

    return NextResponse.json({ tenant, orgSettings }, { status: 200 });
  } catch (error) {
    console.error('Get org settings error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth();

    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get tenant ID from query params
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');

    if (!tenantId) {
      return NextResponse.json(
        { error: 'Tenant ID is required' },
        { status: 400 },
      );
    }

    // Verify user is admin of this specific tenant
    const userRole = await getUserRoleForTenant({
      userId: session.user.id,
      tenantId,
    });

    if (userRole !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required for this organization' },
        { status: 403 },
      );
    }

    const body = await request.json();
    const {
      name,
      logoData,
      logoMimeType,
      brandPrimaryColor,
      brandSecondaryColor,
      brandAccentColor,
      customPrompt,
      suggestedActions,
    } = body;

    // Validate logo if provided
    if (logoData && logoMimeType) {
      // Validate MIME type
      if (!ALLOWED_IMAGE_TYPES.includes(logoMimeType)) {
        return NextResponse.json(
          { error: 'Invalid image type. Allowed types: PNG, JPEG, GIF, WebP' },
          { status: 400 },
        );
      }

      // Validate size (base64 string size / 1.37 ≈ original file size)
      const base64Data = logoData.split(',')[1];
      const estimatedSize = (base64Data.length * 3) / 4;
      if (estimatedSize > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: 'Image file size must be less than 5MB' },
          { status: 400 },
        );
      }
    }

    // Validate hex colors if provided
    const hexRegex = /^#[0-9A-F]{6}$/i;
    if (brandPrimaryColor && !hexRegex.test(brandPrimaryColor)) {
      return NextResponse.json(
        { error: 'Invalid primary color format. Must be hex (e.g., #1486bd)' },
        { status: 400 },
      );
    }
    if (brandSecondaryColor && !hexRegex.test(brandSecondaryColor)) {
      return NextResponse.json(
        {
          error: 'Invalid secondary color format. Must be hex (e.g., #ed2f92)',
        },
        { status: 400 },
      );
    }
    if (brandAccentColor && !hexRegex.test(brandAccentColor)) {
      return NextResponse.json(
        { error: 'Invalid accent color format. Must be hex (e.g., #3157a1)' },
        { status: 400 },
      );
    }

    // Get tenant to get slug for tenant database operations
    const tenant = await getTenantById({ id: tenantId });
    if (!tenant) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    // Prepare update object for main tenant table (logo and colors only)
    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (logoData !== undefined) updates.logoData = logoData;
    if (logoMimeType !== undefined) updates.logoMimeType = logoMimeType;
    if (brandPrimaryColor !== undefined)
      updates.brandPrimaryColor = brandPrimaryColor;
    if (brandSecondaryColor !== undefined)
      updates.brandSecondaryColor = brandSecondaryColor;
    if (brandAccentColor !== undefined)
      updates.brandAccentColor = brandAccentColor;

    // Update tenant settings in main database
    const updatedTenant = await updateTenantSettings({
      tenantId,
      settings: updates,
    });

    // Update org settings in tenant database (customPrompt and suggestedActions)
    if (customPrompt !== undefined || suggestedActions !== undefined) {
      const orgUpdates: any = {};
      if (customPrompt !== undefined) orgUpdates.customPrompt = customPrompt;
      if (suggestedActions !== undefined)
        orgUpdates.suggestedActions = suggestedActions;

      await updateOrgSettings({
        tenantSlug: tenant.slug,
        settings: orgUpdates,
      });
    }

    return NextResponse.json(
      { message: 'Organization settings updated successfully', updatedTenant },
      { status: 200 },
    );
  } catch (error) {
    console.error('Update org settings error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
