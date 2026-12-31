<script>
  import Child from "./Child.svelte";
  import { setup, show } from "./svelte.js";
  const notes = setup();
</script>
{#if $show}<Child />{/if}
{#each $notes.rows ?? [] as note}
  <p>{note.title}</p>
{/each}
