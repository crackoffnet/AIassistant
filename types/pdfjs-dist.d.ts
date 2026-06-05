declare module "pdfjs-dist/legacy/build/pdf.mjs" {
	export function getDocument(input: {
		data: Uint8Array;
		disableWorker?: boolean;
		useWorkerFetch?: boolean;
		isEvalSupported?: boolean;
	}): {
		promise: Promise<{
			numPages: number;
			getPage(pageNumber: number): Promise<{
				getTextContent(): Promise<{ items: Array<{ str?: string }> }>;
				cleanup(): void;
			}>;
			destroy(): Promise<void>;
		}>;
		destroy?: () => Promise<void>;
	};
}
