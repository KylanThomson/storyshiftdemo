-- Migration: Add Neo4j credentials to Tenant table for per-tenant database support
-- Created: 2025-10-16

-- Add Neo4j credential fields to Tenant table
-- These fields are nullable, allowing fallback to shared instance when not configured
ALTER TABLE "Tenant" 
ADD COLUMN IF NOT EXISTS "neo4jUri" TEXT,
ADD COLUMN IF NOT EXISTS "neo4jUser" TEXT,
ADD COLUMN IF NOT EXISTS "neo4jPassword" TEXT,
ADD COLUMN IF NOT EXISTS "neo4jDatabase" TEXT;

-- Add comment to document the encryption requirement
COMMENT ON COLUMN "Tenant"."neo4jPassword" IS 'Encrypted Neo4j password using AES-256-GCM. Null means use shared instance.';
COMMENT ON COLUMN "Tenant"."neo4jUri" IS 'Tenant-specific Neo4j connection URI. Null means use shared instance.';
COMMENT ON COLUMN "Tenant"."neo4jUser" IS 'Tenant-specific Neo4j username. Null means use shared instance.';
COMMENT ON COLUMN "Tenant"."neo4jDatabase" IS 'Tenant-specific Neo4j database name. Defaults to "neo4j" if null.';
