<script lang="ts">
	import type { DependencyNode } from '#lib/utils/stream-log.ts';
	import { licenseBadgeClass } from '#lib/utils/license.ts';

	let { node, depth = 0 }: { node: DependencyNode; depth?: number } = $props();

	let children = $derived(node.dependency ?? []);
</script>

{#snippet branch(current: DependencyNode, level: number)}
	<li class="relative">
		<div
			class="group flex flex-wrap items-center gap-2 rounded-lg border bg-white/[0.03] px-3 py-2 transition hover:bg-white/[0.05] {current.compatible === false ? 'border-rose-400/40 hover:border-rose-400/60' : 'border-white/5 hover:border-white/10'}"
		>
			<span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-400/10 text-[10px] font-semibold text-emerald-300">
				{level === 0 ? 'R' : 'P'}
			</span>
			<span class="min-w-0 flex-1 truncate font-mono text-sm text-zinc-100">
				{current.name}
			</span>
			<span
				class="rounded-md border px-2 py-0.5 text-[11px] font-medium {licenseBadgeClass(current.license)}"
			>
				{current.license ?? 'Unknown license'}
			</span>
			{#if current.compatible === false}
				<span
					class="rounded-md border border-rose-400/30 bg-rose-400/10 px-2 py-0.5 text-[11px] font-medium text-rose-300"
					role="status"
					aria-label={current.name + ' has an incompatible license'}
				>
					Incompatible
				</span>
			{/if}
		</div>

		{#if current.dependency && current.dependency.length > 0}
			<ul class="ml-4 mt-1.5 space-y-1.5 border-l border-white/10 pl-4">
				{#each current.dependency as child}
					{@render branch(child, level + 1)}
				{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<ul class="space-y-1.5">
	{@render branch(node, depth)}
</ul>
