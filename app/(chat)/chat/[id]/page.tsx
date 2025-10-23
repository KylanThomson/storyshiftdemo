import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';

import { auth } from '@/app/(auth)/auth';
import { Chat } from '@/components/chat';
import { getChatById, getMessagesByChatId } from '@/lib/db/queries';
import { DataStreamHandler } from '@/components/data-stream-handler';
import { DEFAULT_CHAT_MODEL } from '@/lib/ai/models';
import { convertToUIMessages } from '@/lib/utils';

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const { id } = params;

  // Read tenant context from cookies
  const cookieStore = await cookies();
  const tenantSlug =
    cookieStore.get('currentTenantSlug')?.value ||
    cookieStore.get('brandId')?.value;

  const chat = await getChatById({ id, tenantSlug });

  if (!chat) {
    notFound();
  }

  const session = await auth();

  if (!session) {
    redirect('/login');
  }

  // Check if user is admin of ANY tenant
  let isOrgAdmin = false;
  if (session?.user?.id) {
    const { getUserTenants } = await import('@/lib/db/queries');
    const userTenants = await getUserTenants(session.user.id);
    isOrgAdmin = userTenants.some((ut) => ut.role === 'admin');
  }

  if (chat.visibility === 'private') {
    if (!session.user) {
      return notFound();
    }

    if (session.user.id !== chat.userId) {
      return notFound();
    }
  }

  const messagesFromDb = await getMessagesByChatId({
    id,
    tenantSlug,
  });

  const uiMessages = convertToUIMessages(messagesFromDb);

  const chatModelFromCookie = cookieStore.get('chat-model');

  if (!chatModelFromCookie) {
    return (
      <>
        <Chat
          id={chat.id}
          initialMessages={uiMessages}
          initialVisibilityType={chat.visibility}
          isReadonly={session?.user?.id !== chat.userId}
          session={session}
          autoResume={true}
          isOrgAdmin={isOrgAdmin}
        />
        <DataStreamHandler />
      </>
    );
  }

  return (
    <>
      <Chat
        id={chat.id}
        initialMessages={uiMessages}
        initialVisibilityType={chat.visibility}
        isReadonly={session?.user?.id !== chat.userId}
        session={session}
        autoResume={true}
        isOrgAdmin={isOrgAdmin}
      />
      <DataStreamHandler />
    </>
  );
}
