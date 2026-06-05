ALTER TABLE "resume_scores" ADD COLUMN IF NOT EXISTS "score_label" text;--> statement-breakpoint
ALTER TABLE "resume_scores" ADD COLUMN IF NOT EXISTS "score_warnings_json" jsonb;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "parsed_lines_json" jsonb;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "detected_sections_json" jsonb;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "extraction_confidence" integer;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
