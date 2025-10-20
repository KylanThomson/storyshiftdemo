-- Add team management fields to Tenant table (only if they don't exist)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='Tenant' AND column_name='isTeamPlan') THEN
        ALTER TABLE "Tenant" ADD COLUMN "isTeamPlan" boolean DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='Tenant' AND column_name='isEnterprisePlan') THEN
        ALTER TABLE "Tenant" ADD COLUMN "isEnterprisePlan" boolean DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='Tenant' AND column_name='maxSeats') THEN
        ALTER TABLE "Tenant" ADD COLUMN "maxSeats" varchar(10);
    END IF;
END $$;

-- Create PendingInvite table (only if it doesn't exist)
CREATE TABLE IF NOT EXISTS "PendingInvite" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenantId" uuid NOT NULL,
	"email" varchar(255) NOT NULL,
	"invitedBy" uuid NOT NULL,
	"invitedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "PendingInvite_tenantId_email_unique" UNIQUE("tenantId","email")
);

-- Add foreign keys (only if they don't exist)
DO $$ BEGIN
 ALTER TABLE "PendingInvite" ADD CONSTRAINT "PendingInvite_tenantId_Tenant_id_fk" FOREIGN KEY ("tenantId") REFERENCES "public"."Tenant"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "PendingInvite" ADD CONSTRAINT "PendingInvite_invitedBy_User_id_fk" FOREIGN KEY ("invitedBy") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
