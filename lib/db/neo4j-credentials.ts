import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { tenant } from './schema';
import { eq } from 'drizzle-orm';

// biome-ignore lint: Forbidden non-null assertion.
const client = postgres(process.env.POSTGRES_URL!);
const db = drizzle(client);

/**
 * Neo4j credentials configuration for a tenant
 */
export interface Neo4jCredentials {
  uri: string;
  user: string;
  password: string;
  database: string;
}

/**
 * Get the encryption key from environment
 * Generates a warning if not set and returns a default (insecure for production)
 */
function getEncryptionKey(): Buffer {
  const key = process.env.NEO4J_ENCRYPTION_KEY;

  if (!key) {
    console.warn(
      'WARNING: NEO4J_ENCRYPTION_KEY not set. Using default key (insecure for production). ' +
        "Generate a key with: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\"",
    );
    // Default key for development - DO NOT use in production
    return Buffer.from('INSECURE_DEFAULT_KEY_CHANGE_ME!!', 'utf-8').subarray(
      0,
      32,
    );
  }

  return Buffer.from(key, 'base64');
}

/**
 * Encrypt a Neo4j password using AES-256-GCM
 * Returns base64-encoded string in format: iv:authTag:encryptedData
 */
export function encryptNeo4jPassword(password: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-gcm', key, iv);

  let encrypted = cipher.update(password, 'utf8', 'base64');
  encrypted += cipher.final('base64');

  const authTag = cipher.getAuthTag();

  // Combine iv, authTag, and encrypted data
  return `${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted}`;
}

/**
 * Decrypt a Neo4j password encrypted with encryptNeo4jPassword
 * Expects format: iv:authTag:encryptedData
 */
export function decryptNeo4jPassword(encryptedPassword: string): string {
  const key = getEncryptionKey();
  const parts = encryptedPassword.split(':');

  if (parts.length !== 3) {
    throw new Error('Invalid encrypted password format');
  }

  const iv = Buffer.from(parts[0], 'base64');
  const authTag = Buffer.from(parts[1], 'base64');
  const encrypted = parts[2];

  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'base64', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * Get Neo4j credentials for a tenant, with fallback to shared instance
 * Returns null if neither tenant-specific nor shared credentials are configured
 */
export async function getNeo4jCredentials(
  tenantId: string,
): Promise<Neo4jCredentials | null> {
  try {
    // Fetch tenant from database
    const [tenantRecord] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.id, tenantId))
      .limit(1);

    if (!tenantRecord) {
      console.warn(`Tenant ${tenantId} not found`);
      return getSharedNeo4jCredentials();
    }

    // If tenant has Neo4j credentials configured, use them
    if (
      tenantRecord.neo4jUri &&
      tenantRecord.neo4jUser &&
      tenantRecord.neo4jPassword
    ) {
      return {
        uri: tenantRecord.neo4jUri,
        user: tenantRecord.neo4jUser,
        password: decryptNeo4jPassword(tenantRecord.neo4jPassword),
        database: tenantRecord.neo4jDatabase || 'neo4j',
      };
    }

    // Fall back to shared instance
    return getSharedNeo4jCredentials();
  } catch (error) {
    console.error('Error fetching Neo4j credentials:', error);
    return getSharedNeo4jCredentials();
  }
}

/**
 * Get Neo4j credentials for a tenant by slug, with fallback to shared instance
 */
export async function getNeo4jCredentialsBySlug(
  tenantSlug: string,
): Promise<Neo4jCredentials | null> {
  try {
    // Fetch tenant from database by slug
    const [tenantRecord] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.slug, tenantSlug))
      .limit(1);

    if (!tenantRecord) {
      console.warn(`Tenant ${tenantSlug} not found`);
      return getSharedNeo4jCredentials();
    }

    // If tenant has Neo4j credentials configured, use them
    if (
      tenantRecord.neo4jUri &&
      tenantRecord.neo4jUser &&
      tenantRecord.neo4jPassword
    ) {
      return {
        uri: tenantRecord.neo4jUri,
        user: tenantRecord.neo4jUser,
        password: decryptNeo4jPassword(tenantRecord.neo4jPassword),
        database: tenantRecord.neo4jDatabase || 'neo4j',
      };
    }

    // Fall back to shared instance
    return getSharedNeo4jCredentials();
  } catch (error) {
    console.error('Error fetching Neo4j credentials:', error);
    return getSharedNeo4jCredentials();
  }
}

/**
 * Get shared Neo4j credentials from environment variables
 * Returns null if not configured
 */
function getSharedNeo4jCredentials(): Neo4jCredentials | null {
  const uri = process.env.NEO4J_URI;
  const user = process.env.NEO4J_USER;
  const password = process.env.NEO4J_PASSWORD;
  const database = process.env.NEO4J_DATABASE || 'neo4j';

  if (!uri || !user || !password) {
    console.warn('Shared Neo4j credentials not configured in environment');
    return null;
  }

  return { uri, user, password, database };
}

/**
 * Update Neo4j credentials for a tenant
 * Encrypts the password before storing
 */
export async function setTenantNeo4jCredentials(
  tenantId: string,
  credentials: Neo4jCredentials,
): Promise<void> {
  const encryptedPassword = encryptNeo4jPassword(credentials.password);

  await db
    .update(tenant)
    .set({
      neo4jUri: credentials.uri,
      neo4jUser: credentials.user,
      neo4jPassword: encryptedPassword,
      neo4jDatabase: credentials.database,
    })
    .where(eq(tenant.id, tenantId));
}

/**
 * Clear Neo4j credentials for a tenant (revert to shared instance)
 */
export async function clearTenantNeo4jCredentials(
  tenantId: string,
): Promise<void> {
  await db
    .update(tenant)
    .set({
      neo4jUri: null,
      neo4jUser: null,
      neo4jPassword: null,
      neo4jDatabase: null,
    })
    .where(eq(tenant.id, tenantId));
}
