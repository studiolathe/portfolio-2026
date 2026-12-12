// Which site a hostname gets. One codebase serves both domains:
//   smtrnr.com (and www): the holding page, just the home's header row.
//   Indexed.
//   resume.smtrnr.com, *.vercel.app previews, localhost: the full site,
//   kept out of search engines.
// NUXT_PUBLIC_SITE_MODE=holding|full forces a mode (e.g. to preview the
// holding page locally); it doesn't change indexing.
export const ROOT_HOSTS = ['smtrnr.com', 'www.smtrnr.com']

export function siteModeFor(hostname, forced) {
  const host = (hostname || '').toLowerCase()
  const isRoot = ROOT_HOSTS.includes(host)
  const holding = forced ? forced === 'holding' : isRoot
  return { holding, noindex: !isRoot }
}
