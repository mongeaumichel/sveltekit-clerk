<script lang="ts">
	import { ClerkProvider } from 'svelte-clerk';
	let { data, children } = $props();
</script>

<ClerkProvider nonce={data.cspNonce}>
	{@render children()}
</ClerkProvider>
