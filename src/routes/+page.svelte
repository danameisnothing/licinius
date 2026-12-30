<script lang="ts">
	import type { PageProps } from './$types';
	import { goto } from '$app/navigation';

	import { tryCatch } from '#lib/utils/try-catch.ts';
	import { LICINIUS_APP_NAME, LICINIUS_SUPPORTED_PROVIDERS } from '#lib/constants/constants.ts';

	let { }: PageProps = $props();

	let dest = $state('');
	let loading = $state(false);
	let errorMessage = $state('');

	async function handleSubmit(ev: SubmitEvent) {
		ev.preventDefault();
		const target = dest.trim();
		if (target.length === 0) {
			errorMessage = 'Enter a GitHub repository URL first.';
			return;
		}
		if (loading) return;

		loading = true;
		errorMessage = '';

		const { data: response, err: errFetch } = await tryCatch(
			fetch('/api/submit', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					repo_url: target
				})
			})
		);

		if (errFetch !== null) {
			errorMessage = `Network request failed: ${errFetch.message}`;
			loading = false;
			return;
		}

		if (!response.ok) {
			const { data: text } = await tryCatch(response.text());
			errorMessage = text?.trim() || `Request failed with status ${response.status}`;
			loading = false;
			return;
		}

		const { data: body, err: errParse } = await tryCatch(response.json());
		if (errParse !== null || !body || typeof body.id !== 'string') {
			errorMessage = 'The server returned an unexpected response.';
			loading = false;
			return;
		}

		await goto(`/results/${body.id}`);
	}
</script>

<svelte:head>
	<title>{LICINIUS_APP_NAME} — License scanner for repositories</title>
	<meta
		name="description"
		content="Scan a GitHub repository and trace licenses across its dependency tree with live progress."
	/>
</svelte:head>

<header class="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
	<a href="/" class="flex items-center gap-2.5">
		<span
			class="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-300 to-teal-500 text-sm font-black text-zinc-950 shadow-lg shadow-emerald-500/20"
		>
			L
		</span>
		<span class="text-lg font-semibold tracking-tight">{LICINIUS_APP_NAME}</span>
	</a>
</header>

<main class="mx-auto w-full max-w-6xl px-6 pb-20">
	<section class="mx-auto max-w-3xl pt-12 text-center sm:pt-20">
		<h1 class="text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
			Know every license in your
			<span class="bg-gradient-to-r from-emerald-300 via-green-300 to-teal-300 bg-clip-text text-transparent">
				dependency tree.
			</span>
		</h1>
		<p class="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-zinc-400 sm:text-lg">
			Paste a GitHub repository URL. Licinius detects its license, traces every dependency, checks
			license compatibility, and streams the full scan to your browser as it happens.
		</p>

		<div
			class="mx-auto mt-10 max-w-2xl rounded-2xl border border-white/10 bg-zinc-900/60 p-2 shadow-2xl shadow-zinc-950/60 backdrop-blur"
		>
			<form onsubmit={handleSubmit} class="flex flex-col gap-2 sm:flex-row">
				<label for="repo-url" class="sr-only">Repository URL</label>
				<div class="relative flex-1">
					<span class="pointer-events-none absolute inset-y-0 left-4 flex items-center text-zinc-500">
						<svg viewBox="0 0 24 24" fill="currentColor" class="h-5 w-5" aria-hidden="true">
							<path
								d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.91c.58.1.79-.25.79-.56v-2.17c-3.2.7-3.87-1.37-3.87-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.64 1.59.24 2.76.12 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
							/>
						</svg>
					</span>
					<input
						id="repo-url"
						type="url"
						required
						placeholder="https://github.com/owner/repository"
						bind:value={dest}
						class="w-full rounded-xl border border-white/10 bg-zinc-950/80 py-3.5 pl-12 pr-4 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20"
					/>
				</div>
				<button
					type="submit"
					disabled={loading}
					class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-6 py-3.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
				>
					{#if loading}
						<span
							class="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950"
						></span>
						Starting...
					{:else}
						Scan repository
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-4 w-4" aria-hidden="true">
							<path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
						</svg>
					{/if}
				</button>
			</form>
		</div>

		<p class="mt-3 text-xs text-zinc-500">
			Supported providers: {LICINIUS_SUPPORTED_PROVIDERS.join(', ')}
		</p>

		{#if errorMessage}
			<div
				role="alert"
				class="mx-auto mt-6 max-w-2xl rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-left text-sm text-rose-200"
			>
				{errorMessage}
			</div>
		{/if}
	</section>

	<section class="mt-20 grid gap-4 sm:grid-cols-3">
		<div class="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
			<div class="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" d="M12 3v18m0 0-4-4m4 4 4-4M4 7h16" />
				</svg>
			</div>
			<h2 class="text-sm font-semibold text-zinc-100">Repository license</h2>
			<p class="mt-1.5 text-sm leading-relaxed text-zinc-400">
				Detects the root license from license and copying files.
			</p>
		</div>
		<div class="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
			<div class="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-green-400/10 text-green-300">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" d="M6 3v12a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V9m0 0-3 3m3-3 3 3M6 7h6" />
				</svg>
			</div>
			<h2 class="text-sm font-semibold text-zinc-100">Dependency graph</h2>
			<p class="mt-1.5 text-sm leading-relaxed text-zinc-400">
				Resolves Python packages, their transitive dependencies, and license compatibility.
			</p>
		</div>
		<div class="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
			<div class="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h10M4 18h7" />
				</svg>
			</div>
			<h2 class="text-sm font-semibold text-zinc-100">Live scan progress</h2>
			<p class="mt-1.5 text-sm leading-relaxed text-zinc-400">
				Every log line and package discovery streams to the results page.
			</p>
		</div>
	</section>
</main>
