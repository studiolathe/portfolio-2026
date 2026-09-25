import type { RouterConfig } from '@nuxt/schema'

// Custom router scroll behavior.
//
// The default Nuxt behavior is "scroll to top on every route change". The
// document scroll belongs to HomeProjectIndex, which stays mounted (faded
// out) behind project pages, so resetting it would lose the user's place in
// the grid when they return to '/'.
//
// So: for '/' <-> '/projects/:slug' we leave scroll alone. For every other
// transition (e.g. '/' -> '/info', '/info' -> '/artifacts', initial load) we
// keep the default top-of-page.
export default <RouterConfig>{
  scrollBehavior(to, from, savedPosition) {
    // Honour browser back/forward saved positions.
    if (savedPosition) return savedPosition

    const isHome = (p: string) => p === '/'
    const isProject = (p: string) => p.startsWith('/projects/')

    const persistentSurfacePair =
      (isHome(to.path) && isProject(from.path)) ||
      (isProject(to.path) && isHome(from.path)) ||
      // project -> project: the document scroll belongs to the home list
      // sitting behind the stage; scrolling it to 0 here would lose the
      // user's preserved home position. The stage's own scrollTop is reset
      // by the page transition hook in app.vue.
      (isProject(to.path) && isProject(from.path))

    if (persistentSurfacePair) {
      return false
    }

    return { top: 0 }
  },
}
