import { sql } from "@/lib/db/client";
import { okJson } from "@/lib/http/api-response";
import { checkBucketAccess } from "@/lib/storage/storage";

export const runtime = "nodejs";

const requiredResumeColumns = [
	"profile_review_status",
	"parsed_lines_json",
	"detected_sections_json",
	"profile_edited_json",
	"extraction_confidence",
	"updated_at",
];

export async function GET() {
	const checks: Record<string, { ok: boolean; message?: string }> = {
		databaseUrlConfigured: { ok: Boolean(process.env.DATABASE_URL) },
		databaseQuery: { ok: false },
		s3Configured: {
			ok: Boolean(
				process.env.S3_ENDPOINT &&
					process.env.S3_BUCKET &&
					process.env.S3_ACCESS_KEY_ID &&
					process.env.S3_SECRET_ACCESS_KEY,
			),
		},
		s3Bucket: { ok: false },
	};
	const resumesColumns = Object.fromEntries(requiredResumeColumns.map((column) => [column, false])) as Record<string, boolean>;
	let missingColumns: string[] = [...requiredResumeColumns];

	try {
		await sql`select 1`;
		checks.databaseQuery = { ok: true };
		const columns = await sql<{ column_name: string }[]>`
			select column_name
			from information_schema.columns
			where table_schema = 'public'
				and table_name = 'resumes'
				and column_name = any(${requiredResumeColumns})
		`;
		const found = new Set(columns.map((column) => column.column_name));
		for (const column of requiredResumeColumns) {
			resumesColumns[column] = found.has(column);
		}
		missingColumns = requiredResumeColumns.filter((column) => !found.has(column));
	} catch (error) {
		checks.databaseQuery = {
			ok: false,
			message: error instanceof Error ? error.message : "Database check failed.",
		};
	}

	try {
		const bucket = await checkBucketAccess();
		checks.s3Bucket = { ok: true, message: `Bucket reachable: ${bucket.bucket}` };
	} catch (error) {
		checks.s3Bucket = {
			ok: false,
			message: error instanceof Error ? error.message : "S3 bucket check failed.",
		};
	}

	return okJson({
		ok: Object.values(checks).every((check) => check.ok) && missingColumns.length === 0,
		checks,
		resumesColumns,
		missingColumns,
		...(missingColumns.length ? { instruction: "Run npm run db:migrate." } : {}),
		timestamp: new Date().toISOString(),
	});
}
