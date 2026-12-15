import type { Actions } from './$types';
import { tryCatch } from '#lib/utils/try-catch.ts';
import { fail } from '@sveltejs/kit';
import { validateRepoURL } from '#lib/utils/url-validate.ts';
import { Octokit } from 'octokit';
import { GitHubProvider } from '#lib/providers/github.ts';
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
        const parse_res = validateRepoURL(target_url.toString());
        if (!parse_res.data) return fail(400, {
				generic_error: true,
				message: parse_res.err,
				url: target_url
			});

		const parsed = URL.parse(target_url.toString())!;
		// https://stackoverflow.com/a/13673475
		// TODO: constants for providers somehow?
		// TODO: support GitLab
		// TODO: this just won't support independent Git providers?
        // TODO: add this to validateRepoURL's logic, once we get proper provider registration?
		if (parsed.hostname !== 'github.com')
			return fail(400, {
				generic_error: true,
				message: 'Unsupported Git provider, only `github.com` is supported as a provider',
				url: target_url
			});
		// FIXME: below validation ASSUMES GitHub! Split onto lib!
		// Trim the trailing slash, and filter for leading slash in URL causing failure in validation (e.g. `https://github.com/torvalds/linux/`, where the leading slash would cause the array length to not be equal to 2)
		const path_parts: string[] = parsed.pathname
			.substring(1)
			.split('/')
			.filter((e) => e !== '');
		if (path_parts.length !== 2)
			return fail(400, {
				generic_error: true,
				message: 'Invalid GitHub repository given, check for typos in the repository destination',
				url: target_url
			});
		// good enuff?

        const github = new GitHubProvider({api_key: GITHUB_API_KEY});
        console.log(await github.getFiles({
            owner: path_parts[0],
            repo: path_parts[1]
        }));

		// TODO: check for undefined API key?
		/*const octokit = new Octokit({
			auth: GITHUB_API_KEY
		});
		// TODO: wrap with tryCatch
		const {
			data: { default_branch, license }
		} = await octokit.rest.repos.get({
			owner: path_parts[0],
			repo: path_parts[1]
		}); // TODO: grab license {license.spdx_id}
		
		const {
			data: { tree, sha }
		} = await octokit.rest.git.getTree({
			owner: path_parts[0],
			repo: path_parts[1],
			tree_sha: default_branch, // neat, "The SHA1 value *or ref (branch or tag) name of the tree*."
			recursive: 'true' // FIXME: is this required?
		});
        // https://bobbyhadz.com/blog/javascript-includes-case-insensitive
		const candidates = tree.filter((e) => {
            const cand = e.path.toLowerCase();
            return e.type === 'blob' && (cand.includes("LICENSE".toLowerCase()) || cand.includes("COPYING".toLowerCase()) || cand.includes("requirements.txt"))
        });
		console.log('');
		console.log(tree);
		console.log('');
		console.log((await octokit.rest.rateLimit.get()).data.rate);*/

		await new Promise((resolve) => setTimeout(resolve, 1000));

		return {
			success: true,
			url: target_url
		};
	}
} satisfies Actions;
