<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import type { PageProps } from './$types';
	import { tryCatch } from '#lib/utils/try-catch.ts';
	import DependencyTree from '#lib/components/DependencyTree.svelte';
	import type { DependencyNode, ScanEvent } from '#lib/utils/stream-log.ts';
	import { licenseBadgeClass } from '#lib/utils/license.ts';
	import { LICINIUS_APP_NAME } from '#lib/constants/constants.ts';

	let { data }: PageProps = $props();

	let report = $derived(data.report);
	let pageId = $derived(report.id);

	type FeedEntry = {
		kind: 'log' | 'stage' | 'system';
		level: 'info' | 'warn' | 'error' | 'debug';
		message: string;
		timestamp: string;
	};

	type DiscoveredDependency = {
		name: string;
		license: string | null;
		parent: string;
		depth: number;
		cached: boolean;
		compatible: boolean | null;
		timestamp: string;
	};

	let status = $state<'connecting' | 'scanning' | 'done' | 'error'>(
		untrack(() => (report.finished ? (report.error ? 'error' : 'done') : 'connecting'))
	);
	let errorMessage = $state(untrack(() => report.error ?? ''));
	let result = $state<DependencyNode | null>(untrack(() => report.result ?? null));
	let logs = $state<FeedEntry[]>([]);
	let dependencies = $state<DiscoveredDependency[]>([]);
	let currentStage = $state('Preparing scan');
	let logBox: HTMLDivElement | undefined = $state();
	let showLog = $state(false);
	let rescanning = $state(false);

	async function handleRescan() {
		if (rescanning) return;
		rescanning = true;
		errorMessage = '';

		const { data: response, err: errFetch } = await tryCatch(
			fetch('/api/submit', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					repo_url: `https://github.com/${report.repo_owner}/${report.repo_name}`
				})
			})
		);
		if (errFetch !== null) {
			errorMessage = `Network request failed: ${errFetch.message}`;
			rescanning = false;
			return;
		}
		if (!response.ok) {
			const { data: text } = await tryCatch(response.text());
			errorMessage = text?.trim() || `Request failed with status ${response.status}`;
			rescanning = false;
			return;
		}
		const { data: body, err: errParse } = await tryCatch(response.json());
		if (errParse !== null || !body || typeof body.id !== 'string') {
			errorMessage = 'The server returned an unexpected response.';
			rescanning = false;
			return;
		}

		await goto(`/results/${body.id}`);
	}

	function addLog(entry: FeedEntry) {
		logs = [...logs.slice(-499), entry];
	}

	function handleEvent(event: ScanEvent) {
		switch (event.type) {
			case 'log':
				addLog({
					kind: 'log',
					level: event.level,
					message: event.message,
					timestamp: event.timestamp
				});
				break;
			case 'stage':
				currentStage = event.message;
				if (status === 'connecting') status = 'scanning';
				addLog({
					kind: 'stage',
					level: 'info',
					message: event.message,
					timestamp: event.timestamp
				});
				break;
			case 'dependency':
				dependencies = [
					...dependencies,
					{
						name: event.name,
						license: event.license,
						parent: event.parent,
						depth: event.depth,
						cached: event.cached,
						compatible: event.compatible ?? null,
						timestamp: event.timestamp
					}
				];
				break;
			case 'result':
				result = event.result;
				break;
			case 'error':
				errorMessage = event.message;
				status = 'error';
				currentStage = 'Scan failed';
				addLog({
					kind: 'system',
					level: 'error',
					message: event.message,
					timestamp: event.timestamp
				});
				break;
			case 'done':
				status = 'done';
				currentStage = 'Scan complete';
				addLog({
					kind: 'system',
					level: 'info',
					message: 'Scan finished.',
					timestamp: event.timestamp
				});
				break;
		}
	}

	$effect(() => {
		const id = pageId;
		if (!id) return;

		let source: EventSource | undefined;
		let disposed = false;

		const connect = () => {
			if (disposed) return;
			source = new EventSource(`/results/${id}/stream`);

			source.addEventListener('scan', (message) => {
				if (disposed) return;
				let parsed: ScanEvent;
				try {
					parsed = JSON.parse((message as MessageEvent).data) as ScanEvent;
				} catch {
					return;
				}
				if (parsed.type === 'done' || parsed.type === 'error') {
					handleEvent(parsed);
					source?.close();
					return;
				}
				handleEvent(parsed);
			});

			source.onerror = () => {
				if (disposed) return;
				if (status !== 'done' && status !== 'error') {
					status = 'connecting';
				}
			};
		};

		connect();

		return () => {
			disposed = true;
			source?.close();
		};
	});

	$effect(() => {
		if (logs.length > 0 && logBox) {
			logBox.scrollTop = logBox.scrollHeight;
		}
	});

	function countNodes(node: DependencyNode | null): number {
		if (!node) return 0;
		return 1 + (node.dependency ?? []).reduce((sum, child) => sum + countNodes(child), 0);
	}

	function countIncompatible(node: DependencyNode | null): number {
		if (!node) return 0;
		const self = node.compatible === false ? 1 : 0;
		return self + (node.dependency ?? []).reduce((sum, child) => sum + countIncompatible(child), 0);
	}

	let dependencyCount = $derived(countNodes(result) > 0 ? countNodes(result) - 1 : dependencies.length);
	let incompatibleCount = $derived(
		result ? countIncompatible(result) : dependencies.filter((dep) => dep.compatible === false).length
	);

	function formatTime(iso: string): string {
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return '';
		return date.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
	}

	function levelClass(level: FeedEntry['level']): string {
		switch (level) {
			case 'error':
				return 'text-rose-300';
			case 'warn':
				return 'text-amber-300';
			case 'debug':
				return 'text-zinc-500';
			default:
				return 'text-zinc-300';
		}
	}

	let statusLabel = $derived(
		status === 'done'
			? 'Complete'
			: status === 'error'
				? 'Failed'
				: status === 'scanning'
					? 'Scanning'
					: 'Connecting'
	);

	let statusClass = $derived(
		status === 'done'
			? 'border-green-400/25 bg-green-400/10 text-green-300'
			: status === 'error'
				? 'border-rose-400/25 bg-rose-400/10 text-rose-300'
				: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
	);
</script>

<svelte:head>
	<title>{report.repo_owner}/{report.repo_name} — {LICINIUS_APP_NAME}</title>
</svelte:head>

<div class="mx-auto w-full max-w-6xl px-6 py-6">
	<header class="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-5">
		<div class="flex min-w-0 items-center gap-3">
			<a
				href="/"
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-zinc-400 transition hover:border-white/20 hover:text-zinc-100"
				aria-label="Back to home"
			>
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-4 w-4" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" d="M19 12H5m6-6-6 6 6 6" />
				</svg>
			</a>
			<div class="min-w-0">
				<p class="text-xs text-zinc-500">{report.provider}</p>
				<h1 class="truncate text-lg font-semibold tracking-tight text-zinc-100">
					{report.repo_owner}/<span class="text-emerald-300">{report.repo_name}</span>
				</h1>
			</div>
		</div>

		<div class="flex items-center gap-3">
			<button
				type="button"
				onclick={handleRescan}
				disabled={rescanning}
				class="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200 transition hover:border-emerald-400/40 hover:bg-emerald-400/20 disabled:cursor-not-allowed disabled:opacity-60"
			>
				{#if rescanning}
					<span class="h-3 w-3 animate-spin rounded-full border-2 border-emerald-200/30 border-t-emerald-200"></span>
				{:else}
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-3.5 w-3.5" aria-hidden="true">
						<path stroke-linecap="round" stroke-linejoin="round" d="M4 4v6h6M20 20v-6h-6M20 9A8 8 0 0 0 6.3 5.7L4 8m16 8-2.3 2.3A8 8 0 0 1 4 15" />
					</svg>
				{/if}
				{rescanning ? 'Starting...' : 'Re-scan'}
			</button>
			<span class="font-mono text-xs text-zinc-500">ID: {report.id}</span>
			<span class="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium {statusClass}">
				{#if status === 'connecting' || status === 'scanning'}
					<span class="h-1.5 w-1.5 animate-pulse rounded-full bg-current"></span>
				{/if}
				{statusLabel}
			</span>
		</div>
	</header>

	{#if errorMessage}
		<div
			role="alert"
			class="mt-5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
		>
			<p class="font-medium">Scan error</p>
			<p class="mt-1 break-words text-rose-200/80">{errorMessage}</p>
		</div>
	{/if}

	<section class="mt-6 grid gap-4 sm:grid-cols-3">
		<div class="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
			<p class="text-xs uppercase tracking-wider text-zinc-500">Root license</p>
			<p class="mt-2 truncate font-mono text-xl font-semibold text-zinc-100">
				{result?.license ?? '—'}
			</p>
			<span
				class="mt-2 inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium {licenseBadgeClass(result?.license)}"
			>
				{result?.license ? 'Detected' : 'Pending'}
			</span>
		</div>
		<div class="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
			<p class="text-xs uppercase tracking-wider text-zinc-500">Dependencies</p>
			<p class="mt-2 font-mono text-xl font-semibold text-zinc-100">{dependencyCount}</p>
			<p class="mt-2 text-xs text-zinc-400">
				{dependencies.length > 0 ? `${dependencies.length} live events received` : 'Awaiting discoveries'}
			</p>
			{#if incompatibleCount > 0}
				<p class="mt-2 text-xs font-medium text-rose-300">
					{incompatibleCount} incompatible license{incompatibleCount === 1 ? '' : 's'}
				</p>
			{/if}
		</div>
		<div class="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
			<p class="text-xs uppercase tracking-wider text-zinc-500">Started</p>
			<p class="mt-2 font-mono text-sm font-semibold text-zinc-100">
				{report.scan_date ? new Date(report.scan_date).toLocaleString() : '—'}
			</p>
			<p class="mt-2 truncate text-xs text-zinc-400">{currentStage}</p>
		</div>
	</section>

	<div class="mt-6 grid gap-6 lg:grid-cols-5">
		<section
			class="rounded-2xl border border-white/10 bg-zinc-900/50 p-5 {showLog ? 'lg:col-span-3' : 'lg:col-span-5'}"
		>
			<div class="mb-4 flex items-center justify-between gap-3">
				<div>
					<h2 class="text-sm font-semibold text-zinc-100">Dependency tree</h2>
					<p class="mt-0.5 text-xs text-zinc-500">Packages are added as the scan discovers them.</p>
				</div>
				<div class="flex items-center gap-3">
					{#if status === 'connecting' || status === 'scanning'}
						<span class="text-xs text-emerald-300">Live</span>
					{/if}
					<button
						type="button"
						onclick={() => (showLog = !showLog)}
						aria-pressed={showLog}
						class="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-medium text-zinc-300 transition hover:border-emerald-400/30 hover:text-emerald-200"
					>
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-3.5 w-3.5" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" d="m7 8 4 4-4 4m6 0h4" />
						</svg>
						{showLog ? 'Hide terminal' : 'Show terminal'}
					</button>
				</div>
			</div>

			{#if result}
				<DependencyTree node={result} />
			{:else if dependencies.length > 0}
				<ul class="space-y-1.5">
					{#each dependencies as dep, i (i)}
						<li
							class="flex flex-wrap items-center gap-2 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2"
						>
							<span class="min-w-0 flex-1 truncate font-mono text-sm text-zinc-100">
								{dep.name}
							</span>
							<span class="truncate text-xs text-zinc-500">from {dep.parent}</span>
							<span
								class="rounded-md border px-2 py-0.5 text-[11px] font-medium {licenseBadgeClass(dep.license)}"
							>
								{dep.license ?? 'Unknown license'}
							</span>
							{#if dep.compatible === false}
								<span
									class="rounded-md border border-rose-400/30 bg-rose-400/10 px-2 py-0.5 text-[11px] font-medium text-rose-300"
								>
									Incompatible
								</span>
							{/if}
						</li>
					{/each}
				</ul>
			{:else if status === 'done'}
				<p class="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-zinc-500">
					No dependencies were discovered.
				</p>
			{:else}
				<div class="flex flex-col items-center gap-3 rounded-xl border border-dashed border-white/10 px-4 py-10 text-center">
					<span class="h-6 w-6 animate-spin rounded-full border-2 border-emerald-400/20 border-t-emerald-400"></span>
					<p class="text-sm text-zinc-400">Waiting for dependency data...</p>
				</div>
			{/if}
		</section>

		{#if showLog}
		<section class="flex min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80 lg:col-span-2">
			<div class="flex items-center justify-between border-b border-white/5 px-4 py-3">
				<div class="flex items-center gap-2">
					<span class="flex gap-1.5">
						<span class="h-2.5 w-2.5 rounded-full bg-rose-400/70"></span>
						<span class="h-2.5 w-2.5 rounded-full bg-amber-400/70"></span>
						<span class="h-2.5 w-2.5 rounded-full bg-emerald-400/70"></span>
					</span>
					<h2 class="ml-1 text-xs font-medium uppercase tracking-wider text-zinc-400">Live scan log</h2>
				</div>
				<span class="font-mono text-[11px] text-zinc-600">{logs.length} lines</span>
			</div>

			<div bind:this={logBox} class="flex-1 space-y-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
				{#if logs.length === 0}
					<p class="text-zinc-600">Waiting for server logs...</p>
				{/if}
				{#each logs as entry, i (i)}
					<div class="flex gap-2 {entry.kind === 'stage' ? 'text-emerald-300' : levelClass(entry.level)}">
						<span class="shrink-0 text-zinc-600">{formatTime(entry.timestamp)}</span>
						<span class="min-w-0 whitespace-pre-wrap break-words">
							{#if entry.kind === 'stage'}
								<span class="text-emerald-500">▸</span>
							{:else if entry.kind === 'system'}
								<span class="text-zinc-500">•</span>
							{/if}
							{entry.message}
						</span>
					</div>
				{/each}
			</div>
		</section>
		{/if}
	</div>
</div>
