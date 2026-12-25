// Sentry's browser SDK is the largest script on the site (~78 KB gzipped) and
// running it costs phones a few hundred milliseconds of main-thread time. Like
// Sentry's own Loader Script in its default lazy mode, the SDK loads only when
// the page actually throws: the first error or unhandled rejection loads it and
// reports every error buffered meanwhile. Pages that never throw never load it.
// Tradeoff: no performance traces and no breadcrumbs from before the first error.

type Report = (errors: unknown[]) => void | Promise<void>;

export function lazyLoadSentryOnError(target: Window, load: () => Promise<Report>) {
  const buffered: unknown[] = [];
  let loading: Promise<void> | null = null;

  function onError(event: ErrorEvent | PromiseRejectionEvent) {
    buffered.push("reason" in event ? event.reason : (event.error ?? event.message));
    if (loading) return;
    loading = load().then((report) => {
      target.removeEventListener("error", onError);
      target.removeEventListener("unhandledrejection", onError);
      // From here on Sentry's own global handlers catch errors
      return report(buffered.splice(0));
    });
    // A failed download (offline) must not throw a rejection of its own
    loading.catch(() => {});
  }

  target.addEventListener("error", onError);
  target.addEventListener("unhandledrejection", onError);
}

/** Loads the SDK and reports the errors thrown before it was ready. */
export async function loadSentry(): Promise<Report> {
  await import("@/sentry.client.config");
  const Sentry = await import("@sentry/nextjs");
  return (errors) => {
    for (const error of errors) Sentry.captureException(error);
  };
}
