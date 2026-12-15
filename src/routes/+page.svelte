<script lang="ts">
    let test: number = $state(0);
</script>

<h1>I have no idea what I'm doing(tm)</h1>
<p>thy button press : {test}</p>
<!-- https://svelte.dev/docs/svelte/compiler-warnings#non_reactive_update -->
<button onclick={() => {
    test++;
}}>a</button>