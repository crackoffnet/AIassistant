ALTER TABLE "resumes" ADD COLUMN "profile_review_status" text DEFAULT 'extracted' NOT NULL;--> statement-breakpoint
ALTER TABLE "resumes" ADD COLUMN "profile_edited_json" jsonb;
