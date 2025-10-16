import { auth } from '@/app/(auth)/auth';
import { redirect } from 'next/navigation';
import { getUserTenants } from '@/lib/db/queries';
import { OrgSettingsForm } from '@/components/org-settings-form';
import { cookies } from 'next/headers';

export default async function OrgSettingsPage() {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    redirect('/login');
  }

  // Get all tenants where user is admin
  const userTenants = await getUserTenants(session.user.id);
  const adminTenants = userTenants.filter((ut) => ut.role === 'admin');

  if (adminTenants.length === 0) {
    redirect('/?error=unauthorized');
  }

  // Get current tenant from brandId cookie (set by branding provider)
  const cookieStore = await cookies();
  const brandIdFromCookie = cookieStore.get('brandId')?.value;

  // Brand IDs match tenant slugs (e.g., 'usi', 'letsgobegreat', 'osaic')
  const currentTenantSlug =
    brandIdFromCookie ||
    session.user.activeTenantSlug ||
    adminTenants[0]?.tenantSlug;

  console.log('Current Tenant Slug:', currentTenantSlug);
  console.log('Brand ID from cookie:', brandIdFromCookie);
  console.log(
    'Admin Tenants:',
    adminTenants.map((t) => ({
      id: t.tenantId,
      slug: t.tenantSlug,
      name: t.tenantName,
    })),
  );

  // Find admin tenant by slug (which matches the brand selector)
  const currentAdminTenant = adminTenants.find(
    (t) => t.tenantSlug === currentTenantSlug,
  );

  console.log('Current Admin Tenant:', currentAdminTenant);

  // Use the current tenant if they're an admin, otherwise default to first admin tenant
  const currentTenantId = currentAdminTenant
    ? currentAdminTenant.tenantId
    : adminTenants[0]?.tenantId || '';

  console.log('Selected Tenant ID:', currentTenantId);

  // User can manage any tenant where they have admin role
  // The form will let them select which tenant to manage
  return (
    <div className="flex flex-col items-center justify-start min-h-screen pt-20 px-4">
      <div className="w-full max-w-2xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Organization Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage your organization's branding and configuration
          </p>
        </div>
        <OrgSettingsForm
          adminTenants={adminTenants}
          userId={session.user.id}
          currentTenantId={currentTenantId}
        />
      </div>
    </div>
  );
}
