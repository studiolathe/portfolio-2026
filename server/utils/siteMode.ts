import { getRequestHost, type H3Event } from 'h3'

export function siteModeForEvent(event: H3Event) {
  const host = getRequestHost(event, { xForwardedHost: true }).split(':')[0]
  return siteModeFor(host, useRuntimeConfig(event).public.siteMode as string)
}
