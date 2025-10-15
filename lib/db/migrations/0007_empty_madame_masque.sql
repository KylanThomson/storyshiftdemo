ALTER TABLE "User" ADD COLUMN "oauthProvider" varchar(32) DEFAULT 'credentials';--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "oauthId" varchar(255);--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "appMetadata" json;--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "userMetadata" json;--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "createdAt" timestamp DEFAULT now() NOT NULL;