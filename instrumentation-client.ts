// Sentry's browser SDK is the largest script on the page. Loading it after the
// load event keeps it off the critical path for first paint and LCP; errors
// thrown before then are not reported.
type TransitionHook = (href: string, navigationType: string) => void;
let captureTransition: TransitionHook | undefined;

function loadSentry() {
  void import("./sentry.client.config")
    .then(() => import("@sentry/nextjs"))
    .then((Sentry) => {
      captureTransition = Sentry.captureRouterTransitionStart;
    });
}

if (typeof window !== "undefined") {
  if (document.readyState === "complete") {
    loadSentry();
  } else {
    window.addEventListener("load", loadSentry, { once: true });
  }
}

// Next.js calls this on every client-side navigation so Sentry can trace it.
// It hands off to Sentry.captureRouterTransitionStart once the SDK has loaded,
// without importing the SDK up front; navigations before then aren't traced.
export const onRouterTransitionStart: TransitionHook = (href, navigationType) => {
  captureTransition?.(href, navigationType);
};
