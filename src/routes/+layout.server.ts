import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const { buildClerkProps } = await import('svelte-clerk/server');
	const clerkProps = buildClerkProps(locals.auth());
	return {
		...clerkProps,
		cspNonce: locals.cspNonce,
	};
};
