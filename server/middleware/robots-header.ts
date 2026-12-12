// Everything but smtrnr.com (the résumé subdomain, previews) is sent with a
// noindex header, so search engines skip it even if they find a link.
export default defineEventHandler((event) => {
  if (siteModeForEvent(event).noindex) {
    setResponseHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  }
})
