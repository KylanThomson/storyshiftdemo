import { auth } from '@/app/(auth)/auth';
import { getUserTenants } from '@/lib/db/queries';
import { ChatSDKError } from '@/lib/errors';

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return new ChatSDKError('unauthorized:chat').toResponse();
    }

    const userTenants = await getUserTenants(session.user.id);

    return Response.json({
      tenants: userTenants.map((t) => ({
        id: t.tenantId,
        slug: t.tenantSlug,
        name: t.tenantName,
        role: t.role,
        logoData: t.logoData,
        brandPrimaryColor: t.brandPrimaryColor,
        brandSecondaryColor: t.brandSecondaryColor,
        brandAccentColor: t.brandAccentColor,
      })),
    });
  } catch (error) {
    console.error('Error fetching user tenants:', error);
    return new ChatSDKError('bad_request:api').toResponse();
  }
}
