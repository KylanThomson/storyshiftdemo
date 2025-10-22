import 'server-only';

import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  lt,
  type SQL,
} from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import {
  user,
  chat,
  type User,
  document,
  type Suggestion,
  suggestion,
  message,
  vote,
  type DBMessage,
  type Chat,
  stream,
  tenant,
  userTenant,
  orgSettings,
} from './schema';
import type { ArtifactKind } from '@/components/artifact';
import { generateUUID } from '../utils';
import { generateHashedPassword } from './utils';
import type { VisibilityType } from '@/components/visibility-selector';
import { ChatSDKError } from '../errors';

// Optionally, if not using email/pass login, you can
// use the Drizzle adapter for Auth.js / NextAuth
// https://authjs.dev/reference/adapter/drizzle

// biome-ignore lint: Forbidden non-null assertion.
const client = postgres(process.env.POSTGRES_URL!);
const db = drizzle(client);

// Export db for use in other modules
export { db, tenant };

export async function getUser(email: string): Promise<Array<User>> {
  try {
    return await db.select().from(user).where(eq(user.email, email));
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get user by email',
    );
  }
}

export async function createUser(email: string, password: string) {
  const hashedPassword = generateHashedPassword(password);

  try {
    return await db.insert(user).values({ email, password: hashedPassword });
  } catch (error) {
    throw new ChatSDKError('bad_request:database', 'Failed to create user');
  }
}

export async function updateUser(
  userId: string,
  updates: { email?: string; password?: string },
) {
  try {
    return await db
      .update(user)
      .set(updates)
      .where(eq(user.id, userId))
      .returning();
  } catch (error) {
    throw new ChatSDKError('bad_request:database', 'Failed to update user');
  }
}

export async function getUserTenants(userId: string) {
  try {
    const result = await db
      .select({
        tenantId: userTenant.tenantId,
        role: userTenant.role,
        tenantName: tenant.name,
        tenantSlug: tenant.slug,
        databaseUrl: tenant.databaseUrl,
        logoData: tenant.logoData,
        brandPrimaryColor: tenant.brandPrimaryColor,
        brandSecondaryColor: tenant.brandSecondaryColor,
        brandAccentColor: tenant.brandAccentColor,
      })
      .from(userTenant)
      .innerJoin(tenant, eq(userTenant.tenantId, tenant.id))
      .where(eq(userTenant.userId, userId));

    return result;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get user tenants',
    );
  }
}

export async function createGuestUser() {
  const email = `guest-${Date.now()}`;
  const password = generateHashedPassword(generateUUID());

  try {
    return await db.insert(user).values({ email, password }).returning({
      id: user.id,
      email: user.email,
    });
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to create guest user',
    );
  }
}

export async function getOrCreateOAuthUser({
  email,
  oauthProvider,
  oauthId,
  name,
  appMetadata,
  userMetadata,
}: {
  email: string;
  oauthProvider: 'okta' | 'auth0';
  oauthId: string;
  name?: string;
  appMetadata?: Record<string, unknown>;
  userMetadata?: Record<string, unknown>;
}) {
  try {
    // First try to find user by OAuth ID and provider
    const [existingUser] = await db
      .select()
      .from(user)
      .where(
        and(eq(user.oauthId, oauthId), eq(user.oauthProvider, oauthProvider)),
      );

    if (existingUser) {
      // Update metadata if changed
      if (appMetadata || userMetadata) {
        await db
          .update(user)
          .set({
            appMetadata: appMetadata || existingUser.appMetadata,
            userMetadata: userMetadata || existingUser.userMetadata,
          })
          .where(eq(user.id, existingUser.id));
      }
      return existingUser;
    }

    // If not found by OAuth ID, check by email (migration case)
    const [existingEmailUser] = await db
      .select()
      .from(user)
      .where(eq(user.email, email));

    if (existingEmailUser) {
      // Update existing user to include OAuth info
      const [updatedUser] = await db
        .update(user)
        .set({
          oauthProvider,
          oauthId,
          appMetadata,
          userMetadata,
        })
        .where(eq(user.id, existingEmailUser.id))
        .returning();
      return updatedUser;
    }

    // Create new OAuth user
    const [newUser] = await db
      .insert(user)
      .values({
        email,
        oauthProvider,
        oauthId,
        appMetadata,
        userMetadata,
        password: null,
      })
      .returning();

    return newUser;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get or create OAuth user',
    );
  }
}

export async function saveChat({
  id,
  userId,
  title,
  visibility,
  tenantId,
  tenantSlug,
}: {
  id: string;
  userId: string;
  title: string;
  visibility: VisibilityType;
  tenantId?: string;
  tenantSlug?: string;
}) {
  try {
    // Route to tenant database if tenantSlug provided
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    return await database.insert(chat).values({
      id,
      createdAt: new Date(),
      userId,
      title,
      visibility,
      tenantId,
    });
  } catch (error) {
    console.error('saveChat error:', error);
    console.error('Tenant slug:', tenantSlug);
    console.error('User ID:', userId);
    console.error('Tenant ID:', tenantId);
    throw new ChatSDKError('bad_request:database', 'Failed to save chat');
  }
}

export async function deleteChatById({
  id,
  tenantSlug,
}: {
  id: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    await database.delete(vote).where(eq(vote.chatId, id));
    await database.delete(message).where(eq(message.chatId, id));
    await database.delete(stream).where(eq(stream.chatId, id));

    const [chatsDeleted] = await database
      .delete(chat)
      .where(eq(chat.id, id))
      .returning();
    return chatsDeleted;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to delete chat by id',
    );
  }
}

export async function getChatsByUserId({
  id,
  limit,
  startingAfter,
  endingBefore,
  tenantSlug,
}: {
  id: string;
  limit: number;
  startingAfter: string | null;
  endingBefore: string | null;
  tenantSlug?: string;
}) {
  try {
    // Route to tenant database if tenantSlug provided
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    const extendedLimit = limit + 1;

    // Filter by BOTH userId (user-specific) AND tenant is implicit by database routing
    const query = (whereCondition?: SQL<any>) =>
      database
        .select()
        .from(chat)
        .where(
          whereCondition
            ? and(whereCondition, eq(chat.userId, id))
            : eq(chat.userId, id),
        )
        .orderBy(desc(chat.createdAt))
        .limit(extendedLimit);

    let filteredChats: Array<Chat> = [];

    if (startingAfter) {
      const [selectedChat] = await database
        .select()
        .from(chat)
        .where(eq(chat.id, startingAfter))
        .limit(1);

      if (!selectedChat) {
        throw new ChatSDKError(
          'not_found:database',
          `Chat with id ${startingAfter} not found`,
        );
      }

      filteredChats = await query(gt(chat.createdAt, selectedChat.createdAt));
    } else if (endingBefore) {
      const [selectedChat] = await database
        .select()
        .from(chat)
        .where(eq(chat.id, endingBefore))
        .limit(1);

      if (!selectedChat) {
        throw new ChatSDKError(
          'not_found:database',
          `Chat with id ${endingBefore} not found`,
        );
      }

      filteredChats = await query(lt(chat.createdAt, selectedChat.createdAt));
    } else {
      filteredChats = await query();
    }

    const hasMore = filteredChats.length > limit;

    return {
      chats: hasMore ? filteredChats.slice(0, limit) : filteredChats,
      hasMore,
    };
  } catch (error) {
    console.error('getChatsByUserId error:', error);
    console.error('Tenant slug:', tenantSlug);
    console.error('User ID:', id);
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get chats by user id',
    );
  }
}

export async function getChatById({
  id,
  tenantSlug,
}: {
  id: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    const [selectedChat] = await database
      .select()
      .from(chat)
      .where(eq(chat.id, id));
    return selectedChat;
  } catch (error) {
    throw new ChatSDKError('bad_request:database', 'Failed to get chat by id');
  }
}

export async function saveMessages({
  messages,
  tenantSlug,
}: {
  messages: Array<DBMessage>;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    return await database.insert(message).values(messages);
  } catch (error) {
    throw new ChatSDKError('bad_request:database', 'Failed to save messages');
  }
}

export async function getMessagesByChatId({
  id,
  tenantSlug,
}: {
  id: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    return await database
      .select()
      .from(message)
      .where(eq(message.chatId, id))
      .orderBy(asc(message.createdAt));
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get messages by chat id',
    );
  }
}

export async function voteMessage({
  chatId,
  messageId,
  type,
  tenantSlug,
}: {
  chatId: string;
  messageId: string;
  type: 'up' | 'down';
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    const [existingVote] = await database
      .select()
      .from(vote)
      .where(and(eq(vote.messageId, messageId)));

    if (existingVote) {
      return await database
        .update(vote)
        .set({ isUpvoted: type === 'up' })
        .where(and(eq(vote.messageId, messageId), eq(vote.chatId, chatId)));
    }
    return await database.insert(vote).values({
      chatId,
      messageId,
      isUpvoted: type === 'up',
    });
  } catch (error) {
    throw new ChatSDKError('bad_request:database', 'Failed to vote message');
  }
}

export async function getVotesByChatId({
  id,
  tenantSlug,
}: {
  id: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    return await database.select().from(vote).where(eq(vote.chatId, id));
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get votes by chat id',
    );
  }
}

export async function saveDocument({
  id,
  title,
  kind,
  content,
  userId,
  tenantSlug,
}: {
  id: string;
  title: string;
  kind: ArtifactKind;
  content: string;
  userId: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    return await database
      .insert(document)
      .values({
        id,
        title,
        kind,
        content,
        userId,
        createdAt: new Date(),
      })
      .returning();
  } catch (error) {
    throw new ChatSDKError('bad_request:database', 'Failed to save document');
  }
}

export async function getDocumentsById({
  id,
  tenantSlug,
}: {
  id: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    const documents = await database
      .select()
      .from(document)
      .where(eq(document.id, id))
      .orderBy(asc(document.createdAt));

    return documents;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get documents by id',
    );
  }
}

export async function getDocumentById({
  id,
  tenantSlug,
}: {
  id: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    const [selectedDocument] = await database
      .select()
      .from(document)
      .where(eq(document.id, id))
      .orderBy(desc(document.createdAt));

    return selectedDocument;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get document by id',
    );
  }
}

export async function deleteDocumentsByIdAfterTimestamp({
  id,
  timestamp,
  tenantSlug,
}: {
  id: string;
  timestamp: Date;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    await database
      .delete(suggestion)
      .where(
        and(
          eq(suggestion.documentId, id),
          gt(suggestion.documentCreatedAt, timestamp),
        ),
      );

    return await database
      .delete(document)
      .where(and(eq(document.id, id), gt(document.createdAt, timestamp)))
      .returning();
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to delete documents by id after timestamp',
    );
  }
}

export async function saveSuggestions({
  suggestions,
  tenantSlug,
}: {
  suggestions: Array<Suggestion>;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    return await database.insert(suggestion).values(suggestions);
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to save suggestions',
    );
  }
}

export async function getSuggestionsByDocumentId({
  documentId,
  tenantSlug,
}: {
  documentId: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    return await database
      .select()
      .from(suggestion)
      .where(and(eq(suggestion.documentId, documentId)));
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get suggestions by document id',
    );
  }
}

export async function getMessageById({ id }: { id: string }) {
  try {
    return await db.select().from(message).where(eq(message.id, id));
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get message by id',
    );
  }
}

export async function deleteMessagesByChatIdAfterTimestamp({
  chatId,
  timestamp,
}: {
  chatId: string;
  timestamp: Date;
}) {
  try {
    const messagesToDelete = await db
      .select({ id: message.id })
      .from(message)
      .where(
        and(eq(message.chatId, chatId), gte(message.createdAt, timestamp)),
      );

    const messageIds = messagesToDelete.map((message) => message.id);

    if (messageIds.length > 0) {
      await db
        .delete(vote)
        .where(
          and(eq(vote.chatId, chatId), inArray(vote.messageId, messageIds)),
        );

      return await db
        .delete(message)
        .where(
          and(eq(message.chatId, chatId), inArray(message.id, messageIds)),
        );
    }
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to delete messages by chat id after timestamp',
    );
  }
}

export async function updateChatVisiblityById({
  chatId,
  visibility,
  tenantSlug,
}: {
  chatId: string;
  visibility: 'private' | 'public';
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    return await database
      .update(chat)
      .set({ visibility })
      .where(eq(chat.id, chatId));
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to update chat visibility by id',
    );
  }
}

export async function getMessageCountByUserId({
  id,
  differenceInHours,
}: { id: string; differenceInHours: number }) {
  try {
    const twentyFourHoursAgo = new Date(
      Date.now() - differenceInHours * 60 * 60 * 1000,
    );

    const [stats] = await db
      .select({ count: count(message.id) })
      .from(message)
      .innerJoin(chat, eq(message.chatId, chat.id))
      .where(
        and(
          eq(chat.userId, id),
          gte(message.createdAt, twentyFourHoursAgo),
          eq(message.role, 'user'),
        ),
      )
      .execute();

    return stats?.count ?? 0;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get message count by user id',
    );
  }
}

export async function createStreamId({
  streamId,
  chatId,
  tenantSlug,
}: {
  streamId: string;
  chatId: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    await database
      .insert(stream)
      .values({ id: streamId, chatId, createdAt: new Date() });
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to create stream id',
    );
  }
}

export async function getStreamIdsByChatId({
  chatId,
  tenantSlug,
}: {
  chatId: string;
  tenantSlug?: string;
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

    const streamIds = await database
      .select({ id: stream.id })
      .from(stream)
      .where(eq(stream.chatId, chatId))
      .orderBy(asc(stream.createdAt))
      .execute();

    return streamIds.map(({ id }) => id);
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get stream ids by chat id',
    );
  }
}

export async function getUserRoleForTenant({
  userId,
  tenantId,
}: {
  userId: string;
  tenantId: string;
}) {
  try {
    const [result] = await db
      .select({ role: userTenant.role })
      .from(userTenant)
      .where(
        and(eq(userTenant.userId, userId), eq(userTenant.tenantId, tenantId)),
      );

    return result?.role || null;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get user role for tenant',
    );
  }
}

export async function getTenantById({ id }: { id: string }) {
  try {
    const [selectedTenant] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.id, id));
    return selectedTenant;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get tenant by id',
    );
  }
}

export async function updateTenantSettings({
  tenantId,
  settings,
}: {
  tenantId: string;
  settings: {
    name?: string;
    logoData?: string;
    logoMimeType?: string;
    brandPrimaryColor?: string;
    brandSecondaryColor?: string;
    brandAccentColor?: string;
    customPrompt?: string;
  };
}) {
  try {
    const [updatedTenant] = await db
      .update(tenant)
      .set(settings)
      .where(eq(tenant.id, tenantId))
      .returning();
    return updatedTenant;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to update tenant settings',
    );
  }
}

export async function getOrgSettings({ tenantSlug }: { tenantSlug: string }) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = await getTenantDb(tenantSlug);

    const [settings] = await database.select().from(orgSettings).limit(1);
    return settings || null;
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to get org settings',
    );
  }
}

export async function updateOrgSettings({
  tenantSlug,
  settings,
}: {
  tenantSlug: string;
  settings: {
    customPrompt?: string;
    suggestedActions?: Array<{
      title: string;
      label: string;
      action: string;
    }>;
  };
}) {
  try {
    const { getTenantDb } = await import('./tenant-connection');
    const database = await getTenantDb(tenantSlug);

    // Check if a record exists
    const [existing] = await database.select().from(orgSettings).limit(1);

    if (existing) {
      // Update existing record
      const [updated] = await database
        .update(orgSettings)
        .set({
          ...settings,
          updatedAt: new Date(),
        })
        .where(eq(orgSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Insert new record
      const [inserted] = await database
        .insert(orgSettings)
        .values(settings)
        .returning();
      return inserted;
    }
  } catch (error) {
    throw new ChatSDKError(
      'bad_request:database',
      'Failed to update org settings',
    );
  }
}
