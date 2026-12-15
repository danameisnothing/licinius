import type { Actions } from './$types';
import { tryCatch } from '#lib/utils/try-catch.ts';
import { fail } from '@sveltejs/kit';
import { Octokit } from 'octokit';
import { GITHUB_API_KEY } from '$app/env/private';

export const actions = {
	submit: async ({ request }) => {
		const { data: res, err } = await tryCatch(request.formData());
		if (err) return fail(400, 'Invalid form data format received');

		// TODO: maybe change generic_error type to a string, so we could parse it better on the frontend, and style accordingly?
		const target_url = res.get('repo_url');
		if (!target_url)
			return fail(400, {
				generic_error: true,
				message: 'Required `repo_url` field not specified / `repo_url` field is empty',
				url: target_url
			});
		const parsed = URL.parse(target_url.toString());
		if (!parsed)
			return fail(400, {
				generic_error: true,
				message: 'Invalid URL format received',
				url: target_url
			});
		if (parsed.port !== '')
			return fail(400, {
				generic_error: true,
				message: 'Invalid port specified',
				url: target_url
			});
		// https://stackoverflow.com/a/13673475
		// TODO: constants for providers somehow?
		// TODO: support GitLab
		// TODO: this just won't support independent Git providers?
		if (parsed.hostname !== 'github.com')
			return fail(400, {
				generic_error: true,
				message: 'Unsupported Git provider, only `github.com` is supported as a provider',
				url: target_url
			});
		// FIXME: below validation ASSUMES GitHub! Split onto lib!
		// Trim the trailing slash
		const path_parts: string[] = parsed.pathname.substring(1).split('/');
		if (path_parts.length !== 2)
			return fail(400, {
				generic_error: true,
				message: 'Invalid GitHub repository given, check for typos in the repository destination',
				url: target_url
			});
		// good enuff?

		// TODO: check for undefined API key?
		const octokit = new Octokit({
			auth: GITHUB_API_KEY
		});
		const {
			data: { default_branch, license }
		} = await octokit.rest.repos.get({
			owner: path_parts[0],
			repo: path_parts[1]
		}); // TODO: grab license {license.spdx_id}
		// TODO: research if this REST API differentiate between GPL-2.0-only and GPL-2.0-or-later and the like?
		console.log('');
		console.log(
			await octokit.rest.git.getTree({
				owner: path_parts[0],
				repo: path_parts[1],
				tree_sha: default_branch, // neat, "The SHA1 value *or ref (branch or tag) name of the tree*."
				recursive: 'true' // FIXME: is this required?
			})
		);
		console.log('');
		console.log(await octokit.rest.rateLimit.get());

		await new Promise((resolve) => setTimeout(resolve, 1000));

		return {
			success: true,
			url: target_url
		};
	}
} satisfies Actions;
