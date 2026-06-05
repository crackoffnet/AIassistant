import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

import type { TailoredCvContentJson } from "@/lib/resume/generate-tailored-cv";

function paragraph(text: string) {
	return new Paragraph({
		children: [new TextRun(text)],
	});
}

function bullet(text: string) {
	return new Paragraph({
		bullet: { level: 0 },
		children: [new TextRun(text)],
	});
}

function heading(text: string) {
	return new Paragraph({
		heading: HeadingLevel.HEADING_2,
		children: [new TextRun(text)],
	});
}

export async function generateTailoredCvDocx(input: {
	contentJson: TailoredCvContentJson;
}): Promise<Buffer> {
	const content = input.contentJson;
	const children: Paragraph[] = [
		new Paragraph({
			heading: HeadingLevel.TITLE,
			children: [new TextRun(content.contact.name ?? "Tailored CV")],
		}),
		paragraph([content.contact.email, content.contact.phone, content.contact.linkedin, content.contact.github].filter(Boolean).join(" | ")),
		paragraph(content.headline),
		heading("Summary"),
		paragraph(content.summary),
		heading("Skills"),
		...(content.skills.length ? content.skills.map(bullet) : [paragraph("No skills extracted.")]),
		heading("Experience"),
		...(content.experience.length
			? content.experience.flatMap((item) => [
					paragraph([item.title, item.company, item.startDate, item.endDate].filter(Boolean).join(" | ") || "Experience"),
					...item.bullets.map(bullet),
				])
			: [paragraph("No experience extracted.")]),
		heading("Education"),
		...(content.education.length
			? content.education.map((item) => bullet([item.degree, item.field, item.school, item.year].filter(Boolean).join(", ")))
			: [paragraph("No education extracted.")]),
	];

	if (content.certifications.length) {
		children.push(heading("Certifications"), ...content.certifications.map(bullet));
	}

	const doc = new Document({
		sections: [{ children }],
	});

	return Buffer.from(await Packer.toBuffer(doc));
}
