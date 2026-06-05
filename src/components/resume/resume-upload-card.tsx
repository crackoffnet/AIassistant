"use client";

import { useState } from "react";
import { Loader2, UploadCloud } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { ScoreResult } from "@/components/resume/score-card";
import { ApiFetchError, apiFetchJson } from "@/lib/http/client";

type UploadResult = {
	ok: true;
	resumeId: string;
	scoreId: string;
	parse: {
		method: "pdf" | "docx" | "doc";
		textLength: number;
		pages?: number;
		warnings: string[];
	};
	profile?: unknown;
	scores: ScoreResult;
	recommendations: string[];
	strengths: string[];
	issues: string[];
};

type UploadError = {
	ok?: false;
	code?: string;
	message?: string;
	details?: string;
	error?: string;
	suggestions?: string[];
};

export function ResumeUploadCard({
	onFailure,
	onResult,
}: {
	onFailure?: (error: UploadError) => void;
	onResult: (result: UploadResult) => void;
}) {
	const [isUploading, setIsUploading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [lastAnalyzedFilename, setLastAnalyzedFilename] = useState<string | null>(null);

	async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setIsUploading(true);
		setError(null);

		const form = event.currentTarget;
		const formData = new FormData(form);
		const selectedFile = formData.get("resume");
		const selectedFilename = selectedFile instanceof File ? selectedFile.name : null;

		try {
			const payload = await apiFetchJson<UploadResult | UploadError>("/api/resumes/upload", {
				method: "POST",
				body: formData,
			});

			if (!payload.ok) {
				const uploadError = payload as UploadError;
				onFailure?.(uploadError);
				throw new Error(uploadError.message ?? uploadError.error ?? "Upload failed.");
			}

			onResult(payload);
			setLastAnalyzedFilename(selectedFilename);
			form.reset();
		} catch (uploadError) {
			if (uploadError instanceof ApiFetchError && uploadError.payload) {
				onFailure?.(uploadError.payload as UploadError);
			}
			setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
		} finally {
			setIsUploading(false);
		}
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>Upload resume</CardTitle>
				<CardDescription>Upload PDF, DOC, or DOCX. Max 5 MB. Files stay private in MinIO.</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={handleSubmit}>
					<div>
						<label className="mb-2 block text-sm font-semibold text-[#24362d]" htmlFor="targetRole">
							Target role
						</label>
						<Input id="targetRole" name="targetRole" placeholder="Product analyst, backend engineer..." />
					</div>
					<div>
						<label className="mb-2 block text-sm font-semibold text-[#24362d]" htmlFor="resume">
							Resume file
						</label>
						<Input
							id="resume"
							name="resume"
							type="file"
							accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
							required
							className="file:mr-3 file:rounded-md file:border-0 file:bg-[#e9f2ed] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[#173a31]"
						/>
					</div>
					{error ? (
						<div className="rounded-md border border-[#f3c4be] bg-[#fff3f1] px-3 py-2 text-sm text-[#9c3024]">
							{error}
						</div>
					) : null}
					{lastAnalyzedFilename ? (
						<div className="rounded-md border border-[#b9dcc8] bg-[#effaf3] px-3 py-2 text-sm text-[#27533b]">
							Last analyzed: {lastAnalyzedFilename}
						</div>
					) : null}
					<Button className="w-full" disabled={isUploading} type="submit">
						{isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
						{isUploading ? "Scoring..." : "Score resume"}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
