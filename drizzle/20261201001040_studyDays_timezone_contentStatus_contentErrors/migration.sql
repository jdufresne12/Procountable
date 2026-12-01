CREATE TYPE "section_content_status" AS ENUM('pending', 'generating', 'ready', 'failed');--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "study_days" jsonb DEFAULT '["mon","tue","wed","thu","fri"]' NOT NULL;--> statement-breakpoint
ALTER TABLE "plans" ADD COLUMN "timezone" text DEFAULT 'America/New_York' NOT NULL;--> statement-breakpoint
ALTER TABLE "sections" ADD COLUMN "content_status" "section_content_status" DEFAULT 'pending'::"section_content_status" NOT NULL;--> statement-breakpoint
ALTER TABLE "sections" ADD COLUMN "content_error" text;