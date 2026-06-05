import {
	boolean,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";

export const applicationStatusEnum = pgEnum("application_status", [
	"saved",
	"applied",
	"interview",
	"rejected",
	"offer",
]);

export const resumeStatusEnum = pgEnum("resume_status", ["uploaded", "parsed", "analyzed", "parse_failed", "error"]);

export const generatedResumeStatusEnum = pgEnum("generated_resume_status", ["draft", "generated", "exported", "error"]);

export const generatedResumeFormatEnum = pgEnum("generated_resume_format", ["docx", "pdf", "html", "markdown"]);

export const users = pgTable(
	"users",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		email: text("email").notNull(),
		name: text("name"),
		passwordHash: text("password_hash"),
		emailVerified: boolean("email_verified").notNull().default(false),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		emailIdx: uniqueIndex("users_email_idx").on(table.email),
	}),
);

export const sessions = pgTable(
	"sessions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		tokenHash: text("token_hash").notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		tokenHashIdx: uniqueIndex("sessions_token_hash_idx").on(table.tokenHash),
		userIdx: index("sessions_user_idx").on(table.userId),
	}),
);

export const resumes = pgTable(
	"resumes",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		originalFilename: text("original_filename").notNull(),
		storageKey: text("storage_key").notNull(),
		mimeType: text("mime_type").notNull(),
		sizeBytes: integer("size_bytes").notNull(),
		parsedText: text("parsed_text"),
		parsedMethod: text("parsed_method"),
		parsedTextLength: integer("parsed_text_length"),
		parsedLinesJson: jsonb("parsed_lines_json"),
		detectedSectionsJson: jsonb("detected_sections_json"),
		parseWarningsJson: jsonb("parse_warnings_json"),
		profileJson: jsonb("profile_json"),
		profileReviewStatus: text("profile_review_status").notNull().default("extracted"),
		profileEditedJson: jsonb("profile_edited_json"),
		extractionConfidence: integer("extraction_confidence"),
		status: resumeStatusEnum("status").notNull().default("uploaded"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("resumes_user_idx").on(table.userId),
	}),
);

export const jobDescriptions = pgTable(
	"job_descriptions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		title: text("title").notNull(),
		company: text("company"),
		descriptionText: text("description_text").notNull(),
		sourceUrl: text("source_url"),
		parsedRequirementsJson: jsonb("parsed_requirements_json"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("job_descriptions_user_idx").on(table.userId),
	}),
);

export const resumeScores = pgTable(
	"resume_scores",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		resumeId: uuid("resume_id")
			.notNull()
			.references(() => resumes.id, { onDelete: "cascade" }),
		overallScore: integer("overall_score").notNull(),
		atsScore: integer("ats_score").notNull(),
		clarityScore: integer("clarity_score").notNull(),
		keywordScore: integer("keyword_score").notNull(),
		experienceScore: integer("experience_score").notNull(),
		formattingScore: integer("formatting_score").notNull(),
		recommendationsJson: jsonb("recommendations_json").notNull(),
		strengthsJson: jsonb("strengths_json").notNull(),
		issuesJson: jsonb("issues_json").notNull(),
		scoreLabel: text("score_label"),
		scoreWarningsJson: jsonb("score_warnings_json"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		resumeIdx: index("resume_scores_resume_idx").on(table.resumeId),
	}),
);

export const jobSearches = pgTable(
	"job_searches",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		targetTitle: text("target_title"),
		location: text("location"),
		remotePreference: text("remote_preference"),
		filtersJson: jsonb("filters_json"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("job_searches_user_idx").on(table.userId),
	}),
);

export const jobMatches = pgTable(
	"job_matches",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		jobSearchId: uuid("job_search_id").references(() => jobSearches.id, { onDelete: "set null" }),
		jobTitle: text("job_title").notNull(),
		company: text("company").notNull(),
		location: text("location").notNull(),
		applyUrl: text("apply_url").notNull(),
		source: text("source").notNull(),
		description: text("description"),
		matchScore: integer("match_score").notNull(),
		matchReasonsJson: jsonb("match_reasons_json").notNull(),
		missingSkillsJson: jsonb("missing_skills_json").notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("job_matches_user_idx").on(table.userId),
		searchIdx: index("job_matches_search_idx").on(table.jobSearchId),
	}),
);

export const generatedResumes = pgTable(
	"generated_resumes",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		sourceResumeId: uuid("source_resume_id")
			.notNull()
			.references(() => resumes.id, { onDelete: "cascade" }),
		jobMatchId: uuid("job_match_id").references(() => jobMatches.id, { onDelete: "set null" }),
		targetJobTitle: text("target_job_title"),
		targetCompany: text("target_company"),
		jobDescriptionText: text("job_description_text"),
		generatedTitle: text("generated_title").notNull(),
		generatedSummary: text("generated_summary").notNull(),
		generatedContentJson: jsonb("generated_content_json").notNull(),
		generatedMarkdown: text("generated_markdown"),
		storageKey: text("storage_key"),
		format: generatedResumeFormatEnum("format").notNull().default("markdown"),
		status: generatedResumeStatusEnum("status").notNull().default("draft"),
		warningsJson: jsonb("warnings_json"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		sourceResumeIdx: index("generated_resumes_source_resume_idx").on(table.sourceResumeId),
		userIdx: index("generated_resumes_user_idx").on(table.userId),
	}),
);

export const applications = pgTable(
	"applications",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		jobMatchId: uuid("job_match_id").references(() => jobMatches.id, { onDelete: "set null" }),
		status: applicationStatusEnum("status").notNull().default("saved"),
		notes: text("notes"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("applications_user_idx").on(table.userId),
		matchIdx: index("applications_match_idx").on(table.jobMatchId),
	}),
);

export const usageEvents = pgTable(
	"usage_events",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		eventType: text("event_type").notNull(),
		units: integer("units").notNull().default(1),
		metadataJson: jsonb("metadata_json"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("usage_events_user_idx").on(table.userId),
		eventIdx: index("usage_events_event_idx").on(table.eventType),
	}),
);

export const auditLogs = pgTable(
	"audit_logs",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		action: text("action").notNull(),
		metadataJson: jsonb("metadata_json"),
		ipHash: text("ip_hash"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("audit_logs_user_idx").on(table.userId),
		actionIdx: index("audit_logs_action_idx").on(table.action),
	}),
);
