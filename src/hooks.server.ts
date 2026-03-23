import { env } from "$env/dynamic/private";
import { env as publicEnv } from "$env/dynamic/public";
import { sequence } from "@sveltejs/kit/hooks";
import { redirect, type Handle } from "@sveltejs/kit";

// Derive Clerk FAPI domain from publishable key
let clerkFapiOrigin = "";
if (publicEnv.PUBLIC_CLERK_PUBLISHABLE_KEY) {
  const encoded = publicEnv.PUBLIC_CLERK_PUBLISHABLE_KEY.split("_").slice(2).join("_");
  const decoded = atob(encoded).replace(/\$$/, "");
  clerkFapiOrigin = `https://${decoded}`;
}

const securityHeaders: Handle = async ({ event, resolve }) => {
  const nonce = crypto.randomUUID();
  event.locals.cspNonce = nonce;

  const response = await resolve(event, {
    transformPageChunk: ({ html }) =>
      html.replace(/(<script\b)(?![^>]*\bnonce\b)/g, `$1 nonce="${nonce}"`),
  });

  // Nonce-based CSP — this is what SHOULD work but doesn't because
  // clerk.browser.js creates inline scripts at runtime without the nonce.
  const csp = [
    "default-src 'self'",
    `script-src 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    `connect-src 'self' ${clerkFapiOrigin}`,
    `img-src 'self' https://img.clerk.com data:`,
    "frame-src https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
  ].join("; ");

  response.headers.set("Content-Security-Policy", csp);
  return response;
};

const authHandle: Handle = async ({ event, resolve }) => {
  if (event.url.pathname.startsWith("/sign-in")) {
    return resolve(event);
  }

  const { withClerkHandler } = await import("svelte-clerk/server");
  const clerkHandle = withClerkHandler();
  return clerkHandle({ event, resolve: async (event) => {
    const auth = event.locals.auth();
    if (!auth.userId) {
      throw redirect(307, "/sign-in");
    }
    return resolve(event);
  }});
};

export const handle = sequence(securityHeaders, authHandle);
