import { auth } from '@/app/(auth)/auth';
import { ChatSDKError } from '@/lib/errors';
import { getChatById, getVotesByChatId, voteMessage } from '@/lib/db/queries';
import { z } from 'zod';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const chatId = searchParams.get('chatId');

  if (!chatId) {
    return new ChatSDKError('bad_request:api', 'Missing chatId in query').toResponse();
  }

  const session = await auth();
  if (!session?.user) {
    return new ChatSDKError('unauthorized:chat').toResponse();
  }

  const chat = await getChatById({ id: chatId });
  if (!chat) {
    // Return empty votes array to avoid 404 during initial chat creation race conditions
    return Response.json([], { status: 200 });
  }

  // Only the owner can view votes for private chats
  if (chat.visibility === 'private' && chat.userId !== session.user.id) {
    return new ChatSDKError('forbidden:chat').toResponse();
  }

  const votes = await getVotesByChatId({ id: chatId });
  return Response.json(votes, { status: 200 });
}

const patchSchema = z.object({
  chatId: z.string().uuid(),
  messageId: z.string().uuid(),
  type: z.enum(['up', 'down']),
});

export async function PATCH(request: Request) {
  let body: z.infer<typeof patchSchema>;
  try {
    const json = await request.json();
    body = patchSchema.parse(json);
  } catch (error: any) {
    const cause =
      error?.issues ? JSON.stringify(error.issues) : 'Invalid request body';
    return new ChatSDKError('bad_request:api', cause).toResponse();
  }

  const session = await auth();
  if (!session?.user) {
    return new ChatSDKError('unauthorized:chat').toResponse();
  }

  const chat = await getChatById({ id: body.chatId });
  if (!chat) {
    return new ChatSDKError('not_found:chat').toResponse();
  }
  if (chat.userId !== session.user.id) {
    return new ChatSDKError('forbidden:chat').toResponse();
  }

  await voteMessage({
    chatId: body.chatId,
    messageId: body.messageId,
    type: body.type,
  });

  return Response.json({ ok: true }, { status: 200 });
}
