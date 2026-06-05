import { okJson } from "@/lib/http/api-response";

export async function GET() {
	return okJson({
		app: process.env.APP_NAME ?? "Scorecruit",
		env: process.env.APP_ENV ?? "local",
		timestamp: new Date().toISOString(),
	});
}
