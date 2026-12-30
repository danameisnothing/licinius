import { FatalError } from 'workflow';

import type Report from '#lib/models/reports.ts';
import { db } from '#lib/db/mongo.ts';
import { GitHubProvider, GitHubResponseError, type FilesResult } from '#lib/providers/github.ts';
import { getValidAnalyzers, getValidFilesFromAnalyzer, type DependencyHierarchy } from '#lib/analyzers/register.ts';
import { GITHUB_API_KEY } from '$app/env/private';

import { registerAnalyzers } from '#lib/analyzers/includers.ts';

// TODO: we only support GitHub for now!
const github = new GitHubProvider({ api_key: GITHUB_API_KEY });

// https://workflow-sdk.dev/docs/errors/node-js-module-in-workflow#quick-fix
async function getReport(id: string) {
    'use step';

    const reports = db().collection<Report>('reports');

    // simply let Vercel retry if any exception occured
	const rep = await reports.findOne({
		_id: id
	});
	if (rep === null) throw new FatalError(`Couldn't find report ID in database : ${id}`);

    return rep;
}

async function getGitHubRepoFiles(rep: Report) {
	'use step';

	// TODO: we only support GitHub for now!
	const set_repo_res = await github.setTargetRepo({
		owner: rep.repo_owner,
		repo: rep.repo_name
	});
	if (set_repo_res != GitHubResponseError.Success) {
		const cond = set_repo_res == GitHubResponseError.RepoNotFound;
		throw new Error(
			cond
				? 'Requested GitHub repository is not found'
				: 'An unknown error occured while fetching the target GitHub repository'
		);
	}

	const file_res = await github.getFiles();
	if (file_res.code != GitHubResponseError.Success)
		throw new Error(
			'An unknown error occured while gathering files from the target GitHub repository'
		);

    return file_res;
}

async function runAnalyzersAndGetRelevantFiles(rep: Report, files: FilesResult) {
    'use step';

    registerAnalyzers();

    // do fixed-scan for now
	// TODO: maybe later fetch all files and scan for links that hasn't been credited properly? (e.g. StackOverflow)
	// TODO: use a real logging framework!
	console.log(`[SCAN] got these as files : ${files.value}`);
	const provider_matches = getValidAnalyzers(files.value!);
    console.log(provider_matches);
	if (provider_matches.length < 1) throw new FatalError('No relevant dependency files detected on target repository');

	console.log(`[SCAN] Found providers : ${provider_matches.map((v) => v.id).join(', ')}`);

	const dependencies: DependencyHierarchy = {
		name: rep.repo_name,
		dependency: null, // PLACEHOLDER
		license: null, // PLACEHOLDER
		fail: false
	};
	for (let i = 0; i < provider_matches.length; i++) {
		console.log(`[DEBUG] Running provider '${provider_matches[i].id}'`);
		const matches: string[] = getValidFilesFromAnalyzer(files.value!, provider_matches[i]);

		console.log(`[DEBUG] Repo content matches from pre-defined matchers : ${matches.join(', ')}`);
		const with_files = new Map<string, string>();

		for (let j = 0; j < matches.length; j++) {
			const file_cont = await github.getContent(matches[j]);
            // FIXME: more robust than this, so that one failure could not dump this entire process
            // TODO: retry logic!
            // TODO: attach a supported scanners  / languages in the message!
			if (file_cont.code != GitHubResponseError.Success) throw new Error('No relevant dependency files detected on target repository');

			with_files.set(matches[j], file_cont.value!);
		}
		provider_matches[i].fun(with_files, dependencies);
	}
}

export async function scan(id: string) {
	'use workflow';

    const rep = await getReport(id);

    const files = await getGitHubRepoFiles(rep);
    await runAnalyzersAndGetRelevantFiles(rep, files);
}
