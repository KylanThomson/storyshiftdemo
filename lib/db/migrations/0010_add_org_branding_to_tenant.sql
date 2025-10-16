-- Add organization branding fields to tenant table
ALTER TABLE "Tenant" ADD COLUMN "logoData" bytea;
ALTER TABLE "Tenant" ADD COLUMN "logoMimeType" varchar(50);
ALTER TABLE "Tenant" ADD COLUMN "brandPrimaryColor" varchar(7);
ALTER TABLE "Tenant" ADD COLUMN "brandSecondaryColor" varchar(7);
ALTER TABLE "Tenant" ADD COLUMN "brandAccentColor" varchar(7);
ALTER TABLE "Tenant" ADD COLUMN "customPrompt" text;
