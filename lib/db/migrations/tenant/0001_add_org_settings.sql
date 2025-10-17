-- Create org_settings table in tenant databases
CREATE TABLE IF NOT EXISTS "OrgSettings" (
  "id" serial PRIMARY KEY,
  "customPrompt" text,
  "suggestedActions" jsonb,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

-- Insert initial row (singleton table - only one row)
INSERT INTO "OrgSettings" (id, "customPrompt", "suggestedActions")
VALUES (1, NULL, NULL)
ON CONFLICT (id) DO NOTHING;
