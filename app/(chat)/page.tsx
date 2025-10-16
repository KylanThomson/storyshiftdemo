import { Chat } from '@/components/chat';
import { generateUUID } from '@/lib/utils';
import { DataStreamHandler } from '@/components/data-stream-handler';
import { auth } from '../(auth)/auth';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getUserRoleForTenant } from '@/lib/db/queries';

export default async function Page() {
  const session = await auth();

  if (!session) {
    redirect('/api/auth/guest');
  }

  const id = generateUUID();

  // Check if user is admin of ANY tenant
  let isOrgAdmin = false;
  if (session.user?.id) {
    const { getUserTenants } = await import('@/lib/db/queries');
    const userTenants = await getUserTenants(session.user.id);
    isOrgAdmin = userTenants.some((ut) => ut.role === 'admin');
  }

  return (
    <>
      <Chat
        key={id}
        id={id}
        initialMessages={[]}
        initialVisibilityType="private"
        isReadonly={false}
        session={session}
        autoResume={true}
        isOrgAdmin={isOrgAdmin}
      />
      <DataStreamHandler />
    </>
  );
}
