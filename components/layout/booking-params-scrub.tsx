// cal.com forwards booking details in the redirect URL to /mentoring/thank-you,
// including the attendee's email and phone number. This runs inline while the page
// is parsed, before any analytics script, and removes the query string so nothing
// personal reaches Vercel Analytics or Sentry.
export const BOOKING_PARAMS_SCRUB =
  "(function(){try{if(location.search)history.replaceState(history.state,'',location.pathname);}catch(e){}})();";

export function BookingParamsScrub() {
  return <script dangerouslySetInnerHTML={{ __html: BOOKING_PARAMS_SCRUB }} />;
}
