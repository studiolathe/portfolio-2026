export default defineEventHandler((event) => {
  // Some browser/devtool contexts may keep polling Next.js HMR endpoints
  // even when this app is Nuxt/Vue. Ignore those probes in local dev.
  if (import.meta.dev && event.path.startsWith('/_next/webpack-hmr')) {
    setResponseStatus(event, 204)
    return ''
  }
})
