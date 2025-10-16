# Organization Admin Implementation

## Overview

This document describes the implementation of organization admin functionality, allowing designated users to manage their organization's branding and settings.

## Database Changes

### 1. User Schema - Added `isOrgAdmin` field

- **Field**: `isOrgAdmin` (boolean, default: false)
- **Purpose**: Identifies users who can manage organization settings
- **Migration**: `lib/db/migrations/0009_add_is_org_admin.sql`

### 2. Tenant Schema - Added Organization Branding Fields

- **Fields Added**:
  - `logoData` (text, nullable) - Base64-encoded logo image
  - `logoMimeType` (varchar(50), nullable) - MIME type of logo (e.g., 'image/png')
  - `brandPrimaryColor` (varchar(7), nullable) - Primary brand color (hex)
  - `brandSecondaryColor` (varchar(7), nullable) - Secondary brand color (hex)
  - `brandAccentColor` (varchar(7), nullable) - Accent brand color (hex)
  - `customPrompt` (text, nullable) - Custom AI prompt for the organization
- **Migration**: `lib/db/migrations/0010_add_org_branding_to_tenant.sql`

## New Features

### 1. Organization Settings Page

- **Location**: `app/(chat)/org-settings/page.tsx`
- **Access**: Only visible to users with `isOrgAdmin = true`
- **Features**:
  - Update organization name
  - Upload and update organization logo
  - Set brand colors (primary, secondary, accent)
  - Configure custom AI prompt

### 2. Organization Settings Form Component

- **Location**: `components/org-settings-form.tsx`
- **Features**:
  - File upload for logo (converts to base64)
  - Color pickers for brand colors
  - Text area for custom prompt
  - Real-time validation
  - Success/error feedback

### 3. API Endpoints

#### Update Tenant Settings

- **Endpoint**: `POST /api/tenant/settings`
- **Purpose**: Update organization branding and settings
- **Authorization**: Requires `isOrgAdmin = true`
- **Payload**:
  ```typescript
  {
    name?: string;
    logoData?: string;
    logoMimeType?: string;
    brandPrimaryColor?: string;
    brandSecondaryColor?: string;
    brandAccentColor?: string;
    customPrompt?: string;
  }
  ```

### 4. User Menu Integration

- **Component**: `components/user-menu-items.tsx`
- **Change**: Added conditional "Organization Settings" menu item
- **Visibility**: Only shown when `session.user.appMetadata?.isOrgAdmin === true`

## Data Migration

### Brand Data Migration

- **Script**: `scripts/migrate-brands-to-db.ts`
- **Purpose**: Migrate hardcoded brand data to database
- **Features**:
  - Converts logo files to base64
  - Populates brand colors
  - Sets custom prompts
  - Updates existing tenant records

### Brand Utilities

- **File**: `lib/db/brand-utils.ts`
- **Purpose**: Helper functions to retrieve brand/tenant data from database
- **Functions**:
  - `getBrandBySlug(slug: string)` - Get single brand/tenant
  - `getAllBrands()` - Get all brands/tenants
  - `UI_SIZES` - Logo size constants
  - `defaultBrandId` - Default brand identifier

## Admin Management Scripts

### Set Organization Admins

- **Script**: `scripts/set-org-admins.ts`
- **Purpose**: Set or remove org admin status for users
- **Usage**:
  ```bash
  npx tsx scripts/set-org-admins.ts <email> [true|false]
  ```

### Check Admin Status

- **Script**: `scripts/check-user-admin-status.ts`
- **Purpose**: Check if a user has org admin privileges
- **Usage**:
  ```bash
  npx tsx scripts/check-user-admin-status.ts <email>
  ```

## Security Considerations

1. **Authorization**: All org settings endpoints verify `isOrgAdmin` status
2. **Tenant Isolation**: Users can only update their own tenant's settings
3. **File Upload**: Logo files are validated and converted to base64
4. **SQL Injection**: All queries use parameterized statements via Drizzle ORM

## Usage Instructions

### For Administrators

1. **Grant Org Admin Access**:

   ```bash
   npx tsx scripts/set-org-admins.ts user@example.com true
   ```

2. **Access Organization Settings**:

   - Log in as an org admin user
   - Click profile menu
   - Select "Organization Settings"

3. **Update Branding**:
   - Upload logo (PNG, JPG, GIF supported)
   - Set brand colors using color pickers
   - Configure custom AI prompt
   - Click "Save Changes"

### For Developers

1. **Check Admin Status**:

   ```bash
   npx tsx scripts/check-user-admin-status.ts user@example.com
   ```

2. **Query Brand Data**:

   ```typescript
   import { getBrandBySlug } from "@/lib/db/brand-utils";

   const brand = await getBrandBySlug("myorg");
   ```

3. **Update Tenant Settings Programmatically**:

   ```typescript
   import { updateTenantSettings } from "@/lib/db/queries";

   await updateTenantSettings({
     tenantId: "tenant-id",
     settings: {
       brandPrimaryColor: "#FF0000",
       customPrompt: "Custom AI instructions...",
     },
   });
   ```

## Future Enhancements

- [ ] Logo preview before upload
- [ ] Support for multiple logo sizes
- [ ] Advanced color theme builder
- [ ] Template library for custom prompts
- [ ] Audit log for settings changes
- [ ] Bulk admin management interface

## Files Modified

### New Files

- `lib/db/migrations/0009_add_is_org_admin.sql`
- `lib/db/migrations/0010_add_org_branding_to_tenant.sql`
- `app/(chat)/org-settings/page.tsx`
- `components/org-settings-form.tsx`
- `app/api/tenant/settings/route.ts`
- `components/user-menu-items.tsx`
- `scripts/set-org-admins.ts`
- `scripts/check-user-admin-status.ts`
- `scripts/migrate-brands-to-db.ts`
- `lib/db/brand-utils.ts`
- `ORG_ADMIN_IMPLEMENTATION.md` (this file)

### Modified Files

- `lib/db/schema.ts` - Added isOrgAdmin and branding fields
- `lib/db/queries.ts` - Added updateTenantSettings, exported db
- `components/user-profile-menu.tsx` - Integrated user-menu-items
- `components/sidebar-user-nav.tsx` - Integrated user-menu-items

## Testing

Run the development server and test the following:

1. Grant admin access to a test user
2. Log in and navigate to Organization Settings
3. Update organization name
4. Upload a logo
5. Set brand colors
6. Configure custom prompt
7. Verify changes persist after page reload
8. Test with non-admin user (should not see menu item)

## Rollback Instructions

If needed, rollback the migrations:

```bash
# Rollback org branding migration
psql $POSTGRES_URL -c "ALTER TABLE Tenant DROP COLUMN IF EXISTS logoData, DROP COLUMN IF EXISTS logoMimeType, DROP COLUMN IF EXISTS brandPrimaryColor, DROP COLUMN IF EXISTS brandSecondaryColor, DROP COLUMN IF EXISTS brandAccentColor, DROP COLUMN IF EXISTS customPrompt;"

# Rollback isOrgAdmin migration
psql $POSTGRES_URL -c "ALTER TABLE User DROP COLUMN IF EXISTS isOrgAdmin;"
```
