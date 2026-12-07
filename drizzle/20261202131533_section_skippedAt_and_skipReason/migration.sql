ALTER TABLE "sections" ADD COLUMN "skipped_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sections" ADD COLUMN "skip_reason" text;