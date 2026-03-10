export async function fetchSlowData(): Promise<{
	message: string;
	timestamp: string;
}> {
	await new Promise((resolve) => setTimeout(resolve, 2000));
	return {
		message: "Data loaded successfully!",
		timestamp: new Date().toISOString(),
	};
}
