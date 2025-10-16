# Security Checklist for Multi-Tenant Application

This document outlines all security measures implemented and recommendations for production deployment.

## ✅ Currently Implemented

### Authentication & Authorization

- ✅ OAuth 2.0 authentication (Okta & Auth0)
- ✅ Session-based authentication with Auth.js
- ✅ API key authentication for server-to-server
- ✅ User ownership verification before updates/deletes
- ✅ Tenant membership validation
- ✅ Guest user support with limited permissions

### Data Isolation

- ✅ Physical isolation (separate databases per tenant)
- ✅ Logical isolation (userId filtering within tenant)
- ✅ Database connection routing per tenant
- ✅ Connection caching with security considerations
- ✅ Query parameterization (prevents SQL injection)

### Session Security

- ✅ Secure session token generation
- ✅ Tenant context in session
- ✅ Session validation on each request
- ✅ HttpOnly cookies (Auth.js default)
- ✅ Secure cookies (Auth.js default in production)

### API Security

- ✅ Authentication required for protected routes
- ✅ Tenant validation in API requests
- ✅ Error messages don't leak sensitive data
- ✅ CORS handled by Next.js

### Attack Prevention

- ✅ SQL injection prevention (parameterized queries)
- ✅ IDOR protection (ownership verification)
- ✅ Parameter tampering prevention
- ✅ Cross-tenant attack prevention
- ✅ URL injection prevention
- ✅ XSS protection (React escaping + Next.js)
- ✅ CSRF protection (Next.js built-in)

### Testing

- ✅ 78 comprehensive unit tests
- ✅ Security-focused test coverage
- ✅ Edge case testing

## ⚠️ Recommended Additions

### 1. Rate Limiting (HIGH PRIORITY)

**Status**: Partially implemented (message count check exists)
**Risk**: Brute force attacks, API abuse
**Implementation**:

```typescript
// Add to middleware.ts or create lib/rate-limiter.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Create rate limiter
const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "10 s"), // 10 requests per 10 seconds
});

// In middleware or API routes
const { success, remaining } = await ratelimit.limit(identifier);
if (!success) {
  return new Response("Too Many Requests", { status: 429 });
}
```

**Recommendation**:

- Login attempts: 5 per 15 minutes per IP
- API calls: 100 per minute per user
- Tenant switching: 10 per minute per user

### 2. Audit Logging (HIGH PRIORITY)

**Status**: Not implemented
**Risk**: No forensics for security incidents
**Implementation**:

```typescript
// lib/audit-log.ts
export async function logSecurityEvent({
  userId,
  tenantId,
  action,
  resource,
  ipAddress,
  userAgent,
  success,
  details,
}: AuditLogEntry) {
  await db.insert(auditLog).values({
    userId,
    tenantId,
    action, // 'login', 'tenant_switch', 'chat_delete', etc.
    resource,
    ipAddress,
    userAgent,
    success,
    details: JSON.stringify(details),
    timestamp: new Date(),
  });
}
```

**Log These Events**:

- Authentication (success/failure)
- Tenant switching
- Data access (especially cross-tenant attempts)
- Permission changes
- Data deletion
- Failed authorization attempts

### 3. Input Validation & Sanitization (MEDIUM PRIORITY)

**Status**: Basic validation exists, needs enhancement
**Risk**: Injection attacks, data corruption
**Implementation**:

```typescript
// lib/validation.ts
import { z } from "zod";

export const chatMessageSchema = z.object({
  content: z.string().min(1).max(10000).trim(),
  chatId: z.string().uuid(),
});

export const tenantSlugSchema = z.enum(["usi", "osaic", "letsgobegreat"]);

// In API routes
const validated = chatMessageSchema.parse(request.body);
```

**Validate**:

- All user inputs
- File uploads
- URL parameters
- Query strings
- Request bodies

### 4. Session Timeout & Expiration (MEDIUM PRIORITY)

**Status**: Auth.js default (30 days), should be shorter
**Risk**: Stolen sessions remain valid too long
**Implementation**:

```typescript
// auth.config.ts
export default {
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
    updateAge: 60 * 60, // Refresh every hour
  },
  callbacks: {
    async jwt({ token, user }) {
      // Add session timeout logic
      if (token.exp && Date.now() >= token.exp * 1000) {
        return null; // Force re-login
      }
      return token;
    },
  },
};
```

**Recommendation**:

- Regular users: 8 hours
- Admin users: 4 hours
- Idle timeout: 30 minutes
- Force re-auth for sensitive operations

### 5. Password Policies (MEDIUM PRIORITY)

**Status**: Basic hashing implemented, no policy enforcement
**Risk**: Weak passwords compromise accounts
**Implementation**:

```typescript
// lib/password-policy.ts
export function validatePassword(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 12) {
    errors.push("Password must be at least 12 characters");
  }
  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain uppercase letter");
  }
  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain lowercase letter");
  }
  if (!/[0-9]/.test(password)) {
    errors.push("Password must contain number");
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push("Password must contain special character");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Check against breached passwords (optional)
import { pwnedPassword } from "hibp";
const breached = await pwnedPassword(password);
if (breached > 0) {
  errors.push("Password has been compromised in a data breach");
}
```

### 6. Multi-Factor Authentication (MEDIUM PRIORITY)

**Status**: Not implemented
**Risk**: Stolen credentials provide full access
**Recommendation**: Use OAuth provider's MFA features (Okta/Auth0 support MFA)

**Implementation**:

```typescript
// Enforce MFA in auth.config.ts
callbacks: {
  async signIn({ user, account }) {
    if (user.type === 'admin' && !account.mfa_verified) {
      return false; // Reject login without MFA
    }
    return true;
  },
}
```

### 7. Database Connection Security (HIGH PRIORITY)

**Status**: Using connection strings from DB, needs rotation
**Risk**: Leaked credentials = full database access

**Recommendations**:

- ✅ Store connection strings in central DB (implemented)
- ⚠️ Encrypt connection strings at rest
- ⚠️ Rotate credentials quarterly
- ⚠️ Use connection pooling (implemented)
- ⚠️ Limit database user permissions (read/write only, no DDL)
- ✅ Use SSL for all database connections (Neon default)

**Implementation**:

```typescript
// Encrypt database URLs before storing
import { encrypt, decrypt } from "./encryption";

const encryptedUrl = encrypt(databaseUrl, process.env.DB_ENCRYPTION_KEY);
await db.insert(tenant).values({
  databaseUrl: encryptedUrl,
  // ...
});

// Decrypt when retrieving
const decryptedUrl = decrypt(tenant.databaseUrl, process.env.DB_ENCRYPTION_KEY);
```

### 8. Environment Variable Security (HIGH PRIORITY)

**Status**: Using .env.local (not committed), needs improvement
**Risk**: Leaked env vars = system compromise

**Recommendations**:

- ✅ Never commit .env files (implemented)
- ✅ Use .env.example template (implemented)
- ⚠️ Use secrets manager in production (AWS Secrets Manager, Vercel Environment Variables)
- ⚠️ Rotate secrets regularly
- ⚠️ Separate secrets per environment (dev/staging/prod)
- ⚠️ Use different database credentials per environment

### 9. Content Security Policy Headers (MEDIUM PRIORITY)

**Status**: Not configured
**Risk**: XSS attacks, data exfiltration

**Implementation**:

```typescript
// next.config.ts
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: `
      default-src 'self';
      script-src 'self' 'unsafe-eval' 'unsafe-inline';
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: https:;
      font-src 'self' data:;
      connect-src 'self' https://api.openai.com;
      frame-ancestors 'none';
    `
      .replace(/\s{2,}/g, " ")
      .trim(),
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

export default {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};
```

### 10. IP Allowlisting for Admin Operations (LOW PRIORITY)

**Status**: Not implemented
**Risk**: Admin operations from compromised accounts

**Implementation**:

```typescript
// middleware.ts
const ADMIN_ALLOWED_IPS = process.env.ADMIN_ALLOWED_IPS?.split(",") || [];

if (isAdminRoute && ADMIN_ALLOWED_IPS.length > 0) {
  const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0];
  if (!ADMIN_ALLOWED_IPS.includes(clientIp)) {
    return new Response("Forbidden", { status: 403 });
  }
}
```

### 11. File Upload Security (if implemented)

**Status**: Not applicable (no file uploads currently)
**Future Risk**: Malicious file uploads

**If Implementing File Uploads**:

- Validate file types (whitelist, not blacklist)
- Scan for malware
- Limit file sizes
- Store files outside web root
- Use signed URLs for access
- Generate unique filenames
- Check file content (not just extension)

### 12. API Response Security (MEDIUM PRIORITY)

**Status**: Basic implementation, needs enhancement
**Risk**: Information disclosure

**Best Practices**:

```typescript
// Don't return sensitive fields
const sanitizedUser = {
  id: user.id,
  email: user.email,
  // Don't include: password, oauthId, internal IDs
};

// Use consistent error messages
return Response.json(
  { error: "Authentication required" }, // Not "User not found"
  { status: 401 }
);

// Don't expose stack traces in production
if (process.env.NODE_ENV === "production") {
  return Response.json({ error: "Internal server error" }, { status: 500 });
}
```

## 🔄 Ongoing Security Practices

### Regular Security Audits

- [ ] Quarterly dependency updates (`pnpm update`)
- [ ] Monthly security patch reviews
- [ ] Annual penetration testing
- [ ] Quarterly access review (remove inactive users)

### Monitoring & Alerting

- [ ] Set up error tracking (Sentry, Datadog)
- [ ] Monitor failed login attempts
- [ ] Alert on unusual API usage patterns
- [ ] Track tenant switching frequency
- [ ] Monitor database connection failures

### Incident Response Plan

- [ ] Document security incident procedures
- [ ] Define escalation paths
- [ ] Establish communication protocols
- [ ] Regular incident response drills

### Dependency Security

- [ ] Use `pnpm audit` regularly
- [ ] Enable Dependabot alerts
- [ ] Review third-party packages before adding
- [ ] Keep dependencies up to date
- [ ] Use lock files (pnpm-lock.yaml committed)

### Backup & Recovery

- [ ] Regular database backups (Neon auto-backup enabled)
- [ ] Test restore procedures quarterly
- [ ] Document recovery time objectives (RTO)
- [ ] Document recovery point objectives (RPO)

## 📋 Pre-Production Checklist

Before deploying to production, verify:

### Environment

- [ ] All secrets in environment variables (not code)
- [ ] Production database credentials set
- [ ] OAuth redirect URLs configured for production domain
- [ ] API keys rotated from development
- [ ] Database backups enabled
- [ ] SSL/TLS certificates valid

### Configuration

- [ ] Session timeout configured (8 hours max)
- [ ] Rate limiting enabled
- [ ] Audit logging enabled
- [ ] Security headers configured
- [ ] Error tracking integrated
- [ ] CORS properly configured

### Access Control

- [ ] Admin users properly designated
- [ ] Test user accounts removed
- [ ] API keys documented and stored securely
- [ ] Database user permissions restricted
- [ ] Tenant memberships verified

### Testing

- [ ] All unit tests passing (78/78)
- [ ] Security tests passing
- [ ] Load testing completed
- [ ] Penetration testing completed
- [ ] OAuth flow tested end-to-end

### Documentation

- [ ] Security policies documented
- [ ] Incident response plan created
- [ ] Runbook for common issues
- [ ] API authentication docs updated
- [ ] User onboarding guide created

## 🚨 Security Incident Response

If a security incident occurs:

1. **Immediate Actions**

   - Disable compromised accounts
   - Rotate all credentials
   - Review audit logs
   - Isolate affected systems

2. **Assessment**

   - Determine scope of breach
   - Identify affected users/tenants
   - Document timeline
   - Preserve evidence

3. **Mitigation**

   - Patch vulnerabilities
   - Reset affected user passwords
   - Notify affected users (if required by law)
   - Update security measures

4. **Post-Incident**
   - Conduct post-mortem
   - Update security procedures
   - Implement preventive measures
   - Train team on lessons learned

## 📞 Security Contacts

- **Security Lead**: [TO BE ASSIGNED]
- **Incident Response**: [TO BE ASSIGNED]
- **Legal/Compliance**: [TO BE ASSIGNED]

## 🔗 References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Next.js Security Best Practices](https://nextjs.org/docs/advanced-features/security-headers)
- [Auth.js Security](https://authjs.dev/getting-started/security)
- [Neon Security](https://neon.tech/docs/security/security-overview)
- [OAuth 2.0 Security Best Practices](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-security-topics)
