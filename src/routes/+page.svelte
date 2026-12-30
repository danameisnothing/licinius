<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';
	import { goto } from '$app/navigation';

	import { tryCatch } from '#lib/utils/try-catch.ts';
	import { LICINIUS_APP_NAME } from '#lib/constants/constants.ts';

	let dest: string = $state('');
    let error_logs: string[] = $state([]);
    let advanced_logs: boolean = $state(false);

    function handleGenericError(err: Error) {
        error_logs.push(`Error made in network request :
${err.name}: ${err.message}
Cause : ${err.cause}`);
    }

	async function handle_submit(ev: SubmitEvent) {
		const { data: res_submit, err: err_submit } = await tryCatch(
			fetch('/api/submit', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					repo_url: dest
				})
			})
		);
        if (err_submit !== null) {
            handleGenericError(err_submit);
            return;
        }

        const {data: res_parse, err: err_parse} = await tryCatch(res_submit.json());
        if (err_parse !== null) {
            handleGenericError(err_parse);
            return;
        }

        // https://stackoverflow.com/a/75786059
        await goto(`/results/${res_parse['id']}`);
	}
</script>

<!-- https://github.com/open-webui/open-webui/blob/main/src/routes/%2Blayout.svelte -->
<svelte:head>
	<!-- TODO: dynamic title! -->
	<title>{LICINIUS_APP_NAME}</title>
</svelte:head>

<button onclick={() => advanced_logs = !advanced_logs}>Enable advanced logging</button>

<form onsubmit={handle_submit}>
	<!-- TODO: enable history by the browser or not? -->
	<!-- https://svelte.dev/tutorial/svelte/svelte-element -->
	<label>
		Enter repo URL here : <input
			type="url"
			class="outline-2 outline-cyan-400"
			bind:value={dest}
		/>
	</label>
</form>
<!-- https://svelte.dev/docs/svelte/compiler-warnings#non_reactive_update -->
<div>
    {#each error_logs as err}
        <div>
            <p>{err}</p>
        </div>
    {/each}
</div>