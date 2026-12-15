<script lang="ts">
	import { enhance } from "$app/forms";
    import type { PageProps } from "./$types";
    import { LICINIUS_APP_NAME } from "#lib/constants/constants.ts";

    let { form }: PageProps = $props();

    async function handle_submit(ev: SubmitEvent) {
    }
</script>

<!-- https://github.com/open-webui/open-webui/blob/main/src/routes/%2Blayout.svelte -->
<svelte:head>
    <!-- TODO: dynamic title! -->
    <title>{LICINIUS_APP_NAME}</title>
</svelte:head>

<!-- TODO: client-side validation? -->
<!-- https://svelte.dev/docs/kit/form-actions#Anatomy-of-an-action-Validation-errors -->
<!-- https://svelte.dev/playground/167e7c7a05844e3dab686b4257641d73?version=5.61.0 -->
<!-- TODO: feedback while submitting (awaiting response) -->
<form method="POST" action="?/submit" use:enhance onsubmit={handle_submit}>
    <!-- TODO: enable history by the browser or not? -->
    <label>Enter repo URL here : <input type="text" name="repo_url" class="outline-2 outline-cyan-400" value="{form?.url ?? ''}"></label>
    {#if form?.generic_error}
        <p>error message : {form.message}</p>
    {/if}
</form>
<!-- https://svelte.dev/docs/svelte/compiler-warnings#non_reactive_update -->