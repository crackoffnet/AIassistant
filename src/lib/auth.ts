import type { NextRequest } from "next/server";

export type AuthUser = {
	id: string;
	email?: string;
};

export function getAuthUserPlaceholder(request: NextRequest): AuthUser | null {
	const userId = request.headers.get("x-scorecruit-user-id") ?? request.cookies.get("scorecruit_user_id")?.value;

	if (!userId) {
		return null;
	}

	return {
		id: userId,
		email: request.headers.get("x-scorecruit-user-email") ?? undefined,
	};
}
