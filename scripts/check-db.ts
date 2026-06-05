import postgres from "postgres";

const requiredTables = ["resumes", "resume_scores", "generated_resumes", "job_descriptions"];
const requiredResumeColumns = [
	"parsed_lines_json",
	"detected_sections_json",
	"profile_review_status",
	"profile_edited_json",
	"extraction_confidence",
	"updated_at",
];

const databaseUrl = process.env.DATABASE_URL ?? "postgres://scorecruit:scorecruit_dev_password@localhost:5432/scorecruit";
const sql = postgres(databaseUrl, { max: 1, prepare: false });

async function main() {
	try {
		await sql`select 1`;
		const tables = await sql<{ table_name: string }[]>`
			select table_name
			from information_schema.tables
			where table_schema = 'public'
			order by table_name
		`;
		const tableNames = tables.map((table) => table.table_name);
		const missingTables = requiredTables.filter((table) => !tableNames.includes(table));
		const columns = await sql<{ column_name: string }[]>`
			select column_name
			from information_schema.columns
			where table_schema = 'public'
				and table_name = 'resumes'
				and column_name = any(${requiredResumeColumns})
		`;
		const foundColumns = new Set(columns.map((column) => column.column_name));
		const missingColumns = requiredResumeColumns.filter((column) => !foundColumns.has(column));

		console.log("Database connection: ok");
		console.log(`Tables found: ${tableNames.join(", ") || "none"}`);

		if (missingTables.length) {
			console.log(`Missing tables: ${missingTables.join(", ")}`);
		}

		if (missingColumns.length) {
			console.log(`Missing resumes columns: ${missingColumns.join(", ")}`);
		}

		if (missingTables.length || missingColumns.length) {
			console.log("Next action: npm run db:migrate");
			process.exitCode = 1;
			return;
		}

		console.log("Required Scorecruit DB schema: ok");
	} finally {
		await sql.end();
	}
}

main().catch(async (error) => {
	console.error("Database check failed:", error instanceof Error ? error.message : error);
	await sql.end();
	process.exit(1);
});
