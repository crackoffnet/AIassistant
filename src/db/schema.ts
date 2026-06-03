import {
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
	"interviewing",
	"offer",
	"rejected",
	"archived",
]);

export const resumeStatusEnum = pgEnum("resume_status", ["uploaded", "processing", "scored", "failed"]);

export const users = pgTable(
	"users",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		email: text("email").notNull(),
		name: text("name"),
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
		contentType: text("content_type").notNull(),
		sizeBytes: integer("size_bytes").notNull(),
		r2Key: text("r2_key").notNull(),
		parsedText: text("parsed_text"),
		status: resumeStatusEnum("status").notNull().default("uploaded"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("resumes_user_idx").on(table.userId),
	}),
);

export const resumeScores = pgTable(
	"resume_scores",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		resumeId: uuid("resume_id")
			.notNull()
			.references(() => resumes.id, { onDelete: "cascade" }),
		overallScore: integer("overall_score"),
		atsScore: integer("ats_score"),
		clarityScore: integer("clarity_score"),
		keywordScore: integer("keyword_score"),
		experienceScore: integer("experience_score"),
		recommendations: jsonb("recommendations_json"),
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
		filters: jsonb("filters_json"),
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
		company: text("company"),
		location: text("location"),
		applyUrl: text("apply_url"),
		source: text("source"),
		matchScore: integer("match_score"),
		matchReasons: jsonb("match_reasons_json"),
		missingSkills: jsonb("missing_skills_json"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("job_matches_user_idx").on(table.userId),
		searchIdx: index("job_matches_search_idx").on(table.jobSearchId),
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

export const auditLogs = pgTable(
	"audit_logs",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		action: text("action").notNull(),
		metadata: jsonb("metadata_json"),
		ipHash: text("ip_hash"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("audit_logs_user_idx").on(table.userId),
		actionIdx: index("audit_logs_action_idx").on(table.action),
	}),
);

export const usageEvents = pgTable(
	"usage_events",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		eventName: text("event_name").notNull(),
		quantity: integer("quantity").notNull().default(1),
		metadata: jsonb("metadata_json"),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		userIdx: index("usage_events_user_idx").on(table.userId),
		eventIdx: index("usage_events_event_idx").on(table.eventName),
	}),
);
