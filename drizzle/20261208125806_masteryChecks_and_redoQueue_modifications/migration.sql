ALTER TABLE "redo_items" ADD COLUMN "question_id" text;--> statement-breakpoint
ALTER TABLE "redo_items" ADD COLUMN "stage" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sections" ADD COLUMN "check_messages" jsonb;--> statement-breakpoint
ALTER TABLE "redo_items" ADD CONSTRAINT "redo_items_section_id_question_id_unique" UNIQUE("section_id","question_id");