import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { auth } from '@/app/(auth)/auth';
import { db } from '@/lib/db/queries';
import { tenant, userTenant, pendingInvite, user } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

// GET - Fetch team data for a tenant
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const tenantId = searchParams.get('tenantId');

    if (!tenantId) {
      return NextResponse.json(
        { error: 'Tenant ID is required' },
        { status: 400 },
      );
    }

    // Check if user is admin of this tenant
    const userTenantRecord = await db
      .select()
      .from(userTenant)
      .where(
        and(
          eq(userTenant.userId, session.user.id),
          eq(userTenant.tenantId, tenantId),
          eq(userTenant.role, 'admin'),
        ),
      )
      .limit(1);

    if (userTenantRecord.length === 0) {
      return NextResponse.json(
        { error: 'You do not have admin access to this tenant' },
        { status: 403 },
      );
    }

    // Get tenant info
    const tenantData = await db
      .select()
      .from(tenant)
      .where(eq(tenant.id, tenantId))
      .limit(1);

    if (tenantData.length === 0) {
      return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
    }

    const tenantInfo = tenantData[0];

    // Get all active users for this tenant
    const activeUsersData = await db
      .select({
        userId: userTenant.userId,
        email: user.email,
        role: userTenant.role,
      })
      .from(userTenant)
      .innerJoin(user, eq(userTenant.userId, user.id))
      .where(eq(userTenant.tenantId, tenantId));

    const activeUsers = activeUsersData.map(
      (u: {
        userId: string;
        email: string;
        role: string | null;
      }) => ({
        userId: u.userId,
        email: u.email,
        role: u.role || 'member',
        isActiveUser: u.userId === session.user.id,
      }),
    );

    // Get pending invites
    const pendingInvitesData = await db
      .select({
        email: pendingInvite.email,
        invitedAt: pendingInvite.invitedAt,
        invitedBy: user.email,
      })
      .from(pendingInvite)
      .innerJoin(user, eq(pendingInvite.invitedBy, user.id))
      .where(eq(pendingInvite.tenantId, tenantId));

    const pendingInvitesFormatted = pendingInvitesData.map(
      (invite: {
        email: string;
        invitedAt: Date;
        invitedBy: string;
      }) => ({
        email: invite.email,
        invitedAt: invite.invitedAt.toISOString(),
        invitedBy: invite.invitedBy,
      }),
    );

    // Calculate seats
    const seatsUsed = activeUsers.length + pendingInvitesFormatted.length;
    const maxSeats = tenantInfo.maxSeats
      ? Number.parseInt(tenantInfo.maxSeats)
      : null;
    const canInvite = maxSeats === null || seatsUsed < maxSeats;

    return NextResponse.json({
      tenant: {
        id: tenantInfo.id,
        name: tenantInfo.name,
        slug: tenantInfo.slug,
        isTeamPlan: tenantInfo.isTeamPlan || false,
        isEnterprisePlan: tenantInfo.isEnterprisePlan || false,
      },
      activeUsers,
      pendingInvites: pendingInvitesFormatted,
      seatsUsed,
      totalSeats: maxSeats,
      canInvite,
    });
  } catch (error) {
    console.error('Error fetching team data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch team data' },
      { status: 500 },
    );
  }
}

// POST - Invite user or revoke invite
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body: { tenantId?: string; email?: string; action?: string };
    try {
      const text = await request.text();
      if (!text) {
        return NextResponse.json(
          { error: 'Request body is required' },
          { status: 400 },
        );
      }
      body = JSON.parse(text);
    } catch (parseError) {
      console.error('Error parsing request body:', parseError);
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 },
      );
    }

    const { tenantId, email, action } = body;

    if (!tenantId || !email || !action) {
      return NextResponse.json(
        { error: 'Tenant ID, email, and action are required' },
        { status: 400 },
      );
    }

    // Check if user is admin of this tenant
    const userTenantRecord = await db
      .select()
      .from(userTenant)
      .where(
        and(
          eq(userTenant.userId, session.user.id),
          eq(userTenant.tenantId, tenantId),
          eq(userTenant.role, 'admin'),
        ),
      )
      .limit(1);

    if (userTenantRecord.length === 0) {
      return NextResponse.json(
        { error: 'You do not have admin access to this tenant' },
        { status: 403 },
      );
    }

    if (action === 'invite') {
      // Check if user already exists in tenant
      const existingUser = await db
        .select()
        .from(user)
        .where(eq(user.email, email))
        .limit(1);

      if (existingUser.length > 0) {
        const existingUserTenant = await db
          .select()
          .from(userTenant)
          .where(
            and(
              eq(userTenant.userId, existingUser[0].id),
              eq(userTenant.tenantId, tenantId),
            ),
          )
          .limit(1);

        if (existingUserTenant.length > 0) {
          return NextResponse.json(
            { error: 'User is already a member of this organization' },
            { status: 400 },
          );
        }
      }

      // Check if invite already exists
      const existingInvite = await db
        .select()
        .from(pendingInvite)
        .where(
          and(
            eq(pendingInvite.tenantId, tenantId),
            eq(pendingInvite.email, email),
          ),
        )
        .limit(1);

      if (existingInvite.length > 0) {
        return NextResponse.json(
          { error: 'An invitation has already been sent to this email' },
          { status: 400 },
        );
      }

      // Check seat limits
      const tenantData = await db
        .select()
        .from(tenant)
        .where(eq(tenant.id, tenantId))
        .limit(1);

      if (tenantData.length === 0) {
        return NextResponse.json(
          { error: 'Tenant not found' },
          { status: 404 },
        );
      }

      const tenantInfo = tenantData[0];
      const maxSeats = tenantInfo.maxSeats
        ? Number.parseInt(tenantInfo.maxSeats)
        : null;

      if (maxSeats !== null) {
        const activeUsersCount = await db
          .select()
          .from(userTenant)
          .where(eq(userTenant.tenantId, tenantId));

        const pendingInvitesCount = await db
          .select()
          .from(pendingInvite)
          .where(eq(pendingInvite.tenantId, tenantId));

        const seatsUsed = activeUsersCount.length + pendingInvitesCount.length;

        if (seatsUsed >= maxSeats) {
          return NextResponse.json(
            { error: 'All seats are currently in use' },
            { status: 400 },
          );
        }
      }

      // Create pending invite
      await db.insert(pendingInvite).values({
        tenantId,
        email,
        invitedBy: session.user.id,
      });

      // TODO: Send email notification (microservice to be added later)

      return NextResponse.json({
        message: 'User invited successfully',
      });
    } else if (action === 'revoke') {
      // Revoke invite
      await db
        .delete(pendingInvite)
        .where(
          and(
            eq(pendingInvite.tenantId, tenantId),
            eq(pendingInvite.email, email),
          ),
        );

      return NextResponse.json({
        message: 'Invite revoked successfully',
      });
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error processing team action:', error);
    return NextResponse.json(
      { error: 'Failed to process team action' },
      { status: 500 },
    );
  }
}

// DELETE - Remove user from tenant
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { tenantId, userId } = body;

    if (!tenantId || !userId) {
      return NextResponse.json(
        { error: 'Tenant ID and user ID are required' },
        { status: 400 },
      );
    }

    // Check if current user is admin of this tenant
    const adminRecord = await db
      .select()
      .from(userTenant)
      .where(
        and(
          eq(userTenant.userId, session.user.id),
          eq(userTenant.tenantId, tenantId),
          eq(userTenant.role, 'admin'),
        ),
      )
      .limit(1);

    if (adminRecord.length === 0) {
      return NextResponse.json(
        { error: 'You do not have admin access to this tenant' },
        { status: 403 },
      );
    }

    // Check if user to remove is admin
    const userToRemove = await db
      .select()
      .from(userTenant)
      .where(
        and(eq(userTenant.userId, userId), eq(userTenant.tenantId, tenantId)),
      )
      .limit(1);

    if (userToRemove.length === 0) {
      return NextResponse.json(
        { error: 'User is not a member of this tenant' },
        { status: 404 },
      );
    }

    if (userToRemove[0].role === 'admin') {
      return NextResponse.json(
        { error: 'Cannot remove admin users' },
        { status: 400 },
      );
    }

    // Remove user from tenant
    await db
      .delete(userTenant)
      .where(
        and(eq(userTenant.userId, userId), eq(userTenant.tenantId, tenantId)),
      );

    return NextResponse.json({
      message: 'User removed successfully',
    });
  } catch (error) {
    console.error('Error removing user:', error);
    return NextResponse.json(
      { error: 'Failed to remove user' },
      { status: 500 },
    );
  }
}
