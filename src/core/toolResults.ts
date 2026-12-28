const toolSuccess = <T extends Record<string, unknown>>(
	structuredContent: T,
): { content: [{ type: 'text'; text: string }]; structuredContent: T } => ({
	content: [{ type: 'text', text: JSON.stringify(structuredContent) }],
	structuredContent,
});

export { toolSuccess };
