import type { Actions } from './$types';
import { tryCatch } from '#lib/utils/try-catch.ts';
import { fail } from '@sveltejs/kit';
import { validateRepoURL } from '#lib/utils/url-validate.ts';
import { Octokit } from 'octokit';
import { GitHubProvider, GitHubResponseError } from '#lib/providers/github.ts';
import { GITHUB_API_KEY } from '$app/env/private';
import { getValidAnalyzers, getValidFilesFromAnalyzer, type DependencyHierarchy } from '#lib/analyzers/register.ts';
import '#lib/analyzers/includers.ts';

export const actions = {
	submit: async ({ request }) => {
		const { data: req_res, err: err_req } = await tryCatch(request.formData());
		if (err_req !== null) return fail(400, 'Invalid form data format received');

		// TODO: maybe change generic_error type to a string, so we could parse it better on the frontend, and style accordingly?
		const target_url = req_res.get('repo_url');
		if (!target_url)
			return fail(400, {
				generic_error: true,
				message: 'Required `repo_url` field not specified / `repo_url` field is empty',
				url: target_url
			});
		const {data: parse_res, err: parse_err} = validateRepoURL(target_url.toString());
		if (parse_err !== null) return fail(400, {
			generic_error: true,
			message: parse_err,
			url: target_url
		});

		// https://stackoverflow.com/a/13673475
		// TODO: constants for providers somehow?
		// TODO: support GitLab
		// TODO: this just won't support independent Git providers?
		// TODO: add this to validateRepoURL's logic, once we get proper provider registration?
		if (parse_res.hostname !== 'github.com')
			return fail(400, {
				generic_error: true,
				message: 'Unsupported Git provider, only `github.com` is supported as a provider',
				url: target_url
			});
		// FIXME: below validation ASSUMES GitHub! Split onto lib!
		// Trim the trailing slash, and filter for leading slash in URL causing failure in validation (e.g. `https://github.com/torvalds/linux/`, where the leading slash would cause the array length to not be equal to 2)
		const path_parts: string[] = parse_res.pathname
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

		const github = new GitHubProvider({ api_key: GITHUB_API_KEY });
		const set_repo_res = await github.setTargetRepo({
			owner: path_parts[0],
			repo: path_parts[1]
		});
		if (set_repo_res != GitHubResponseError.Success) {
			const cond = set_repo_res == GitHubResponseError.RepoNotFound;
			return fail(cond ? 404 : 400, {
				generic_error: true,
				message: cond ? 'Requested GitHub repository is not found' : 'An unknown error occured while fetching the target GitHub repository',
				url: target_url
			});
		}

		const file_res = await github.getFiles();
		if (file_res.code != GitHubResponseError.Success) {
			return fail(400, {
				generic_error: true,
				message: 'An unknown error occured while gathering files from the target GitHub repository',
				url: target_url
			})
		}

		// do fixed-scan for now
		// TODO: maybe later fetch all files and scan for links that hasn't been credited properly? (e.g. StackOverflow)
		// TODO: use a real logging framework!
		console.log(`[DEBUG] got these as files : ${file_res.value}`);
		const provider_matches = getValidAnalyzers(file_res.value!);
		if (provider_matches.length < 1) {
			return fail(400, {
				generic_error: true,
				// TODO: attach a supported scanners  / languages in the message!
				message: 'No relevant dependency files detected on target repository',
				url: target_url
			});
		}

		console.log(`[DEBUG] Found providers : ${provider_matches.map((v) => v.id).join(', ')}`);

		const dependencies: DependencyHierarchy = {
			name: path_parts[1],
			dependency: null, // PLACEHOLDER
			license: null, // PLACEHOLDER
			fail: false
		};
		for (let i = 0; i < provider_matches.length; i++) {
			console.log(`[DEBUG] Running provider \'${provider_matches[i].id}\'`);
			const matches: string[] = getValidFilesFromAnalyzer(file_res.value!, provider_matches[i]);;

			console.log(`[DEBUG] Repo content matches from pre-defined matchers : ${matches.join(', ')}`);
			const with_files = new Map<string, string>();

			for (let j = 0; j < matches.length; j++) {
				const file_cont = await github.getContent(matches[j]);
				if (file_cont.code != GitHubResponseError.Success) {
					// FIXME: more robust than this, so that one failure could not dump this entire process
					// TODO: retry logic!
					return fail(400, {
						generic_error: true,
						// TODO: attach a supported scanners  / languages in the message!
						message: 'No relevant dependency files detected on target repository',
						url: target_url
					})
				}

				with_files.set(matches[j], file_cont.value!);
			}
			provider_matches[i].fun(with_files, dependencies);
		};

		// TODO: error handling!
		//console.log(await github.getContent("FreeBSD_old/run.rb"));
		// TODO: once we get the files, if none match our pre-determined filters, we immediately bail with non-supported repo found (unless the user also chose an option for deep scan (only for detecting unattributed material))
		// TODO: for the filters, we run with some kind of registerFilter("requirements.txt", function) for specific languages?

		// TODO: check for undefined API key?
		/*const octokit = new Octokit({
			auth: GITHUB_API_KEY
		});*/

		await new Promise((resolve) => setTimeout(resolve, 1000));

		return {
			success: true,
			url: target_url
		};
	}
} satisfies Actions;
