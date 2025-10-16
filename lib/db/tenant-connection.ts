import 'server-only';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { tenant } from './schema';
import { eq } from 'drizzle-orm';

// Cache for tenant database connections
const tenantConnections = new Map<
  string,
  ReturnType<typeof drizzle<Record<string, never>>>
>();

// Central database connection (for auth and tenant management)
const centralClient = postgres(process.env.POSTGRES_URL!);
const centralDb = drizzle(centralClient);

/**
 * Get database connection for a specific tenant
 * @param tenantSlug - The tenant slug (e.g., 'usi', 'osaic', 'letsgobegreat')
 * @returns Drizzle database instance for the tenant
 */
export async function getTenantDb(tenantSlug: string) {
  // Check if connection is already cached
  if (tenantConnections.has(tenantSlug)) {
    return tenantConnections.get(tenantSlug)!;
  }

  // Fetch tenant from central database
  const [tenantRecord] = await centralDb
    .select()
    .from(tenant)
    .where(eq(tenant.slug, tenantSlug));

  if (!tenantRecord) {
    throw new Error(`Tenant not found: ${tenantSlug}`);
  }

  if (!tenantRecord.databaseUrl) {
    // If no dedicated database, use central database
    console.warn(
      `Tenant ${tenantSlug} has no dedicated database, using central DB`,
    );
    return centralDb;
  }

  // Create new connection for this tenant
  const tenantClient = postgres(tenantRecord.databaseUrl);
  const tenantDb = drizzle(tenantClient);

  // Cache the connection
  tenantConnections.set(tenantSlug, tenantDb);

  return tenantDb;
}

/**
 * Get the central database (for user auth and tenant management)
 */
export function getCentralDb() {
  return centralDb;
}

/**
 * Close all tenant database connections
 * Should be called during graceful shutdown
 */
export async function closeAllTenantConnections() {
  await centralClient.end();
  // Note: postgres-js connections will auto-close when the process ends
}
