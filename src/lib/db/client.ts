import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const globalForDb = globalThis as typeof globalThis & {
	scorecruitSql?: postgres.Sql;
};

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
	throw new Error("DATABASE_URL is required.");
}

const sql =
	globalForDb.scorecruitSql ??
	postgres(databaseUrl, {
		max: 10,
		prepare: false,
	});

if (process.env.NODE_ENV !== "production") {
	globalForDb.scorecruitSql = sql;
}

export const db = drizzle(sql, { schema });
export { sql };
export type Database = typeof db;
