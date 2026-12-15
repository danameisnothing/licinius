type Result = {
	data: boolean;
	err: string | null;
};

export function validateRepoURL(url: string): Result {
	const parsed = URL.parse(url);
	// if null / undefined
	if (!parsed)
		return {
			data: false,
			err: 'Invalid URL format received'
		};
	if (parsed.port !== '')
		return {
			data: false,
			err: 'Invalid port specified'
		};
	return {
		data: true,
		err: null
	};
}
