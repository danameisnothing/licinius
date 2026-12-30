import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getRun } from 'workflow/api';

import { getDb } from '#lib/db/mongo.ts';
import type Report from '#lib/models/reports.ts';
import type { ScanEvent } from '#lib/utils/stream-log.ts';

const encoder = new TextEncoder();

function sseMessage(event: ScanEvent | { type: 'heartbeat'; timestamp: string }, id?: number): string {
	const lines: string[] = [];
	if (id !== undefined) lines.push(`id: ${id}`);
	lines.push('event: scan');
	lines.push(`data: ${JSON.stringify(event)}`);
	lines.push('', '');
	return lines.join('\n');
}

export const GET: RequestHandler = async ({ params, request }) => {
	const reports = (await getDb()).collection<Report>('reports');
	const report = await reports.findOne({ _id: params.id });
	if (report === null) return error(404, 'Scan not found');

	const url = new URL(request.url);
	const lastEventId = request.headers.get('last-event-id');
	const startIndexParam = url.searchParams.get('startIndex') ?? lastEventId;
	let startIndex: number | undefined;
	if (startIndexParam !== null) {
		const parsed = Number.parseInt(startIndexParam, 10);
		// SSE ids are the stream chunk index. Reconnect from the next chunk.
		if (Number.isFinite(parsed) && parsed >= 0) startIndex = parsed + 1;
	}

	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			let closed = false;
			let index = startIndex ?? 0;

			const send = (event: ScanEvent, id?: number) => {
				if (closed) return;
				try {
					controller.enqueue(encoder.encode(sseMessage(event, id)));
				} catch {
					closed = true;
				}
			};

			const heartbeat = setInterval(() => {
				if (closed) return;
				try {
					controller.enqueue(
						encoder.encode(
							sseMessage({ type: 'heartbeat', timestamp: new Date().toISOString() })
						)
					);
				} catch {
					closed = true;
				}
			}, 15000);

			const cleanup = () => {
				clearInterval(heartbeat);
				if (!closed) {
					closed = true;
					try {
						controller.close();
					} catch {
						// already closed
					}
				}
			};

			request.signal.addEventListener('abort', cleanup, { once: true });

			try {
				if (report.run_id) {
					const run = getRun(report.run_id);
					if (await run.exists) {
						const reader = run.getReadable<ScanEvent>({ startIndex }).getReader();
						try {
							while (!closed) {
								const { done, value } = await reader.read();
								if (done) break;
								if (!value) continue;

								send(value, index);
								index++;

								if (value.type === 'done' || value.type === 'error') {
									if (value.type === 'done') {
										// Stream will close right after `done`.
										continue;
									}
								}
							}
						} finally {
							await reader.cancel().catch(() => {});
							reader.releaseLock();
						}
						cleanup();
						return;
					}
				}

				// Fallback for finished reports whose workflow stream is unavailable.
				if (report.result) {
					send({ type: 'result', result: report.result, timestamp: new Date().toISOString() });
				}
				if (report.error) {
					send({ type: 'error', message: report.error, timestamp: new Date().toISOString() });
				}
				if (report.finished) {
					send({ type: 'done', timestamp: new Date().toISOString() });
				} else {
					send({
						type: 'error',
						message: 'Scan workflow run is not available yet',
						timestamp: new Date().toISOString()
					});
				}
				cleanup();
			} catch (err) {
				const message = err instanceof Error ? err.message : String(err);
				send({ type: 'error', message, timestamp: new Date().toISOString() });
				cleanup();
			}
		},
		cancel() {
			// Reader is cancelled through the request abort signal.
		}
	});

	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream; charset=utf-8',
			'Cache-Control': 'no-cache, no-transform',
			Connection: 'keep-alive',
			'X-Accel-Buffering': 'no'
		}
	});
};
