import { auth } from '@/app/(auth)/auth';
import { getUser, updateUser } from '@/lib/db/queries';
import { comparePasswords, generateHashedPassword } from '@/lib/db/utils';
import { NextResponse } from 'next/server';

export async function PATCH(request: Request) {
  try {
    const session = await auth();

    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { email, currentPassword, newPassword } = body;

    // Get current user from database
    const [currentUser] = await getUser(session.user.email!);

    if (!currentUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Prepare update data
    const updates: {
      email?: string;
      password?: string;
    } = {};

    // Update email if changed
    if (email && email !== currentUser.email) {
      // Check if new email is already taken
      const [existingUser] = await getUser(email);
      if (existingUser && existingUser.id !== currentUser.id) {
        return NextResponse.json(
          { error: 'Email/username already in use' },
          { status: 400 },
        );
      }
      updates.email = email;
    }

    // Update password if provided
    if (newPassword && currentPassword) {
      // Verify current password
      if (!currentUser.password) {
        return NextResponse.json(
          { error: 'Cannot change password for OAuth users' },
          { status: 400 },
        );
      }

      const isValidPassword = await comparePasswords(
        currentPassword,
        currentUser.password,
      );

      if (!isValidPassword) {
        return NextResponse.json(
          { error: 'Current password is incorrect' },
          { status: 400 },
        );
      }

      updates.password = generateHashedPassword(newPassword);
    }

    // Only update if there are changes
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { message: 'No changes to update' },
        { status: 200 },
      );
    }

    // Update user in database
    await updateUser(currentUser.id, updates);

    return NextResponse.json(
      { message: 'Settings updated successfully' },
      { status: 200 },
    );
  } catch (error) {
    console.error('Settings update error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
