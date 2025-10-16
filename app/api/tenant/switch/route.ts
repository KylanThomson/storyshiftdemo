import { auth } from '@/app/(auth)/auth';
import { getUserTenants } from '@/lib/db/queries';
import { ChatSDKError } from '@/lib/errors';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return new ChatSDKError('unauthorized:chat').toResponse();
    }

    const { tenantSlug } = await request.json();

    if (!tenantSlug) {
      return new ChatSDKError('bad_request:api').toResponse();
    }

    // Verify user has access to this tenant
    const userTenants = await getUserTenants(session.user.id);
    const targetTenant = userTenants.find((t) => t.tenantSlug === tenantSlug);

    if (!targetTenant) {
      return new ChatSDKError('forbidden:chat').toResponse();
    }

    // Store current tenant in a cookie so server components can access it
    (await cookies()).set('currentTenantSlug', tenantSlug, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });

    return Response.json({
      success: true,
      tenant: {
        id: targetTenant.tenantId,
        slug: targetTenant.tenantSlug,
        name: targetTenant.tenantName,
      },
    });
  } catch (error) {
    return new ChatSDKError('bad_request:api').toResponse();
  }
}
