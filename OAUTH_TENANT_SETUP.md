# OAuth Authentication & Multi-Tenant Setup Guide

This document describes the OAuth authentication system and multi-tenant architecture implemented in this application.

## 🔐 Authentication System

### OAuth Providers Configured

The application supports three authentication methods:

1. **Email/Password (Credentials)**

   - Traditional username/password authentication
   - Passwords are hashed using bcrypt

2. **Okta OAuth**

   - Enterprise SSO provider
   - Configured via environment variables

3. **Auth0 OAuth**
   - Modern authentication platform
   - Supports social logins and enterprise connections

### Session Management

Sessions include:

- User ID and email
- User type (guest, regular)
- OAuth metadata (appMetadata, userMetadata)
- Session is maintained via NextAuth v5

## 🏢 Multi-Tenant Architecture

### Database Schema

#### Tenant Table

```sql
CREATE TABLE "Tenant" (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### UserTenant Junction Table

```sql
CREATE TABLE "UserTenant" (
  user_id UUID REFERENCES "User"(id),
  tenant_id UUID REFERENCES "Tenant"(id),
  role VARCHAR (admin|member|viewer) DEFAULT 'member',
  created_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (user_id, tenant_id)
);
```

#### Updated User Table

```sql
CREATE TABLE "User" (
  id UUID PRIMARY KEY,
  email VARCHAR(64) NOT NULL,
  password VARCHAR(64),
  oauth_provider VARCHAR(32) DEFAULT 'credentials',
  oauth_id VARCHAR(255),
  app_metadata JSON,
  user_metadata JSON,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Data Isolation

**Key Principles:**

1. **Tenant Filtering**: All data queries MUST include tenant_id filter
2. **User-Tenant Association**: Users can belong to multiple tenants
3. **Role-Based Access**: Different roles per tenant (admin, member, viewer)
4. **Session Context**: Active tenant_id stored in session

### Security Measures

✅ **Implemented:**

- OAuth provider validation
- Password hashing with bcrypt
- Session encryption via AUTH_SECRET
- API key authentication for service-to-service calls
- Parameterized database queries (SQL injection protection)

🔒 **Required for Production:**

- Tenant ID validation in all data access queries
- Row-level security policies
- Rate limiting on authentication endpoints
- Audit logging for tenant switching
- CSRF protection (handled by NextAuth)

## 📁 Key Files

### Authentication

- `app/(auth)/auth.ts` - NextAuth configuration with OAuth providers
- `app/(auth)/auth.config.ts` - Auth configuration
- `app/(auth)/actions.ts` - Login/register server actions
- `app/(auth)/login/page.tsx` - Login UI with OAuth buttons
- `lib/db/queries.ts` - Contains `getOrCreateOAuthUser()` function

### Database

- `lib/db/schema.ts` - Drizzle ORM schema with tenant tables
- `lib/db/migrations/` - Database migration files

### Middleware

- `middleware.ts` - Route protection and authentication checks

### Tests

- `tests/unit/auth-tenant.test.ts` - Comprehensive authentication and tenant isolation tests

## 🚀 Setup Instructions

### 1. Environment Variables

Add to `.env.local`:

```bash
# OAuth - Okta
AUTH_USE_OKTA=true
AUTH_OKTA_ID=your_okta_client_id
AUTH_OKTA_SECRET=your_okta_secret
AUTH_OKTA_ISSUER=https://your-domain.okta.com/oauth2/your_issuer

# OAuth - Auth0
AUTH_USE_AUTH0=true
AUTH_AUTH0_ID=your_auth0_client_id
AUTH_AUTH0_SECRET=your_auth0_secret
AUTH_AUTH0_ISSUER=https://your-tenant.auth0.com

# Public flags (for client-side button visibility)
NEXT_PUBLIC_AUTH_USE_OKTA=true
NEXT_PUBLIC_AUTH_USE_AUTH0=true

# Auth Secret (generate with: openssl rand -base64 32)
AUTH_SECRET=your_secret_here
```

### 2. Database Migration

Generate and run migrations:

```bash
# Generate migration from schema changes
pnpm db:generate

# Apply migrations to database
pnpm db:migrate
```

### 3. OAuth Provider Configuration

#### Okta Setup

1. Create application in Okta admin console
2. Set application type to "Web Application"
3. Add redirect URI: `http://localhost:3000/api/auth/callback/okta`
4. Note the Client ID and Client Secret

#### Auth0 Setup

1. Create application in Auth0 dashboard
2. Choose "Regular Web Application"
3. Add callback URL: `http://localhost:3000/api/auth/callback/auth0`
4. Configure allowed logout URLs and origins
5. Copy Client ID and Client Secret

### 4. Testing

Run the test suite:

```bash
# Run all tests
pnpm test

# Run specific test file
pnpm test tests/unit/auth-tenant.test.ts
```

## 🔄 User Flow

### First-Time OAuth Login

1. User clicks "Sign in with Okta" or "Sign in with Auth0"
2. Redirected to OAuth provider
3. User authenticates with provider
4. Redirected back with OAuth profile
5. `getOrCreateOAuthUser()` creates new user record
6. Session established with user data

### Existing User OAuth Login

1. User authenticates with OAuth provider
2. System finds existing user by OAuth ID
3. Updates metadata if changed
4. Session established

### Existing Email/Password User Links OAuth

1. User with email/password account uses OAuth with same email
2. System finds existing user by email
3. Updates user record to include OAuth information
4. Both login methods now work for this user

## 🏗️ Future Enhancements

### Tenant Implementation (Phase 2)

- [ ] Create tenant management UI
- [ ] Implement tenant switcher component
- [ ] Add tenant context provider
- [ ] Update all queries to filter by active tenant
- [ ] Implement tenant-specific database connections
- [ ] Add tenant-specific Neo4j instances
- [ ] Create tenant onboarding flow

### Security Enhancements

- [ ] Implement rate limiting
- [ ] Add audit logging
- [ ] Setup monitoring/alerting for auth failures
- [ ] Implement MFA (Multi-Factor Authentication)
- [ ] Add session timeout configuration
- [ ] Implement refresh token rotation

### Multi-Tenant Features

- [ ] Tenant-specific branding
- [ ] Tenant usage analytics
- [ ] Tenant invitation system
- [ ] Tenant admin dashboard
- [ ] Cross-tenant data sharing (controlled)

## 📊 Test Coverage

The test suite (`tests/unit/auth-tenant.test.ts`) covers:

### Authentication Tests

- ✅ OAuth user creation on first login
- ✅ Linking OAuth to existing email accounts
- ✅ Metadata updates on subsequent logins
- ✅ Session management with OAuth metadata
- ✅ Guest user handling

### Tenant Isolation Tests

- ✅ User-tenant relationship creation
- ✅ Multiple tenant memberships
- ✅ Role differentiation per tenant
- ✅ Data access control by tenant
- ✅ Cross-tenant data protection
- ✅ Tenant switching behavior

### Middleware Protection Tests

- ✅ Unauthenticated user redirection
- ✅ Authenticated route access
- ✅ Public route access without auth
- ✅ Tenant membership validation
- ✅ API key authentication
- ✅ Session vs API key authorization

### Security Tests

- ✅ Tenant ID format validation
- ✅ SQL injection prevention
- ✅ Error message security (no data leaks)
- ✅ Rate limiting logic
- ✅ Query filtering requirements

## 🔧 Troubleshooting

### OAuth Login Fails

1. Verify environment variables are set correctly
2. Check OAuth provider configuration matches redirect URIs
3. Ensure AUTH_SECRET is set and valid
4. Check browser console for errors
5. Verify database migrations have been applied

### Session Not Persisting

1. Check AUTH_SECRET is consistent across deployments
2. Verify cookie settings in NextAuth config
3. Check browser cookie settings
4. Ensure HTTPS in production

### Tenant Data Visible to Wrong Users

1. Verify all queries include tenant_id filter
2. Check middleware tenant validation
3. Review UserTenant associations
4. Audit session tenant context

## 📝 API Routes

### Authentication Endpoints

- `GET
