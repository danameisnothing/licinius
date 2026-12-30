import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';

import { start } from 'workflow/api';
import { nanoid } from 'nanoid';

import { validateRepoURL } from '#lib/utils/url-validate.ts';
import { tryCatch } from '#lib/utils/try-catch.ts';
import { getDb } from '#lib/db/mongo.ts';
import type Report from '#lib/models/reports.ts';
import { scan } from '../../../workflows/scan';
import { LICINIUS_ID_RETRIEVE_LENGTH } from '#lib/constants/constants.ts';

async function generateEmptyID(): Promise<string> {
	const reports = (await getDb()).collection<Report>('reports');
	while (true) {
		const tid = nanoid(LICINIUS_ID_RETRIEVE_LENGTH);
		if (
			(await reports.findOne({
				_id: tid
			})) !== null
		)
			continue;

		return tid;
	}
}

export const POST: RequestHandler = async ({ request }) => {
	// https://www.youtube.com/watch?v=Y6jT-IkV0VM&t=393s
	const { data: req_parse, err: err_req } = await tryCatch(request.json());
	// https://svelte.dev/docs/kit/routing#server
	if (err_req !== null) return error(400, 'Invalid JSON for request body');

	const target_url = req_parse['repo_url'];
	if (target_url === null || target_url === undefined)
		return error(400, `Required 'repo_url' field not specified / 'repo_url' field is empty`);
	const { data: parse_res, err: parse_err } = validateRepoURL(target_url.toString());
	if (parse_err !== null) return error(400, parse_err);

	// https://stackoverflow.com/a/13673475
	// TODO: constants for providers somehow?
	// TODO: support GitLab
	// TODO: this just won't support independent Git providers?
	// TODO: add this to validateRepoURL's logic, once we get proper provider registration?
	if (parse_res.hostname !== 'github.com')
		return error(400, `Unsupported Git provider, only 'github.com' is supported as a provider`);
	// FIXME: below validation ASSUMES GitHub! Split onto lib!
	// Trim the trailing slash, and filter for leading slash in URL causing failure in validation (e.g. `https://github.com/torvalds/linux/`, where the leading slash would cause the array length to not be equal to 2)
	const path_parts: string[] = parse_res.pathname
		.substring(1)
		.split('/')
		.filter((e) => e !== '');
	if (path_parts.length !== 2)
		return error(
			400,
			'Invalid GitHub repository given, check for typos in the repository destination'
		);
	
	const reports = (await getDb()).collection<Report>('reports');
	const tid = await generateEmptyID();
	const { err } = await tryCatch(
		reports.insertOne({
			_id: tid,
			provider: 'github.com', // FIXME: HARDCODED!
			repo_owner: path_parts[0],
			repo_name: path_parts[1],
			scan_date: new Date(),
			finished: false
		})
	);
	if (err !== null) return error(500, 'Unknown error occured when trying contact the database');

	const { data: run, err: err_start } = await tryCatch(start(scan, [tid]));
	if (err_start !== null || run === null) {
		await reports.updateOne(
			{ _id: tid },
			{ $set: { finished: true, error: 'Failed to start the scan workflow' } }
		);
		return error(500, 'Unknown error occured when starting the scan workflow');
	}

	const { err: err_update } = await tryCatch(
		reports.updateOne({ _id: tid }, { $set: { run_id: run.runId } })
	);
	if (err_update !== null)
		return error(500, 'Unknown error occured when saving the workflow run ID');

	// https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/202
	return Response.json({
		'id': tid
	}, { status: 202 });
};
