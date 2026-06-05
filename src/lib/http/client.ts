type ApiErrorPayload = {
	ok?: false;
	code?: string;
	message?: string;
	error?: string;
	details?: string;
};

export class ApiFetchError extends Error {
	payload?: ApiErrorPayload;
	status: number;

	constructor(message: string, status: number, payload?: ApiErrorPayload) {
		super(message);
		this.name = "ApiFetchError";
		this.status = status;
		this.payload = payload;
	}
}

export async function apiFetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
	const response = await fetch(input, init);
	const text = await response.text();

	if (!text.trim()) {
		throw new ApiFetchError("Server returned an empty response.", response.status);
	}

	let payload: unknown;
	try {
		payload = JSON.parse(text);
	} catch {
		throw new ApiFetchError("Server returned an invalid response.", response.status);
	}

	if (!response.ok) {
		const apiError = payload as ApiErrorPayload;
		throw new ApiFetchError(apiError.message ?? apiError.error ?? "Request failed.", response.status, apiError);
	}

	return payload as T;
}
