declare module "word-extractor" {
	class WordDocument {
		getBody(): string;
		getHeaders(): string;
		getFooters(): string;
	}

	export default class WordExtractor {
		extract(input: Buffer | string): Promise<WordDocument>;
	}
}
