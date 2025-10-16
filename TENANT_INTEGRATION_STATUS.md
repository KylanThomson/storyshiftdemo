# Multi-Tenant Integration Status

## ✅ Completed (Phase 1-2 Partial)

### Phase 1: Session & Tenant Context ✅

- [x] Extended NextAuth session types to include tenant information

  - `activeTenantId` - Current active tenant UUID
  - `activeTenantSlug` - Current active tenant slug (for routing)
  - `tenantIds[]` - Array of all tenant IDs user belongs to

- [x] Created `getUserTenants()` function in `lib/db/queries.ts`

  - Joins UserTenant and Tenant tables
  - Returns tenant IDs, slugs, names, roles, and database URLs

- [x] Updated auth callbacks to load tenant data
  - Session callback now loads user's tenants
  - Sets first tenant as active by default
  - Only loads for regular users (not guests)

### Phase 2: Database Query Routing (Partial) ✅

- [x] Updated `saveChat()` to support tenant routing
  - Added `tenantId` and `tenantSlug` parameters
  - Uses `getTenantDb(tenantSlug)` when tenant is provided
  - Falls back to central DB when no tenant specified

## 🔄 In Progress / Next Steps

### Phase 2: Complete Query Updates

**Priority**: HIGH

Need to update these query functions to route to tenant databases:

#### Chat Operations

- [ ] `getChatsByUserId()` - Route to tenant DB, filter by tenantId
- [ ] `getChatById()` - Route to tenant DB
- [ ] `deleteChatById()` - Route to tenant DB
- [ ] `updateChatVisibilityById()` - Route to tenant DB

#### Message Operations

- [ ] `saveMessages()` - Route to tenant DB
- [ ] `getMessagesByChatId()` - Route to tenant DB
- [ ] `getMessageById()` - Route to tenant DB
- [ ] `deleteMessagesByChatIdAfterTimestamp()` - Route to tenant DB
- [ ] `getMessageCountByUserId()` - Route to tenant DB

#### Document Operations

- [ ] `saveDocument()` - Route to tenant DB
- [ ] `getDocumentsById()` - Route to tenant DB
- [ ] `getDocumentById()` - Route to tenant DB
- [ ] `deleteDocumentsByIdAfterTimestamp()` - Route to tenant DB

#### Other Operations

- [ ] `voteMessage()` - Route to tenant DB
- [ ] `getVotesByChatId()` - Route to tenant DB
- [ ] `saveSuggestions()` - Route to tenant DB
- [ ] `getSuggestionsByDocumentId()` - Route to tenant DB
- [ ] `createStreamId()` - Route to tenant DB
- [ ] `getStreamIdsByChatId()` - Route to tenant DB

### Phase 3: Update Actions to Pass Tenant Context

**Priority**: HIGH

Files to update:

- [ ] `app/(chat)/actions.ts` - Update all chat actions
  - Add tenant context from session
  - Pass `tenantId` and `tenantSlug` to query functions

### Phase 4: Brand Selector Integration

**Priority**: MEDIUM

- [ ] Update `components/brand-selector.tsx`

  - Connect brand slugs to tenant slugs
  - Create API endpoint to switch active tenant
  - Update session when tenant changes

- [ ] Create `/api/tenant/switch` endpoint
  - Accept tenant ID/slug
  - Validate user has access
  - Update session with new active tenant

### Phase 5: Middleware Updates

**Priority**: MEDIUM

- [ ] Update `middleware.ts`
  - Add tenant resolution from brand
  - Validate tenant access
  - Add tenant to request context

## Testing Checklist

Once integration is complete:

- [ ] Test user can create chats in their tenant database
- [ ] Verify data isolation (users only see their tenant's data)
- [ ] Test switching between tenants via brand selector
- [ ] Verify query performance with connection caching
- [ ] Test with users who have multiple tenant memberships
- [ ] Verify fallback to central DB for tenants without dedicated DBs

## Key Files Modified

### Completed

- ✅ `app/(auth)/auth.ts` - Session types and tenant loading
- ✅ `lib/db/queries.ts` - Added getUserTenants(), updated saveChat()
- ✅ `lib/db/schema.ts` - Added tenant columns
- ✅ `lib/db/tenant-connection.ts` - Connection manager

### Needs Updates

- ⏳ `lib/db/queries.ts` - Remaining query functions
- ⏳ `app/(chat)/actions.ts` - Chat actions
- ⏳ `components/brand-selector.tsx` - Tenant switching
- ⏳ `middleware.ts` - Tenant resolution

## Current Database State

### Central Database (Neon)

- Has: User, Tenant, UserTenant tables
- Users: admin, demo@storyshift.ai (both have access to all tenants)

### Tenant Databases (3x Neon)

- USI: `ep-hidden-hall-adc2llls`
- Osaic: `ep-morning-scene-adswzdgx`
- Let's Go Be Great: `ep-steep-heart-adb4z2my`
- All have full schema migrated
- All are empty (ready for new data)

## Session Structure

```typescript
session.user = {
  id: string;
  email: string;
  type: 'regular' | 'guest';
  activeTenantId: string;      // e.g. "550e8400-..."
  activeTenantSlug: string;    // e.g. "usi"
  tenantIds: string[];         // e.g. ["550e...", "abc..."]
}
```

## Implementation Notes

### Query Routing Pattern

```typescript
export async function someQuery({ params, tenantSlug }: {
  params: any;
  tenantSlug?: string;
}) {
  const { getTenantDb } = await import('./tenant-connection');
  const database = tenantSlug ? await getTenantDb(tenantSlug) : db;

  return await database.select()...
}
```

### Action Pattern

```typescript
// In actions.ts
const session = await auth();
const tenantSlug = session?.user?.activeTenantSlug;

await saveChat({
  id,
  userId,
  title,
  visibility,
  tenantId: session?.user?.activeTenantId,
  tenantSlug,
});
```

## Estimated Remaining Work

- Complete query updates: ~2 hours
- Update actions: ~1 hour
- Brand selector integration: ~1 hour
- Testing & debugging: ~1 hour

**Total**: ~5 hours

## Notes

- Not migrating existing chat history (user confirmed)
- Starting fresh with tenant-isolated data
- Connection caching prevents performance issues
- Tenants without dedicated DBs will use central database
