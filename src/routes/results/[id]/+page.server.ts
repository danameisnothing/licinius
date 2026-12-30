import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import { getDb } from '#lib/db/mongo.ts';
import type Report from '#lib/models/reports.ts';

function serializeReport(report: Report) {
	return {
		id: report._id ?? '',
		provider: report.provider,
		repo_owner: report.repo_owner,
		repo_name: report.repo_name,
		scan_date: report.scan_date instanceof Date ? report.scan_date.toISOString() : report.scan_date,
		finished: report.finished,
		run_id: report.run_id ?? null,
		result: report.result ?? null,
		error: report.error ?? null
	};
}

export const load: PageServerLoad = async ({ params }) => {
	const reports = (await getDb()).collection<Report>('reports');
	const report = await reports.findOne({ _id: params.id });
	if (report === null) throw error(404, 'Scan not found');

	return {
		report: serializeReport(report)
	};
};
