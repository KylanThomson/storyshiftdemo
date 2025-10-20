import type { InferSelectModel } from 'drizzle-orm';
import {
  pgTable,
  varchar,
  timestamp,
  json,
  uuid,
  text,
  primaryKey,
  foreignKey,
  boolean,
} from 'drizzle-orm/pg-core';

export const user = pgTable('User', {
  id: uuid('id').primaryKey().notNull().defaultRandom(),
  email: varchar('email', { length: 64 }).notNull(),
  password: varchar('password', { length: 64 }),
  oauthProvider: varchar('oauthProvider', {
    length: 32,
    enum: ['credentials', 'okta', 'auth0'],
  }).default('credentials'),
  oauthId: varchar('oauthId', { length: 255 }),
  appMetadata: json('appMetadata'),
  userMetadata: json('userMetadata'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
});

export type User = InferSelectModel<typeof user>;

export const tenant = pgTable('Tenant', {
  id: uuid('id').primaryKey().notNull().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 255 }).notNull().unique(),
  databaseUrl: text('databaseUrl'),
  databaseUrlUnpooled: text('databaseUrlUnpooled'),
  neo4jUri: text('neo4jUri'),
  neo4jUser: text('neo4jUser'),
  neo4jPassword: text('neo4jPassword'),
  neo4jDatabase: text('neo4jDatabase'),
  logoData: text('logoData'),
  logoMimeType: varchar('logoMimeType', { length: 50 }),
  brandPrimaryColor: varchar('brandPrimaryColor', { length: 7 }),
  brandSecondaryColor: varchar('brandSecondaryColor', { length: 7 }),
  brandAccentColor: varchar('brandAccentColor', { length: 7 }),
  customPrompt: text('customPrompt'),
  isTeamPlan: boolean('isTeamPlan').default(false),
  isEnterprisePlan: boolean('isEnterprisePlan').default(false),
  maxSeats: varchar('maxSeats', { length: 10 }),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
});

export type Tenant = InferSelectModel<typeof tenant>;

export const pendingInvite = pgTable('PendingInvite', {
  id: uuid('id').primaryKey().notNull().defaultRandom(),
  tenantId: uuid('tenantId')
    .notNull()
    .references(() => tenant.id, { onDelete: 'cascade' }),
  email: varchar('email', { length: 255 }).notNull(),
  invitedBy: uuid('invitedBy')
    .notNull()
    .references(() => user.id),
  invitedAt: timestamp('invitedAt').notNull().defaultNow(),
});

export type PendingInvite = InferSelectModel<typeof pendingInvite>;

export const userTenant = pgTable(
  'UserTenant',
  {
    userId: uuid('userId')
      .notNull()
      .references(() => user.id),
    tenantId: uuid('tenantId')
      .notNull()
      .references(() => tenant.id),
    role: varchar('role', { enum: ['admin', 'member', 'viewer'] })
      .notNull()
      .default('member'),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.tenantId] }),
  }),
);

export type UserTenant = InferSelectModel<typeof userTenant>;

export const chat = pgTable('Chat', {
  id: uuid('id').primaryKey().notNull().defaultRandom(),
  createdAt: timestamp('createdAt').notNull(),
  title: text('title').notNull(),
  userId: uuid('userId')
    .notNull()
    .references(() => user.id),
  tenantId: uuid('tenantId').references(() => tenant.id),
  visibility: varchar('visibility', { enum: ['public', 'private'] })
    .notNull()
    .default('private'),
});

export type Chat = InferSelectModel<typeof chat>;

// DEPRECATED: The following schema is deprecated and will be removed in the future.
// Read the migration guide at https://chat-sdk.dev/docs/migration-guides/message-parts
export const messageDeprecated = pgTable('Message', {
  id: uuid('id').primaryKey().notNull().defaultRandom(),
  chatId: uuid('chatId')
    .notNull()
    .references(() => chat.id),
  role: varchar('role').notNull(),
  content: json('content').notNull(),
  createdAt: timestamp('createdAt').notNull(),
});

export type MessageDeprecated = InferSelectModel<typeof messageDeprecated>;

export const message = pgTable('Message_v2', {
  id: uuid('id').primaryKey().notNull().defaultRandom(),
  chatId: uuid('chatId')
    .notNull()
    .references(() => chat.id),
  role: varchar('role').notNull(),
  parts: json('parts').notNull(),
  attachments: json('attachments').notNull(),
  createdAt: timestamp('createdAt').notNull(),
});

export type DBMessage = InferSelectModel<typeof message>;

// DEPRECATED: The following schema is deprecated and will be removed in the future.
// Read the migration guide at https://chat-sdk.dev/docs/migration-guides/message-parts
export const voteDeprecated = pgTable(
  'Vote',
  {
    chatId: uuid('chatId')
      .notNull()
      .references(() => chat.id),
    messageId: uuid('messageId')
      .notNull()
      .references(() => messageDeprecated.id),
    isUpvoted: boolean('isUpvoted').notNull(),
  },
  (table) => {
    return {
      pk: primaryKey({ columns: [table.chatId, table.messageId] }),
    };
  },
);

export type VoteDeprecated = InferSelectModel<typeof voteDeprecated>;

export const vote = pgTable(
  'Vote_v2',
  {
    chatId: uuid('chatId')
      .notNull()
      .references(() => chat.id),
    messageId: uuid('messageId')
      .notNull()
      .references(() => message.id),
    isUpvoted: boolean('isUpvoted').notNull(),
  },
  (table) => {
    return {
      pk: primaryKey({ columns: [table.chatId, table.messageId] }),
    };
  },
);

export type Vote = InferSelectModel<typeof vote>;

export const document = pgTable(
  'Document',
  {
    id: uuid('id').notNull().defaultRandom(),
    createdAt: timestamp('createdAt').notNull(),
    title: text('title').notNull(),
    content: text('content'),
    kind: varchar('text', { enum: ['text', 'code', 'image', 'sheet'] })
      .notNull()
      .default('text'),
    userId: uuid('userId')
      .notNull()
      .references(() => user.id),
  },
  (table) => {
    return {
      pk: primaryKey({ columns: [table.id, table.createdAt] }),
    };
  },
);

export type Document = InferSelectModel<typeof document>;

export const suggestion = pgTable(
  'Suggestion',
  {
    id: uuid('id').notNull().defaultRandom(),
    documentId: uuid('documentId').notNull(),
    documentCreatedAt: timestamp('documentCreatedAt').notNull(),
    originalText: text('originalText').notNull(),
    suggestedText: text('suggestedText').notNull(),
    description: text('description'),
    isResolved: boolean('isResolved').notNull().default(false),
    userId: uuid('userId')
      .notNull()
      .references(() => user.id),
    createdAt: timestamp('createdAt').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.id] }),
    documentRef: foreignKey({
      columns: [table.documentId, table.documentCreatedAt],
      foreignColumns: [document.id, document.createdAt],
    }),
  }),
);

export type Suggestion = InferSelectModel<typeof suggestion>;

export const stream = pgTable(
  'Stream',
  {
    id: uuid('id').notNull().defaultRandom(),
    chatId: uuid('chatId').notNull(),
    createdAt: timestamp('createdAt').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.id] }),
    chatRef: foreignKey({
      columns: [table.chatId],
      foreignColumns: [chat.id],
    }),
  }),
);

export type Stream = InferSelectModel<typeof stream>;

// Tenant-specific organization settings (stored in individual tenant databases)
export const orgSettings = pgTable('OrgSettings', {
  id: uuid('id').primaryKey().notNull().defaultRandom(),
  customPrompt: text('customPrompt'),
  suggestedActions: json('suggestedActions'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
});

export type OrgSettings = InferSelectModel<typeof orgSettings>;
