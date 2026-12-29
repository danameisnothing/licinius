import type { Result } from "./try-catch";

export function validateRepoURL(url: string): Result<URL, string> {
	const parsed = URL.parse(url);
	// if null / undefined
	if (!parsed)
		return {
			data: null,
			err: 'Invalid URL format received'
		};
	if (parsed.port !== '')
		return {
			data: null,
			err: 'Invalid port specified'
		};
	return {
		data: parsed,
		err: null
	};
}
