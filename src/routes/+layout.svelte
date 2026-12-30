<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="relative min-h-screen overflow-x-hidden bg-zinc-950 text-zinc-100 antialiased">
	<div
		class="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(60rem_40rem_at_50%_-10%,rgba(52,211,153,0.15),transparent_60%),radial-gradient(40rem_30rem_at_100%_100%,rgba(74,222,128,0.11),transparent_60%)]"
	></div>
	<div
		class="pointer-events-none fixed inset-0 -z-10 bg-[linear-gradient(to_right,rgba(161,161,170,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(161,161,170,0.05)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
	></div>
	{@render children()}
</div>
