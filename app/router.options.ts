import type { RouterConfig } from '@nuxt/schema'

// Custom router scroll behavior.
//
// The default Nuxt behavior is "scroll to top on every route change". The
// document scroll belongs to HomeProjectIndex, which stays mounted (faded
// out) behind project pages, so resetting it would lose the user's place in
// the grid when they return to '/'.
//
// So: for '/' <-> '/projects/:slug' we leave scroll alone. For every other
// transition (e.g. '/' -> '/info') we wait for the out-in leave to finish
// and the new page to render, then restore the saved position or go to the
// top — after the old page has faded out and before the new one fades in, so
// neither visibly jumps.
export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    const isHome = (p: string) => p === '/'
    const isProject = (p: string) => p.startsWith('/projects/')

    const persistentSurfacePair =
      (isHome(to.path) && isProject(from.path)) ||
      (isProject(to.path) && isHome(from.path)) ||
      (isProject(to.path) && isProject(from.path))

    if (persistentSurfacePair) return false

    const position = savedPosition || { top: 0 }
    if (!from.matched.length) return position

    return new Promise((resolve) => {
      onceAfterPageSwap(() => resolve(position))
    })
  },
}
