import mammoth from "mammoth";

import { parseDocBuffer } from "@/lib/resume/parse-doc";
import { parsePdfBuffer } from "@/lib/resume/parse-pdf";

export type ResumeParseMethod = "pdf" | "docx" | "doc";
export type ResumeParseErrorCode =
	| "UNSUPPORTED_FILE_TYPE"
	| "EMPTY_FILE"
	| "PARSE_FAILED"
	| "SCANNED_OR_IMAGE_BASED"
	| "TEXT_TOO_SHORT";

export type ParsedResume =
	| {
			ok: true;
			method: ResumeParseMethod;
			text: string;
			normalizedText: string;
			textLength: number;
			warnings: string[];
			metadata: {
				pages?: number;
				lineCount?: number;
				extractionStats?: unknown;
				wordCount?: number;
				characterCount: number;
			};
	  }
	| {
			ok: false;
			method?: ResumeParseMethod;
			errorCode: ResumeParseErrorCode;
			message: string;
			details?: string;
			suggestions: string[];
			warnings: string[];
	  };

const maxParsedTextLength = 100_000;
const genericSuggestions = [
	"Upload a DOCX version",
	"Upload a text-based PDF instead of a scanned PDF",
	"Try another PDF, DOC, or DOCX export",
];

export function normalizeResumeText(text: string) {
	return text
		.replace(/\r\n/g, "\n")
		.replace(/\r/g, "\n")
		.replace(/[ \t]+/g, " ")
		.replace(/\n{3,}/g, "\n\n")
		.trim()
		.slice(0, maxParsedTextLength);
}

function wordCount(text: string) {
	return text.split(/\s+/).filter(Boolean).length;
}

function success(input: {
	method: ResumeParseMethod;
	text: string;
	warnings: string[];
	pages?: number;
	lineCount?: number;
	extractionStats?: unknown;
}): ParsedResume {
	const normalizedText = normalizeResumeText(input.text);
	const warnings = [...input.warnings];

	if (input.text.length > maxParsedTextLength) {
		warnings.push(`Parsed text was truncated to ${maxParsedTextLength.toLocaleString()} characters.`);
	}

	if (normalizedText.length < 300) {
		return {
			ok: false,
			method: input.method,
			errorCode: normalizedText.length === 0 ? "SCANNED_OR_IMAGE_BASED" : "TEXT_TOO_SHORT",
			message:
				normalizedText.length === 0
					? "We could not extract selectable text from this resume."
					: "Extracted resume text is too short to score reliably.",
			details:
				normalizedText.length === 0
					? "The file may be scanned, image-based, empty, or encoded in a way the local parser cannot read."
					: `Only ${normalizedText.length} characters were extracted.`,
			suggestions: genericSuggestions,
			warnings,
		};
	}

	if (normalizedText.length < 800) {
		warnings.push("Extracted text is very short. Score may be incomplete.");
	}

	return {
		ok: true,
		method: input.method,
		text: input.text,
		normalizedText,
		textLength: normalizedText.length,
		warnings: Array.from(new Set(warnings)),
		metadata: {
			pages: input.pages,
			lineCount: input.lineCount ?? normalizedText.split("\n").filter(Boolean).length,
			extractionStats: input.extractionStats,
			wordCount: wordCount(normalizedText),
			characterCount: normalizedText.length,
		},
	};
}

function parseFailure(input: {
	method?: ResumeParseMethod;
	errorCode: ResumeParseErrorCode;
	message: string;
	details?: string;
	warnings?: string[];
	suggestions?: string[];
}): ParsedResume {
	return {
		ok: false,
		method: input.method,
		errorCode: input.errorCode,
		message: input.message,
		details: input.details,
		suggestions: input.suggestions ?? genericSuggestions,
		warnings: input.warnings ?? [],
	};
}

export async function parseResumeFile(input: {
	fileBuffer: Buffer;
	filename: string;
	mimeType: string;
}): Promise<ParsedResume> {
	if (input.fileBuffer.length === 0) {
		return parseFailure({
			errorCode: "EMPTY_FILE",
			message: "Resume file is empty.",
			suggestions: genericSuggestions,
		});
	}

	const lowerFilename = input.filename.toLowerCase();

	try {
		if (input.mimeType === "application/pdf" || lowerFilename.endsWith(".pdf")) {
			const parsed = await parsePdfBuffer(input.fileBuffer);
			return success({
				method: "pdf",
				text: parsed.text,
				warnings: parsed.warnings,
				pages: parsed.pages,
				lineCount: parsed.lines.filter(Boolean).length,
				extractionStats: parsed.extractionStats,
			});
		}

		if (
			input.mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
			lowerFilename.endsWith(".docx")
		) {
			const parsed = await mammoth.extractRawText({ buffer: input.fileBuffer });
			return success({
				method: "docx",
				text: parsed.value ?? "",
				warnings: parsed.messages.map((message) => message.message),
			});
		}

		if (input.mimeType === "application/msword" || lowerFilename.endsWith(".doc")) {
			const parsed = await parseDocBuffer(input.fileBuffer);
			return success({
				method: "doc",
				text: parsed.text,
				warnings: parsed.warnings,
			});
		}
	} catch (error) {
		const method = lowerFilename.endsWith(".pdf") ? "pdf" : lowerFilename.endsWith(".docx") ? "docx" : "doc";
		return parseFailure({
			method,
			errorCode: "PARSE_FAILED",
			message: "We could not extract readable text from this resume.",
			details: error instanceof Error ? error.message : "Parser failed.",
			suggestions:
				method === "doc"
					? ["Save the file as DOCX and upload again.", "Export the resume as a text-based PDF."]
					: genericSuggestions,
		});
	}

	return parseFailure({
		errorCode: "UNSUPPORTED_FILE_TYPE",
		message: "Unsupported resume file type.",
		suggestions: ["Upload a PDF, DOC, or DOCX resume."],
	});
}
