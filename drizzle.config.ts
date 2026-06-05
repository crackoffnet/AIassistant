import { defineConfig } from "drizzle-kit";

export default defineConfig({
	schema: "./src/lib/db/schema.ts",
	out: "./drizzle",
	dialect: "postgresql",
	dbCredentials: {
		url: process.env.DATABASE_URL ?? "postgres://scorecruit:scorecruit_dev_password@localhost:5432/scorecruit",
	},
	verbose: true,
	strict: true,
});
