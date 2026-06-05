ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "parsed_lines_json" jsonb;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "detected_sections_json" jsonb;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "profile_review_status" text DEFAULT 'extracted' NOT NULL;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "profile_edited_json" jsonb;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "extraction_confidence" integer;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "resume_scores" ADD COLUMN IF NOT EXISTS "score_label" text;--> statement-breakpoint
ALTER TABLE "resume_scores" ADD COLUMN IF NOT EXISTS "score_warnings_json" jsonb;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "job_descriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"title" text NOT NULL,
	"company" text,
	"description_text" text NOT NULL,
	"source_url" text,
	"parsed_requirements_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "generated_resumes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"source_resume_id" uuid NOT NULL,
	"job_match_id" uuid,
	"target_job_title" text,
	"target_company" text,
	"job_description_text" text,
	"generated_title" text NOT NULL,
	"generated_summary" text NOT NULL,
	"generated_content_json" jsonb NOT NULL,
	"generated_markdown" text,
	"storage_key" text,
	"format" generated_resume_format DEFAULT 'markdown' NOT NULL,
	"status" generated_resume_status DEFAULT 'draft' NOT NULL,
	"warnings_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
