# How to Add a New Tenant to Storyshift Demo

This guide documents every manual step required to add a new tenant to the Storyshift multi-tenant application. Use this as a reference for future automation via microservices.

## Prerequisites

Before starting, gather the following information:

- [ ] **Tenant Details**
  - Company name (display name)
  - Slug (lowercase identifier, e.g., "whereoware")
- [ ] **Branding Assets**
  - Logo file (SVG, PNG, or WebP)
  - Brand colors (primary, secondary, accent in hex format)
- [ ] **Content**
  - Custom prompt for AI brand voice
  - 4 suggested actions (conversational prompts)
- [ ] **Infrastructure**
  - PostgreSQL database credentials (Neon/Vercel)
  - Neo4j credentials (or confirm using shared instance with tenant isolation)

---

## Step 1: Neo4j Verification

**Action**: Verify the tenant name used in Neo4j data ingestion

**Manual Steps**:

1. Check the ingestion pipeline configuration in `../ingestion-2/storyshift_ingestion_pipeline/.env`
2. Review the `TARGET_URL` and corresponding data to determine what tenant name was used
3. Alternatively, query Neo4j to check what tenant property value was assigned:
   ```cypher
   MATCH (n:Entity)
   WHERE n.url CONTAINS 'whereoware.com'
   RETURN DISTINCT n.tenant
   LIMIT 5
   ```

**Automation Potential**:

- ⭐⭐⭐ **High** - Could create a microservice that:
  - Queries Neo4j after ingestion to extract tenant name
  - Standardizes tenant naming conventions
  - Returns tenant metadata for downstream configuration

**Documentation Note**: For whereoware, the tenant name in Neo4j is likely "whereoware" based on the ingestion configuration.

---

## Step 2: Add Logo Asset

**Action**: Copy logo file to the public/images directory

**Manual Steps**:

1. Copy the logo file to `public/images/`
2. Rename to follow convention: `{tenant-slug}-logo.{ext}` (e.g., `whereoware-logo.svg`)
3. Verify file is accessible at `/images/{tenant-slug}-logo.{ext}`

**Command**:

```bash
# Example for whereoware
cp "C:\Users\AshleighPulsifer\Downloads\20250211_logo_wow_FFFFFF.svg" public/images/whereoware-logo.svg
```

**Automation Potential**:

- ⭐⭐ **Medium** - Could create a file upload/asset management microservice that:
  - Accepts logo uploads via API
  - Validates image format and dimensions
  - Optimizes images (compression, format conversion)
  - Stores in cloud storage (Vercel Blob) or CDN
  - Returns public URL for configuration

**Alternative Approach**: Store logos in database as base64 or reference cloud storage URLs instead of filesystem.

---

## Step 3: Add Brand Configuration

**Action**: Add tenant brand configuration to `lib/brands.ts`

**Manual Steps**:

1. Open `lib/brands.ts`
2. Add new tenant ID to the `BrandId` type union
3. Add new brand configuration to the `BRANDS` object
4. Include logo path, colors, custom prompt, and suggested actions

**File Location**: `lib/brands.ts`

**Configuration Structure**:

```typescript
{
  id: 'tenantslug',
  name: 'Display Name',
  logo: '/images/tenantslug-logo.ext',
  colors: {
    primary: '#hex',
    secondary: '#hex',
    accent: '#hex',
  },
  prompt: 'Custom AI voice/tone description...',
  suggestedActions: [
    {
      title: 'Short title',
      label: 'descriptive label',
      action: 'Full question/prompt text',
    },
    // ... 4 total
  ],
}
```

**Automation Potential**:

- ⭐⭐⭐ **High** - Could create a configuration microservice that:
  - Accepts brand config via API/form
  - Validates structure and required fields
  - Stores in database instead of code file
  - Eliminates need for code deployments for brand changes
  - Provides admin UI for managing brand configurations

**Alternative Approach**: Move brand configs from TypeScript file to database table (`tenant` table already has most fields, could add `suggestedActions` JSON column).

---

## Step 4: Add Environment Variables

**Action**: Add tenant database credentials to `.env.local`

**Manual Steps**:

1. Open `.env.local`
2. Add environment variables for the tenant's PostgreSQL database:
   - `{TENANTSLUG}_DATABASE_URL` (pooled connection)
   - `{TENANTSLUG}_DATABASE_URL_UNPOOLED` (direct connection)
3. Use uppercase for tenant slug in variable names
4. Add both pooled and unpooled variants

**File Location**: `.env.local`

**Variable Pattern**:

```bash
# Whereoware Database
WHEREOWARE_DATABASE_URL=postgresql://user:pass@host-pooler.region.neon.tech/db?sslmode=require
WHEREOWARE_DATABASE_URL_UNPOOLED=postgresql://user:pass@host.region.neon.tech/db?sslmode=require
```

**Automation Potential**:

- ⭐⭐⭐⭐ **Very High** - Could create a database provisioning microservice that:
  - Provisions new Neon database via API
  - Configures connection pooling
  - Stores credentials in secrets manager (Vercel/AWS Secrets Manager)
  - Returns database URLs for configuration
  - Eliminates manual credential management

**Security Note**: Database credentials should be stored in secrets manager, not .env files in production.

---

## Step 5: Update Tenant Creation Script

**Action**: Add tenant to the `scripts/create-tenants.ts` script

**Manual Steps**:

1. Open `scripts/create-tenants.ts`
2. Add new tenant object to the `tenantsToCreate` array
3. Include name, slug, and references to environment variables

**File Location**: `scripts/create-tenants.ts`

**Code Pattern**:

```typescript
{
  name: 'Whereoware',
  slug: 'whereoware',
  databaseUrl: process.env.WHEREOWARE_DATABASE_URL,
  databaseUrlUnpooled: process.env.WHEREOWARE_DATABASE_URL_UNPOOLED,
}
```

**Automation Potential**:

- ⭐⭐⭐⭐ **Very High** - Could eliminate this script entirely by:
  - Creating a tenant provisioning API endpoint
  - Accepting tenant details via API call
  - Directly inserting into database
  - No need for script updates or deployments

**Alternative Approach**: Create an admin UI with a "Add New Tenant" form that makes API calls to create tenant records.

---

## Step 6: Run Tenant Creation Script

**Action**: Execute the tenant creation script to add tenant record to main database

**Manual Steps**:

1. Run the script: `pnpm tsx scripts/create-tenants.ts`
2. Verify tenant was created successfully
3. Note the tenant ID generated

**Command**:

```bash
pnpm tsx scripts/create-tenants.ts
```

**Expected Output**:

```
✅ Created tenant: Whereoware (whereoware)
```

**Automation Potential**:

- ⭐⭐⭐⭐ **Very High** - Replaced by API endpoint from Step 5
- Could be part of a larger "tenant onboarding" workflow

---

## Step 7: Update and Run Database Migrations

**Action**: Add tenant to migration script and run migrations on the new tenant's PostgreSQL database

**Manual Steps**:

1. Open `scripts/migrate-tenant-databases.ts`
2. Add the new tenant to the `tenants` array with its database URL environment variables:
   ```typescript
   {
     name: 'Whereoware',
     slug: 'whereoware',
     url: process.env.WHEREOWARE_DATABASE_URL_UNPOOLED,
   }
   ```
3. Run migration script: `pnpm tsx scripts/migrate-tenant-databases.ts`
4. Script runs all pending migrations on all tenant databases, including the new one
5. Verify migrations completed successfully for the new tenant

**File Location**: `scripts/migrate-tenant-databases.ts`

**Command**:

```bash
pnpm tsx scripts/migrate-tenant-databases.ts
```

**Expected Output**:

```
🚀 Starting tenant database migrations...

🔧 Migrating Whereoware database...
✅ Whereoware migration completed

✨ Tenant database migrations complete!
   ✅ Success: 5
   ❌ Failed: 0
   ⚠️  Skipped: 0
```

**Important Note**: This script must be updated to include the new tenant, or the migrations won't run on the new database. The script runs **both** the main migrations (`lib/db/migrations/`) and tenant-specific migrations (`lib/db/migrations/tenant/`).

**Automation Potential**:

- ⭐⭐⭐⭐ **Very High** - Could create a database management microservice that:
  - Automatically runs migrations when tenant database is created
  - Discovers tenants from database rather than hardcoded list
  - Tracks migration status per tenant
  - Provides rollback capabilities
  - Sends notifications on migration success/failure
  - Could be triggered automatically after Step 6

**Alternative Approach**: Query the `Tenant` table to discover all tenants dynamically rather than maintaining a hardcoded list. This eliminates the need to update the script for each new tenant.

---

## Step 8: Initialize Organization Settings

**Action**: Initialize the org settings table in the tenant database

**Manual Steps**:

1. Run initialization script with tenant's database URL
2. Verify org settings record was created

**Command**:

```bash
pnpm tsx scripts/initialize-org-settings.ts "$WHEREOWARE_DATABASE_URL"
```

**Expected Output**:

```
✅ Successfully initialized org settings!
   ID: <uuid>
```

**Automation Potential**:

- ⭐⭐⭐⭐ **Very High** - Could be automated by:
  - Including in migration scripts as a seed/default data step
  - Auto-creating during tenant database setup
  - Part of the database management microservice from Step 7

**Alternative Approach**: Create a Drizzle seed script that runs after migrations.

---

## Step 9: Set Organization Branding (Optional)

**Action**: Populate org settings with branding and suggested actions from brand config

**Manual Steps**:

1. Create a script to set branding (similar to `scripts/set-asnt-branding.ts`)
2. Script should read from `lib/brands.ts` and populate tenant database
3. Run the script with tenant slug

**Example Script Structure**:

```typescript
// scripts/set-{tenant}-branding.ts
import { BRANDS } from "@/lib/brands";
const brandConfig = BRANDS["whereoware"];
// Update org settings with prompt and suggestedActions
```

**Command**:

```bash
pnpm tsx scripts/set-whereoware-branding.ts
```

**Automation Potential**:

- ⭐⭐⭐⭐⭐ **Extremely High** - Could completely eliminate this step by:
  - Storing brand config in database from the start (Step 3)
  - Reading from single source of truth
  - Providing admin UI to manage branding per tenant
  - No need for separate sync scripts

**Critical Note**: This is a symptom of storing brand config in code (`lib/brands.ts`) vs database. Moving to database-first approach eliminates this entire step.

---

## Step 10: Update GraphRAG Tenant Mapping

**Action**: Add tenant to the GraphRAG API tenant mapping function

**⚠️ CRITICAL SECURITY STEP**: Failing to update this mapping causes a data leak where queries return data from the wrong tenant!

**Manual Steps**:

1. Open `lib/graphrag/api.ts`
2. Find the `brandIdToTenant()` function
3. Add a case for the new tenant in the switch statement
4. Map the brandId to the exact tenant name used in Neo4j

**File Location**: `lib/graphrag/api.ts`

**Code to Add**:

```typescript
case 'whereoware':
  return 'whereoware';
```

**Complete Function Should Look Like**:

```typescript
export function brandIdToTenant(id?: BrandId): string {
  switch (id) {
    case "letsgobegreat":
      return "lets_go_be_great";
    case "usi":
      return "usi";
    case "osaic":
      return "osaic";
    case "asnt":
      return "asnt";
    case "whereoware":
      return "whereoware";
    default:
      // SECURITY: Throw error instead of defaulting to prevent data leaks
      throw new Error(`Unknown tenant: ${id}`);
  }
}
```

**What This Function Does**:

- Maps the UI brand identifier to the Neo4j tenant property value
- Must match exactly what was used during data ingestion
- Used to filter GraphRAG queries to the correct tenant's data

**Security Impact**:

- ⚠️ **WITHOUT THIS STEP**: Queries will return data from the default tenant (data leak!)
- ✅ **WITH THIS STEP**: Queries are properly isolated to the correct tenant

**Common Mistakes**:

- Tenant name doesn't match Neo4j property (e.g., 'whereoware' vs 'Whereoware')
- Forgetting this step entirely (causing data leak to default tenant)
- Not verifying tenant isolation after adding

**Verification**:
After updating, query the GraphRAG API and check the response:

- `tenant` field should match your new tenant name
- `sources` URLs should be from your tenant's domain
- No data from other tenants should appear

**Automation Potential**:

- ⭐⭐⭐⭐⭐ **Extremely High** - This should NEVER be manual:
  - Auto-generate this mapping from the brands configuration
  - Use TypeScript to enforce exhaustive switch cases
  - Add runtime validation that throws errors for unmapped tenants
  - Include in CI/CD tests to catch missing mappings
  - Part of tenant provisioning API

**Alternative Approach**:

- Store tenant name mappings in database
- Query mapping dynamically at runtime
- Eliminate code changes for new tenants
- TypeScript ensures all BrandId values are handled

---

## Step 11: Update Cloud Function Configuration

**Action**: Update the Google Cloud Function to recognize the new tenant

**Manual Steps**:

1. Navigate to Cloud Function source: `../ingestion-2/storyshift_ingestion_pipeline/cloud_functions/structured_graphRAG/main.py`
2. Review the `ALLOWED_ORIGINS` list (lines 51-52)
3. If needed, add the tenant's domain to allowed origins
4. **Note**: The Cloud Function uses tenant isolation via the `tenant` parameter in Neo4j queries, so no code changes are typically needed
5. Redeploy the Cloud Function if CORS origins were updated

**File Location**: `../ingestion-2/storyshift_ingestion_pipeline/cloud_functions/structured_graphRAG/main.py`

**Current CORS Config**:

```python
ALLOWED_ORIGINS = ['https://www.resumerevival.xyz', 'http://localhost:3000', 'https://app.resumerevival.xyz']
```

**Automation Potential**:

- ⭐⭐⭐ **High** - Could create a cloud function management microservice that:
  - Dynamically loads CORS origins from database
  - Updates function configuration via API
  - Triggers redeployment automatically
  - Stores function configuration in database

**Alternative Approach**:

- Use environment variables for CORS origins, loaded from Secrets Manager
- Implement wildcard CORS with subdomain validation
- Use API Gateway with dynamic CORS configuration

**Important Note**: The Cloud Function already supports multi-tenancy through the `company` or `tenant` parameter in the request body. It queries Neo4j filtering by `n.tenant = $tenant`. As long as the tenant name in Neo4j matches the tenant slug, no code changes are needed.

---

## Step 11: Deploy Application Changes

**Action**: Deploy updated code to production (Vercel)

**Manual Steps**:

1. Commit all changes to git
2. Push to repository
3. Vercel automatically deploys on push to main branch
4. Verify deployment succeeded
5. Check deployment logs for any errors

**Commands**:

```bash
git add .
git commit -m "Add whereoware tenant configuration"
git push origin main
```

**Automation Potential**:

- ⭐⭐ **Medium** - Already mostly automated via CI/CD
- Could enhance with:
  - Automated testing before deployment
  - Gradual rollout/canary deployments
  - Automated rollback on errors
  - Integration tests for new tenant

---

## Step 12: Update Tenant-Specific Neo4j Credentials (If Needed)

**Action**: If tenant uses dedicated Neo4j instance, set credentials

**Manual Steps**:

1. Run the Neo4j credentials script: `pnpm tsx scripts/set-tenant-neo4j-credentials.ts`
2. Provide tenant slug, URI, username, password, and database name
3. Credentials are encrypted and stored in main database

**Command**:

```bash
# For dedicated instance
pnpm tsx scripts/set-tenant-neo4j-credentials.ts whereoware neo4j+s://xxxxx.databases.neo4j.io neo4j password neo4j

# For shared instance (no action needed)
# The app falls back to shared credentials from .env.local
```

**Automation Potential**:

- ⭐⭐⭐⭐ **Very High** - Could create a Neo4j management microservice that:
  - Provisions new Neo4j Aura instances via API
  - Configures tenant isolation
  - Stores credentials in secrets manager
  - Configures network security rules
  - Provides monitoring and alerting

**Note**: For whereoware, using shared instance with tenant isolation, so this step is not needed.

---

## Step 13: Troubleshoot Migration Issues (If Needed)

**Action**: If migrations fail or columns are missing, manually fix the schema

**Common Issue**: The `tenantId` column may not be created properly on the Chat table during migrations, causing errors like:

```
Error [PostgresError]: column "tenantId" does not exist
```

**Manual Steps**:

1. Create a schema fix script (or use `scripts/fix-whereoware-schema.ts` as template)
2. The script should:
   - Check if the `tenantId` column exists
   - Add the column if missing: `ALTER TABLE "Chat" ADD COLUMN IF NOT EXISTS "tenantId" uuid`
   - Create an index: `CREATE INDEX IF NOT EXISTS "Chat_tenantId_idx" ON "Chat"("tenantId")`
3. Run the fix script with the tenant's database URL

**Command**:

```bash
# Using the fix script
pnpm tsx scripts/fix-whereoware-schema.ts

# Or run directly with psql
psql "$WHEREOWARE_DATABASE_URL_UNPOOLED" -c 'ALTER TABLE "Chat" ADD COLUMN IF NOT EXISTS "tenantId" uuid;'
psql "$WHEREOWARE_DATABASE_URL_UNPOOLED" -c 'CREATE INDEX IF NOT EXISTS "Chat_tenantId_idx" ON "Chat"("tenantId");'
```

**Expected Output**:

```
🔧 Fixing Whereoware database schema...
Adding tenantId column to Chat table...
✅ Added tenantId column
Creating index on tenantId...
✅ Created index

✨ Schema fix completed successfully!
   Column: tenantId
   Type: uuid
```

**Root Cause**: This issue can occur when:

- Drizzle migrations don't run properly on initial database setup
- Migration order issues
- The migration script list isn't updated before running migrations
- Database permissions issues

**Prevention**:

- Always update `scripts/migrate-tenant-databases.ts` BEFORE running migrations (Step 7)
- Verify migration output shows successful completion
- Run `scripts/migrate-tenant-databases.ts` again after adding the tenant to the list

**Automation Potential**:

- ⭐⭐⭐⭐ **Very High** - Could add schema validation:
  - Post-migration schema verification script
  - Automatic schema repair for known issues
  - Better error messages pointing to fix scripts
  - Health check endpoint that validates tenant database schema

---

## Step 14: Sync Users to Tenant Database

**Action**: Copy user records from main database to tenant database

**Why Needed**: The tenant database has its own `User` table that stores user records for foreign key relationships. Users who have access to the tenant need to exist in both the main database AND the tenant database.

**Manual Steps**:

1. Create a user sync script (or use `scripts/sync-users-to-whereoware.ts` as template)
2. The script should:
   - Query the main database for users with access to the tenant
   - Check if each user exists in the tenant database
   - Insert missing users into the tenant database
3. Run the sync script

**Command**:

```bash
pnpm tsx scripts/sync-users-to-whereoware.ts
```

**Expected Output**:

```
🔄 Syncing users to Whereoware database...

Found 2 users with access to whereoware

✅ Added user: demo@storyshift.ai
✅ Added user: admin@storyshift.ai

✨ User sync completed successfully!
```

**Common Issue**: Forgetting this step causes foreign key constraint errors:

```
Error [PostgresError]: insert or update on table "Chat" violates foreign key constraint "Chat_userId_User_id_fk"
Detail: Key (userId)=(...) is not present in table "User".
```

**When to Run**:

- After adding users to the tenant (via set-org-admins script)
- After adding new team members to the tenant
- Periodically to ensure user records stay in sync

**Automation Potential**:

- ⭐⭐⭐⭐⭐ **Extremely High** - This is a perfect candidate for automation:
  - Trigger automatically when users are added to tenant via UserTenant table
  - Database trigger or application-level hook
  - Event-driven architecture (user added → sync to tenant DB)
  - Eliminate manual sync scripts entirely
  - Part of user management microservice

**Alternative Approach**:

- Use database views or foreign data wrappers to avoid duplicating user data
- Implement application-level user resolution that checks main DB
- Event-driven sync via message queue (Kafka, RabbitMQ)

---

## Step 15: Test Tenant Configuration

**Action**: Verify the tenant is fully operational

**Manual Steps**:

1. Navigate to application: `http://localhost:3000` or production URL
2. Select whereoware from brand selector
3. Verify logo, colors, and suggested actions display correctly
4. Test a query to ensure GraphRAG returns whereoware-specific data
5. Verify Neo4j queries are properly filtered by tenant
6. Check that tenant database tables are accessible

**Test Checklist**:

- [ ] Logo displays correctly
- [ ] Brand colors applied
- [ ] Suggested actions appear (4 buttons)
- [ ] Query returns tenant-specific knowledge graph data
- [ ] Citations link to whereoware.com URLs
- [ ] No cross-tenant data leakage
- [ ] User can create account and authenticate
- [ ] User sees only whereoware tenant in their scope

**Automation Potential**:

- ⭐⭐⭐⭐ **Very High** - Could create automated testing suite:
  - E2E tests for new tenant functionality
  - Visual regression testing for branding
  - GraphRAG query validation
  - Multi-tenant isolation tests
  - Performance testing

---

## Summary: Automation Opportunities

### High Priority (⭐⭐⭐⭐⭐)

1. **Move Brand Config to Database** - Eliminate Steps 3 and 9, enable dynamic updates
2. **Tenant Provisioning API** - Replace Steps 5, 6, 7, 8 with single API call
3. **Database Management Service** - Auto-provision, migrate, and seed tenant databases
4. **Secrets Management** - Store all credentials in secrets manager, not .env files

### Medium Priority (⭐⭐⭐⭐)

1. **Asset Management Service** - Handle logo uploads and optimization (Step 2)
2. **Neo4j Management Service** - Provision and configure Neo4j instances (Step 12)
3. **Configuration API** - Centralized config management for all tenant settings
4. **Automated Testing** - Validate tenant setup automatically (Step 13)

### Nice to Have (⭐⭐⭐)

1. **Neo4j Tenant Discovery** - Auto-detect tenant names from ingestion (Step 1)
2. **Cloud Function Config Management** - Dynamic CORS and config updates (Step 10)
3. **Admin UI** - Web interface for managing all tenant operations

### Already Automated (⭐⭐)

1. **Deployment Pipeline** - Vercel auto-deploys on git push (Step 11)

---

## Microservice Architecture Recommendation

To fully automate tenant onboarding, consider these microservices:

### 1. Tenant Provisioning Service

**Responsibilities**:

- Accept tenant registration via API
- Provision PostgreSQL database (Neon API)
- Run migrations and seed data
- Create tenant record in main database
- Store credentials in secrets manager
- Trigger downstream services

**API Endpoints**:

- `POST /tenants` - Create new tenant
- `GET /tenants/{id}` - Get tenant details
- `PUT /tenants/{id}` - Update tenant
- `DELETE /tenants/{id}` - Remove tenant

### 2. Configuration Management Service

**Responsibilities**:

- Store all tenant configurations in database
- Manage brand assets (logos, colors, prompts)
- Provide API for reading/updating config
- Validate configuration schemas
- Version control for config changes

**API Endpoints**:

- `GET /tenants/{id}/config` - Get tenant config
- `PUT /tenants/{id}/config` - Update config
- `GET /tenants/{id}/branding` - Get branding
- `PUT /tenants/{id}/branding` - Update branding

### 3. Asset Management Service

**Responsibilities**:

- Accept logo uploads
- Validate and optimize images
- Store in cloud storage (Vercel Blob/S3)
- Serve via CDN
- Handle multiple file formats

**API Endpoints**:

- `POST /assets/upload` - Upload asset
- `GET /assets/{id}` - Retrieve asset
- `DELETE /assets/{id}` - Delete asset

### 4. Database Management Service

**Responsibilities**:

- Run migrations across all tenant databases
- Track migration status
- Handle rollbacks
- Monitor database health
- Automated backups

**API Endpoints**:

- `POST /migrations/run` - Run pending migrations
- `GET /migrations/status` - Check migration status
- `POST /migrations/rollback` - Rollback migration

### 5. Neo4j Management Service

**Responsibilities**:

- Provision Neo4j instances (Aura API)
- Configure tenant isolation
- Verify tenant data ingestion
- Monitor query performance
- Manage credentials

**API Endpoints**:

- `POST /neo4j/provision` - Provision instance
- `GET /neo4j/tenants/{id}` - Get tenant Neo4j status
- `POST /neo4j/verify` - Verify tenant data

---

## Quick Reference: Steps by Category

### Code Changes

- Step 3: Update `lib/brands.ts`
- Step 5: Update `scripts/create-tenants.ts`
- Step 10: Update Cloud Function (rarely needed)

### File Operations

- Step 2: Copy logo to `public/images/`

### Environment Configuration

- Step 4: Add to `.env.local`

### Script Execution

- Step 6: `pnpm tsx scripts/create-tenants.ts`
- Step 7: `pnpm tsx scripts/migrate-tenant-databases.ts`
- Step 8: `pnpm tsx scripts/initialize-org-settings.ts "$TENANT_DATABASE_URL"`
- Step 9: `pnpm tsx scripts/set-{tenant}-branding.ts` (optional)
- Step 12: `pnpm tsx scripts/set-tenant-neo4j-credentials.ts` (if dedicated instance)

### Verification

- Step 1: Check Neo4j tenant name
- Step 13: Test tenant functionality

### Deployment

- Step 11: Git commit and push for Vercel auto-deploy

---

## Estimated Time to Add a Tenant

**Manual Process (Current)**:

- Code changes: 15-20 minutes
- Script execution: 5-10 minutes
- Testing: 10-15 minutes
- Total: ~30-45 minutes per tenant

**With Full Automation (Target)**:

- Fill out web form: 5 minutes
- Automated provisioning: 5-10 minutes (background)
- Total: ~5 minutes of human time

**Time Savings**: ~85-90% reduction in manual effort

---

## Notes for Implementation Team

1. **Priority 1**: Move brand configurations to database

   - Adds flexibility for tenant admins
   - Eliminates code deployments for config changes
   - Reduces error-prone manual steps

2. **Priority 2**: Create tenant provisioning API

   - Single endpoint to create fully configured tenant
   - Orchestrates database, migrations, config
   - Returns tenant ready for use

3. **Priority 3**: Build admin UI

   - Web interface for tenant management
   - Drag-and-drop logo upload
   - Color picker for brand colors
   - Form for prompts and actions

4. **Security**: All credentials must move to secrets manager

   - Never store passwords in .env files in production
   - Use Vercel Environment Variables for secrets
   - Implement credential rotation

5. **Monitoring**: Add observability for tenant operations
   - Track tenant provisioning success/failures
   - Monitor query performance per tenant
   - Alert on tenant-specific issues

---

## Document Version

**Version**: 1.0  
**Date**: 2025-01-22  
**Author**: Automated documentation from Whereoware tenant addition  
**Next Review**: After adding next tenant to capture any missed steps
