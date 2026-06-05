export async function parseDocBuffer(buffer: Buffer): Promise<{
	text: string;
	warnings: string[];
}> {
	try {
		const WordExtractor = (await import("word-extractor")).default;
		const extractor = new WordExtractor();
		const document = await extractor.extract(buffer);
		const text = [document.getBody(), document.getHeaders(), document.getFooters()]
			.filter(Boolean)
			.join("\n\n");
		const warnings: string[] = [
			"Legacy DOC parsing is best-effort. Production-grade conversion may use a dedicated LibreOffice container.",
		];

		if (!text.trim()) {
			warnings.push("No readable DOC text was extracted.");
		}

		return { text, warnings };
	} catch (error) {
		throw new Error(
			error instanceof Error
				? `DOC parser failed: ${error.message}`
				: "DOC parser failed. Save the file as DOCX and upload again.",
		);
	}
}
