import { NextResponse } from "next/server";

export function okJson<T extends Record<string, unknown>>(data: T, status = 200) {
	return NextResponse.json({ ok: true, ...data }, { status });
}

export function errorJson(code: string, message: string, status = 500, details?: string) {
	return NextResponse.json(
		{
			ok: false,
			code,
			message,
			...(details ? { details } : {}),
		},
		{ status },
	);
}

export function localErrorDetails(error: unknown) {
	if (process.env.NODE_ENV === "production") {
		return undefined;
	}

	return error instanceof Error ? error.message : String(error);
}
