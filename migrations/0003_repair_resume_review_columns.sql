ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "parsed_lines_json" jsonb;
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "detected_sections_json" jsonb;
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "profile_review_status" text DEFAULT 'extracted' NOT NULL;
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "profile_edited_json" jsonb;
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "extraction_confidence" integer;
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "resume_scores" ADD COLUMN IF NOT EXISTS "score_label" text;
ALTER TABLE "resume_scores" ADD COLUMN IF NOT EXISTS "score_warnings_json" jsonb;
