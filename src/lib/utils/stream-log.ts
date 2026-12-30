import { getWritable } from 'workflow';

export type DependencyNode = {
	name: string;
	license: string | null;
	dependency: DependencyNode[] | null;
	fail: boolean;
	// true: compatible with parent license, false: incompatible, null: unknown
	compatible?: boolean | null;
};

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export type ScanEvent =
	| { type: 'log'; level: LogLevel; message: string; timestamp: string }
	| { type: 'stage'; stage: string; message: string; timestamp: string }
	| {
			type: 'dependency';
			name: string;
			license: string | null;
			parent: string;
			depth: number;
			cached: boolean;
			compatible: boolean | null;
			timestamp: string;
	  }
	| { type: 'result'; result: DependencyNode; timestamp: string }
	| { type: 'error'; message: string; timestamp: string }
	| { type: 'done'; timestamp: string };

export function nowISO(): string {
	return new Date().toISOString();
}

// All writes share one queue so concurrent console.log calls never fight over
// the stream writer lock, and so a step can await flushEvents() before it returns.
let writeQueue: Promise<void> = Promise.resolve();

export function emitEvent(event: ScanEvent): Promise<void> {
	let writable: WritableStream<ScanEvent>;
	try {
		writable = getWritable<ScanEvent>();
	} catch {
		// Called outside a workflow step (or stream unavailable). Ignore.
		return Promise.resolve();
	}

	const task = writeQueue.then(async () => {
		let writer: WritableStreamDefaultWriter<ScanEvent> | undefined;
		try {
			writer = writable.getWriter();
			await writer.write(event);
		} catch {
			// Never let logging break the scan.
		} finally {
			writer?.releaseLock();
		}
	});
	writeQueue = task;
	return task;
}

export function flushEvents(): Promise<void> {
	return writeQueue;
}

export function emitStage(stage: string, message: string): Promise<void> {
	return emitEvent({ type: 'stage', stage, message, timestamp: nowISO() });
}

export function emitError(message: string): Promise<void> {
	return emitEvent({ type: 'error', message, timestamp: nowISO() });
}

export function emitDone(): Promise<void> {
	return emitEvent({ type: 'done', timestamp: nowISO() });
}

function formatArgs(args: unknown[]): string {
	return args
		.map((arg) => {
			if (typeof arg === 'string') return arg;
			if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
			try {
				return JSON.stringify(arg);
			} catch {
				return String(arg);
			}
		})
		.join(' ');
}

const INSTALL_KEY = Symbol.for('licinius.console.stream.installed');

/**
 * Mirrors every server console.log/info/warn/error/debug call into the current
 * workflow run stream as a `log` event. Safe to call more than once, and safe
 * to call outside a workflow step (it then does nothing extra).
 */
export function installConsoleStream(): void {
	const g = globalThis as unknown as Record<symbol, boolean | undefined>;
	if (g[INSTALL_KEY]) return;
	g[INSTALL_KEY] = true;

	const methods: Array<[('log' | 'info' | 'warn' | 'error' | 'debug'), LogLevel]> = [
		['log', 'info'],
		['info', 'info'],
		['warn', 'warn'],
		['error', 'error'],
		['debug', 'debug']
	];

	for (const [method, level] of methods) {
		const original = console[method].bind(console);
		(console as unknown as Record<string, (...data: unknown[]) => void>)[method] = (
			...args: unknown[]
		) => {
			original(...args);
			void emitEvent({
				type: 'log',
				level,
				message: formatArgs(args),
				timestamp: nowISO()
			});
		};
	}
}
