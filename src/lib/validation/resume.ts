import { z } from "zod";

export const MAX_RESUME_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export const allowedResumeMimeTypes = [
	"application/pdf",
	"application/msword",
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	"text/plain",
] as const;

export const resumeUploadMetadataSchema = z.object({
	targetTitle: z.string().trim().max(120).optional(),
	turnstileToken: z.string().trim().optional(),
});

export function validateResumeFile(file: File) {
	if (!allowedResumeMimeTypes.includes(file.type as (typeof allowedResumeMimeTypes)[number])) {
		return "Unsupported file type. Upload a PDF, DOC, DOCX, or TXT resume.";
	}

	if (file.size > MAX_RESUME_FILE_SIZE_BYTES) {
		return "Resume file is too large. Upload a file up to 5 MB.";
	}

	return null;
}
