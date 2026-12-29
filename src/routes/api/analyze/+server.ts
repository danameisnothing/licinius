import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { tryCatch } from '#lib/utils/try-catch.ts';

export const POST: RequestHandler = async ({ request, cookies }) => {
	// https://www.youtube.com/watch?v=Y6jT-IkV0VM&t=393s
	const { data: repo, err } = await tryCatch(request.json());
	// https://svelte.dev/docs/kit/routing#server
	if (err !== null) return error(400, 'Invalid JSON for request body');
    // TODO: validate a real URL schema
	return Response.json({
		test: 'we ok'
	});
};
