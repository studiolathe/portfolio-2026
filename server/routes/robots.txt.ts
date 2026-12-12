// robots.txt by host: smtrnr.com allows crawling; everything else (the
// résumé subdomain, previews) disallows it.
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  return siteModeForEvent(event).noindex
    ? 'User-agent: *\nDisallow: /\n'
    : 'User-agent: *\nDisallow:\n'
})
