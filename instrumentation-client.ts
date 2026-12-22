import { lazyLoadSentryOnError, loadSentry } from "@/lib/lazy-sentry";

// Sentry's browser SDK loads only once the page throws (see lib/lazy-sentry.ts),
// so phones that never hit an error never download or run it.
if (typeof window !== "undefined") {
  lazyLoadSentryOnError(window, loadSentry);
}

type TransitionHook = (href: string, navigationType: string) => void;

// Next.js calls this on every client-side navigation so Sentry can trace it.
// sentry.client.config.ts sets the global once the SDK has loaded, so this
// file never imports the SDK; navigations before then aren't traced.
export const onRouterTransitionStart: TransitionHook = (href, navigationType) => {
  (globalThis as { __sentryRouterTransitionStart?: TransitionHook }).__sentryRouterTransitionStart?.(
    href,
    navigationType
  );
};
