export const sectionAliases: Record<string, string[]> = {
	summary: [
		"summary",
		"profile",
		"professional summary",
		"executive summary",
		"career summary",
		"objective",
		"about",
		"academic profile",
	],
	skills: [
		"skills",
		"technical skills",
		"core skills",
		"key skills",
		"technologies",
		"tools",
		"technical expertise",
		"core competencies",
		"competencies",
		"areas of expertise",
	],
	achievements: [
		"achievements",
		"highlights",
		"selected highlights",
		"selected impact highlights",
		"impact highlights",
		"key achievements",
		"accomplishments",
		"career highlights",
	],
	experience: [
		"experience",
		"work experience",
		"professional experience",
		"employment",
		"employment history",
		"work history",
		"career history",
		"relevant experience",
		"project experience",
		"research experience",
		"teaching",
		"teaching experience",
		"consulting experience",
		"additional experience",
		"earlier experience",
	],
	projects: ["projects", "selected projects", "key projects", "portfolio projects"],
	education: ["education", "academic background", "academic history", "academics"],
	certifications: ["certifications", "certificates", "licenses", "credentials", "certifications and licenses"],
	languages: ["languages", "language skills"],
	publications: ["publications", "papers", "selected publications", "research publications"],
	awards: ["awards", "honors", "honours", "recognition"],
	volunteering: ["volunteering", "volunteer experience", "community involvement"],
	links: ["links", "portfolio", "websites", "online profiles"],
};

export function canonicalSectionName(line: string) {
	const heading = line
		.replace(/:$/, "")
		.replace(/^[#\s-]+/, "")
		.trim()
		.toLowerCase();

	for (const [name, aliases] of Object.entries(sectionAliases)) {
		if (aliases.includes(heading)) {
			return name;
		}
	}

	return null;
}
