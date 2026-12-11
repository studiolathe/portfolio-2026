// Out-in fade between top-level pages (home ↔ info). The CSS lives in
// tailwind.css.
//
// PAGE_FADE_MS must match --page-fade-ms.
export const PAGE_FADE_MS = 400

// Fired by the page transition (app.vue) once the leaving page has faded out
// and the new page is in the DOM, but before it fades in: the moment scroll
// can change without a visible jump (see router.options.ts). Nuxt's own
// hooks don't fit: page:finish fires before the leave, and
// page:transition:finish only after the enter.
const pageSwapCallbacks = new Set()

export function onceAfterPageSwap(callback) {
  pageSwapCallbacks.add(callback)
}

export function afterPageSwap() {
  for (const callback of pageSwapCallbacks) callback()
  pageSwapCallbacks.clear()
}
