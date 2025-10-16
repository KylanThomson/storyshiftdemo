-- Migration: Add tenantId column to Chat table
-- This allows tracking which tenant each chat belongs to

ALTER TABLE "Chat" ADD COLUMN IF NOT EXISTS "tenantId" uuid;

-- Add index for performance
CREATE INDEX IF NOT EXISTS "Chat_tenantId_idx" ON "Chat"("tenantId");
