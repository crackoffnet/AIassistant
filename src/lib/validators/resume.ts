import { z } from "zod";

export const allowedResumeMimeTypes = [
	"application/pdf",
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	"application/msword",
] as const;

export const allowedResumeExtensions = [".pdf", ".docx", ".doc"] as const;

export function getMaxResumeFileSizeBytes() {
	const configured = Number(process.env.RESUME_MAX_FILE_SIZE_MB ?? "5");
	const megabytes = Number.isFinite(configured) && configured > 0 ? configured : 5;
	return megabytes * 1024 * 1024;
}

export function getMaxResumeFileSizeMb() {
	return getMaxResumeFileSizeBytes() / 1024 / 1024;
}

export const uploadResumeFormSchema = z.object({
	targetRole: z
		.string()
		.trim()
		.max(120, "Target role must be 120 characters or fewer.")
		.optional()
		.transform((value) => value || undefined),
});

export function validateResumeFile(file: File) {
	const filename = file.name.trim();
	const lowerFilename = filename.toLowerCase();
	const hasAllowedExtension = allowedResumeExtensions.some((extension) => lowerFilename.endsWith(extension));

	if (!filename || filename.includes("/") || filename.includes("\\") || /[\u0000-\u001f]/.test(filename)) {
		return "Resume filename is not safe. Rename the file and try again.";
	}

	if (!hasAllowedExtension) {
		return "Upload a PDF, DOC, or DOCX resume.";
	}

	if (!allowedResumeMimeTypes.includes(file.type as (typeof allowedResumeMimeTypes)[number])) {
		return "Upload a PDF, DOC, or DOCX resume.";
	}

	if (file.size > getMaxResumeFileSizeBytes()) {
		return `Resume file must be ${getMaxResumeFileSizeMb()} MB or smaller.`;
	}

	if (file.size === 0) {
		return "Resume file cannot be empty.";
	}

	return null;
}
