import postgres from "postgres";

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const databaseUrl = process.env.DATABASE_URL ?? "postgres://scorecruit:scorecruit_dev_password@localhost:5432/scorecruit";
const requiredResumeColumns = [
	"profile_review_status",
	"parsed_lines_json",
	"detected_sections_json",
	"profile_edited_json",
	"extraction_confidence",
	"updated_at",
];

async function readJson(path: string) {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 8_000);
	const response = await fetch(`${baseUrl}${path}`, {
		headers: { accept: "application/json" },
		signal: controller.signal,
	});
	clearTimeout(timeout);
	const text = await response.text();
	if (!text.trim()) {
		throw new Error(`${path}: empty response`);
	}

	let payload: unknown;
	try {
		payload = JSON.parse(text);
	} catch {
		throw new Error(`${path}: invalid JSON response`);
	}

	if (!response.ok) {
		throw new Error(`${path}: HTTP ${response.status}`);
	}

	return payload;
}

async function checkDatabase() {
	const sql = postgres(databaseUrl, { max: 1, prepare: false });
	try {
		await sql`select 1`;
		const columns = await sql<{ column_name: string }[]>`
			select column_name
			from information_schema.columns
			where table_schema = 'public'
				and table_name = 'resumes'
				and column_name = any(${requiredResumeColumns})
		`;
		const found = new Set(columns.map((column) => column.column_name));
		const missing = requiredResumeColumns.filter((column) => !found.has(column));
		if (missing.length) {
			throw new Error(`missing resumes columns: ${missing.join(", ")}`);
		}
	} finally {
		await sql.end();
	}
}

async function main() {
	console.log(`Smoke base URL: ${baseUrl}`);
	await checkDatabase();
	console.log("DB required columns: ok");

	const health = await readJson("/api/health");
	console.log("/api/health:", (health as { ok?: boolean }).ok ? "ok" : "unexpected");

	const infra = await readJson("/api/infra-check");
	if (!(infra as { ok?: boolean }).ok) {
		throw new Error("/api/infra-check returned ok:false");
	}
	console.log("/api/infra-check: ok");

	const resumes = await readJson("/api/resumes");
	if (!Array.isArray((resumes as { resumes?: unknown }).resumes)) {
		throw new Error("/api/resumes did not return a resumes array");
	}
	console.log("/api/resumes: ok");
}

main().catch((error) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});
