type AuditEvent = {
	action: string;
	userId?: string;
	metadata?: Record<string, unknown>;
};

export async function writeAuditLogPlaceholder(event: AuditEvent) {
	void event;
}
