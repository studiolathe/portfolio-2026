// The current site mode (see shared/utils/siteMode.js), from the request's host on
// the server and the page's host in the browser, so both agree.
export function useSiteMode() {
  const forced = useRuntimeConfig().public.siteMode
  return siteModeFor(useRequestURL({ xForwardedHost: true }).hostname, forced)
}
