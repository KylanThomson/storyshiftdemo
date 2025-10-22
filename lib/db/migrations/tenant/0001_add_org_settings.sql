-- Create org_settings table in tenant databases
CREATE TABLE IF NOT EXISTS "OrgSettings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "customPrompt" text,
  "suggestedActions" jsonb,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);
