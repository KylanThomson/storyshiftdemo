# Multi-Tenant Neo4j Database Setup

This guide explains how to configure separate Neo4j databases for individual tenants, providing complete database-level isolation for enhanced security.

## Overview

The system supports two modes of Neo4j configuration:

1. **Shared Instance** (Default): All tenants use a single Neo4j instance, isolated by a `tenant` property on nodes
2. **Separate Databases** (Enhanced Security): Each tenant gets their own dedicated Neo4j database instance

### When to Use Each Mode

**Shared Instance:**

- Development and testing environments
- Demo tenants with non-sensitive data
- Cost-effective for multiple small tenants
- Simpler management

**Separate Databases:**

- Production tenants with sensitive data
- Compliance requirements (HIPAA, GDPR, etc.)
- Enterprise customers requiring database-level isolation
- Complete security isolation between tenants

## Architecture

### Fallback Behavior

The system automatically falls back to the shared instance when tenant-specific credentials aren't configured:

```
1. Check if tenant has specific Neo4j credentials in database
   ├─ YES → Use tenant-specific Neo4j instance
   └─ NO  → Fall back to shared instance from environment variables
```

This means:

- Existing demo tenants automatically use the shared instance (no changes needed)
- New production tenants can be configured with dedicated instances
- Zero downtime migration path

### Security Features

- **Encrypted Credentials**: Tenant-specific Neo4j passwords are encrypted at rest using AES-256-GCM
- **Database-Level Isolation**: Each tenant's data resides in a completely separate Neo4j instance
- **Connection Pooling**: Reuses connections per tenant for performance
- **Backward Compatible**: Legacy code using the shared instance continues to work

## Setup Instructions

### Prerequisites

1. Node.js environment with access to your PostgreSQL database
2. Encryption key configured (see below)
3. Neo4j Aura account or self-hosted Neo4j instances for each tenant

### Step 1: Configure Encryption Key

Generate a secure encryption key for storing tenant passwords:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Add the key to your `.env.local`:

```bash
NEO4J_ENCRYPTION_KEY=your-generated-key-here
```

**⚠️ IMPORTANT**:

- Keep this key secure and backed up
- Never commit it to version control
- Losing this key means losing access to tenant credentials
- Use a secrets management service (e.g., AWS Secrets Manager) in production

### Step 2: Run Database Migration

Apply the database migration to add Neo4j credential fields:

```bash
# Using your preferred migration tool
pnpm drizzle-kit push
# OR
pnpm tsx lib/db/migrate.ts
```

This adds the following fields to the `Tenant` table:

- `neo4jUri` - Connection URI
- `neo4jUser` - Username
- `neo4jPassword` - Encrypted password
- `neo4jDatabase` - Database name

### Step 3: Provision Neo4j Instance for Tenant

For each production tenant, create a dedicated Neo4j Aura instance:

1. **Log into Neo4j Aura**: https://console.neo4j.io/
2. **Create New Instance**:

   - Click "New Instance"
   - Select appropriate tier (Professional or Enterprise for production)
   - Choose region close to your application servers
   - Note the credentials (shown only once!)

3. **Save Credentials**: Copy the connection URI, username, and password

### Step 4: Configure Tenant Credentials

Use the provided script to securely store tenant credentials:

```bash
pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> <uri> <user> <password> [database]
```

**Example:**

```bash
pnpm tsx scripts/set-tenant-neo4j-credentials.ts usi \
  neo4j+s://abc12345.databases.neo4j.io \
  neo4j \
  MySecurePassword123 \
  neo4j
```

The script will:

- Validate the tenant exists
- Encrypt the password
- Store credentials in the database
- Confirm successful configuration

### Step 5: Verify Configuration

The tenant will now automatically use their dedicated instance. You can verify by:

1. **Check Application Logs**: Look for messages like:

   ```
   Using tenant-specific Neo4j instance for tenant: usi
   ```

2. **Test Knowledge Graph**: Open the application and verify the knowledge graph loads correctly

3. **Monitor Neo4j Aura Console**: Check connection activity in the Neo4j Aura dashboard

## Managing Tenant Credentials

### Update Credentials

To update credentials (e.g., after password rotation):

```bash
pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> <new-uri> <new-user> <new-password>
```

### Revert to Shared Instance

To remove tenant-specific credentials and revert to the shared instance:

```bash
pnpm tsx scripts/set-tenant-neo4j-credentials.ts <tenant-slug> --clear
```

### List Tenant Configuration

To check which tenants have dedicated instances:

```sql
SELECT
  name,
  slug,
  neo4jUri,
  neo4jUser,
  neo4jDatabase,
  CASE
    WHEN neo4jUri IS NOT NULL THEN 'Dedicated Instance'
    ELSE 'Shared Instance'
  END as configuration
FROM "Tenant"
ORDER BY name;
```

## Data Migration

### Migrating Existing Tenant Data

If you need to migrate an existing tenant from the shared instance to a dedicated instance:

1. **Export Data from Shared Instance**:

   ```cypher
   // Export all nodes and relationships for the tenant
   MATCH (n:Entity {tenant: 'tenant_slug'})
   OPTIONAL MATCH (n)-[r]->(m:Entity {tenant: 'tenant_slug'})
   RETURN n, r, m
   ```

2. **Create Dedicated Instance**: Follow Step 3 above

3. **Import Data to New Instance**: Use Neo4j's import tools or Cypher queries

4. **Configure Credentials**: Run the script from Step 4

5. **Verify**: Test the application to ensure data is accessible

6. **Clean Up**: Optionally remove data from shared instance

## Cost Considerations

### Neo4j Aura Pricing

- **Free Tier**:

  - 200K nodes + relationships
  - 8GB storage
  - 1GB memory
  - Good for small tenants or development

- **Professional**:

  - ~$65-200/month depending on size
  - Suitable for most production tenants

- **Enterprise**:
  - Custom pricing
  - Advanced features and support

### Cost Optimization Strategies

1. **Hybrid Approach**: Use shared instance for small/demo tenants, dedicated instances for large/sensitive tenants
2. **Right-Size Instances**: Start small and scale up as needed
3. **Regional Considerations**: Choose regions based on latency vs. cost tradeoffs
4. **Monitor Usage**: Use Neo4j's monitoring to identify optimization opportunities

## Development Workflow

### Local Development

For local development, continue using the shared instance:

```bash
# .env.local
NEO4J_URI=neo4j://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=localpassword
NEO4J_DATABASE=neo4j
```

All test tenants will use this local instance automatically.

### Testing Tenant-Specific Configuration

To test tenant-specific configuration locally:

1. Set up a local Neo4j instance or use Neo4j Aura free tier
2. Configure credentials for a test tenant
3. Verify the application uses the dedicated instance
4. Clear credentials to revert to shared instance

## Troubleshooting

### "Neo4j credentials not configured"

**Cause**: Neither tenant-specific nor shared credentials are available

**Solution**:

- Check `.env.local` has `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`
- Verify the encryption key is set if using tenant-specific credentials

### "Invalid encrypted password format"

**Cause**: Encryption key mismatch or corrupted data

**Solution**:

- Verify `NEO4J_ENCRYPTION_KEY` matches the key used to encrypt
- Re-run the credentials script to re-encrypt with current key

### Connection Timeout

**Cause**: Neo4j instance not accessible or credentials incorrect

**Solution**:

- Verify Neo4j Aura instance is running
- Check firewall rules allow connections
- Verify credentials are correct
- Test connection using Neo4j Browser

### Tenant Using Wrong Instance

**Cause**: Cached connection or configuration issue

**Solution**:

- Restart the application to clear connection cache
- Verify credentials in database are correct:
  ```sql
  SELECT neo4jUri, neo4jUser, neo4jDatabase
  FROM "Tenant"
  WHERE slug = 'tenant-slug';
  ```

## Security Best Practices

1. **Encryption Key Management**:

   - Use a secrets management service in production
   - Rotate keys periodically
   - Never expose keys in logs or error messages

2. **Credential Rotation**:

   - Rotate Neo4j passwords every 90 days
   - Update application credentials immediately after rotation
   - Test thoroughly after credential updates

3. **Access Control**:

   - Use least-privilege Neo4j users
   - Enable Neo4j's role-based access control (RBAC)
   - Monitor Neo4j access logs

4. **Network Security**:

   - Always use encrypted connections (`neo4j+s://` or `bolt+s://`)
   - Configure IP allowlists in Neo4j Aura
   - Use VPC peering for production (if available)

5. **Backup and Recovery**:
   - Enable automated backups in Neo4j Aura
   - Test restore procedures regularly
   - Document recovery time objectives (RTO)

## API Integration

The system automatically handles tenant-specific connections in the API layer:

```typescript
// The API automatically uses tenant-specific credentials
const service = await getTenantGraphRAGServiceBySlug(tenantSlug);
if (service) {
  const result = await service.queryWithGraphRAG(tenant, question);
}
```

No changes needed to existing API code - the fallback behavior is automatic.

## Monitoring

### Application Logs

Monitor these log messages:

- `Using tenant-specific Neo4j instance for tenant: <name>`
- `Falling back to shared Neo4j instance for tenant: <name>`
- `No Neo4j credentials available for tenant: <name>`

### Neo4j Metrics

Monitor in Neo4j Aura Console:

- Active connections
- Query performance
- Database size
- Memory usage

### Performance Metrics

Track:

- Average response times per tenant
- Connection pool utilization
- Query success/failure rates
- Cache hit rates

## Support and Maintenance

### Regular Maintenance Tasks

1. **Weekly**:

   - Review Neo4j Aura console for issues
   - Check application logs for errors
   - Verify backup schedules

2. **Monthly**:

   - Review tenant configurations
   - Audit credential security
   - Check for Neo4j driver updates

3. **Quarterly**:
   - Rotate encryption keys (if policy requires)
   - Review and optimize query performance
   - Update documentation

### Getting Help

- **Neo4j Documentation**: https://neo4j.com/docs/
- **Neo4j Community**: https://community.neo4j.com/
- **Support Tickets**: Open in Neo4j Aura Console

## Next Steps

1. ✅ Configure encryption key
2. ✅ Run database migration
3. ✅ Test with one production tenant
4. ✅ Monitor for issues
5. ✅ Roll out to additional tenants
6. ✅ Document tenant-specific configurations
7. ✅ Set up monitoring and alerts
