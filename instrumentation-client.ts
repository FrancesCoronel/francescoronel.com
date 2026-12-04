// Sentry's browser SDK is the largest script on the page. Loading it after the
// load event keeps it off the critical path for first paint and LCP; errors
// thrown before then are not reported.
function loadSentry() {
  void import("./sentry.client.config");
}

if (typeof window !== "undefined") {
  if (document.readyState === "complete") {
    loadSentry();
  } else {
    window.addEventListener("load", loadSentry, { once: true });
  }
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
