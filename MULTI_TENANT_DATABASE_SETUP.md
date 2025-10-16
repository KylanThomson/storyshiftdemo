# Multi-Tenant Database Architecture

## Overview

This application now supports a multi-tenant architecture where each tenant (brand) has its own dedicated PostgreSQL database. User authentication and tenant management remain in a central database.

## Database Architecture

### Central Database (Admin DB)

**Purpose**: User authentication, tenant management, cross-tenant data

**Tables**:

- `User` - User accounts and OAuth data
- `Tenant` - Tenant/brand information and database URLs
- `UserTenant` - User-tenant relationships

**Connection**: `POSTGRES_URL` (current Neon database)

### Tenant Databases

Each brand has a dedicated database:

1. **USI Database**

   - Connection: `USI_DATABASE_URL`
   - Tables: Chat, Message, Document, Vote, Suggestion, Stream

2. **Osaic Database**

   - Connection: `OSAIC_DATABASE_URL`
   - Tables: Chat, Message, Document, Vote, Suggestion, Stream

3. **Let's Go Be Great Database**
   - Connection: `LETSGOBEGREAT_DATABASE_URL`
   - Tables: Chat, Message, Document, Vote, Suggestion, Stream

## Implementation Status

### ✅ Completed

1. **Database Provisioning**

   - Created 3 Neon databases via Vercel Storage
   - Added connection strings to `.env.local`

2. **Schema Updates**

   - Added `databaseUrl` and `databaseUrlUnpooled` to Tenant table
   - Added `tenantId` to Chat table for tenant association
   - Generated and applied migrations

3. **Connection Management**

   - Created `lib/db/tenant-connection.ts` for dynamic database routing
   - Implemented connection caching for performance
   - Central DB for auth, tenant-specific DBs for data

4. **Database Migrations**

   - All 3 tenant databases have full schema
   - Migration script: `scripts/migrate-tenant-databases.ts`

5. **User Setup**
   - Admin user (`admin`) - member of all tenants
   - Demo user (`demo@storyshift.ai`) - member of all tenants

### ⏳ Next Steps (Not Yet Implemented)

1. **Data Migration**

   - Migrate existing Chat/Message data from central DB to tenant DBs
   - Associate existing data with correct tenant

2. **Query Updates**

   - Update `lib/db/queries.ts` to use tenant-specific connections
   - Modify all queries to route to correct database based on tenant

3. **Middleware Updates**

   - Add tenant context to user sessions
   - Implement tenant detection from routes/brand selection

4. **Application Integration**
   - Update chat routes to use tenant databases
   - Connect brand selector to tenant context
   - Ensure data isolation between tenants

## Environment Variables

```bash
# Central Database (Admin)
POSTGRES_URL=postgresql://...  # User auth, tenant mgmt
POSTGRES_URL_UNPOOLED=postgresql://...

# Tenant Databases
USI_DATABASE_URL=postgresql://...
USI_DATABASE_URL_UNPOOLED=postgresql://...

OSAIC_DATABASE_URL=postgresql://...
OSAIC_DATABASE_URL_UNPOOLED=postgresql://...

LETSGOBEGREAT_DATABASE_URL=postgresql://...
LETSGOBEGREAT_DATABASE_URL_UNPOOLED=postgresql://...
```

## Usage

### Get Tenant Database Connection

```typescript
import { getTenantDb, getCentralDb } from "@/lib/db/tenant-connection";

// For auth/user operations - use central DB
const centralDb = getCentralDb();
const users = await centralDb.select().from(user);

// For tenant-specific data - use tenant DB
const tenantDb = await getTenantDb("usi");
const chats = await tenantDb.select().from(chat);
```

### Tenant Records

Each tenant in the database stores:

- `name`: Display name (e.g., "USI")
- `slug`: URL-safe identifier (e.g., "usi")
- `databaseUrl`: Pooled connection string
- `databaseUrlUnpooled`: Direct connection string

## Scripts

### Update Tenant Database URLs

```bash
npx tsx scripts/update-tenant-databases.ts
```

### Migrate Tenant Databases

```bash
npx tsx scripts/migrate-tenant-databases.ts
```

### Create Tenants

```bash
npx tsx scripts/create-tenants.ts
```

### Create Demo User

```bash
npx tsx scripts/create-demo-user.ts
```

### Create Admin User

```bash
npx tsx scripts/create-admin.ts
```

## Security Considerations

1. **Data Isolation**: Each tenant's data is physically separated in different databases
2. **Connection Security**: All connections use SSL/TLS
3. **Access Control**: User-tenant relationships enforced in central DB
4. **Connection Pooling**: Prevents connection exhaustion

## Future Enhancements

1. **Tenant Switching UI**: Allow users to switch between tenants they belong to
2. **Per-Tenant Analytics**: Track usage and metrics per tenant
3. **Backup Strategy**: Independent backups for each tenant
4. **Scaling**: Add more tenant databases as needed
5. **Neo4j Integration**: Separate Neo4j databases per tenant for knowledge graphs

## Tenant Information

### Active Tenants

| Name              | Slug          | Status    | Database  |
| ----------------- | ------------- | --------- | --------- |
| USI               | usi           | ✅ Active | Dedicated |
| Osaic             | osaic         | ✅ Active | Dedicated |
| Let's Go Be Great | letsgobegreat | ✅ Active | Dedicated |

### Test Tenants (Can be removed)

| Name     | Slug     | Status  | Database   |
| -------- | -------- | ------- | ---------- |
| Tenant A | tenant-a | ⚠️ Test | Central DB |
| Tenant B | tenant-b | ⚠️ Test | Central DB |
| Tenant C | tenant-c | ⚠️ Test | Central DB |

## Login Credentials

### Admin Account

- Username: `admin`
- Password: `admin123`
- Access: All tenants

### Demo Account

- Email: `demo@storyshift.ai`
- Password: `BradDemo2025`
- Access: All tenants
