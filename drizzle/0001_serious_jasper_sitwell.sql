CREATE TYPE "public"."generated_resume_format" AS ENUM('docx', 'pdf', 'html', 'markdown');--> statement-breakpoint
CREATE TYPE "public"."generated_resume_status" AS ENUM('draft', 'generated', 'exported', 'error');--> statement-breakpoint
ALTER TYPE "public"."resume_status" ADD VALUE 'parse_failed' BEFORE 'error';--> statement-breakpoint
CREATE TABLE "generated_resumes" (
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
	"format" "generated_resume_format" DEFAULT 'markdown' NOT NULL,
	"status" "generated_resume_status" DEFAULT 'draft' NOT NULL,
	"warnings_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_descriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"title" text NOT NULL,
	"company" text,
	"description_text" text NOT NULL,
	"source_url" text,
	"parsed_requirements_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN "parsed_method" text;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN "parsed_text_length" integer;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN "parse_warnings_json" jsonb;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN "profile_json" jsonb;--> statement-breakpoint
ALTER TABLE "generated_resumes" ADD CONSTRAINT "generated_resumes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generated_resumes" ADD CONSTRAINT "generated_resumes_source_resume_id_resumes_id_fk" FOREIGN KEY ("source_resume_id") REFERENCES "public"."resumes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generated_resumes" ADD CONSTRAINT "generated_resumes_job_match_id_job_matches_id_fk" FOREIGN KEY ("job_match_id") REFERENCES "public"."job_matches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_descriptions" ADD CONSTRAINT "job_descriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "generated_resumes_source_resume_idx" ON "generated_resumes" USING btree ("source_resume_id");--> statement-breakpoint
CREATE INDEX "generated_resumes_user_idx" ON "generated_resumes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "job_descriptions_user_idx" ON "job_descriptions" USING btree ("user_id");