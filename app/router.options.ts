import type { RouterConfig } from '@nuxt/schema'

// Custom router scroll behavior.
//
// The default Nuxt behavior is "scroll to top on every route change". That
// fights HomeProjectIndex, which is a persistent surface across '/' and
// '/projects/:slug': the active row is brought to TARGET_TOP_PX via a
// translateY on the project list, NOT via document scroll. If the router
// scrolls the document on top of that translate we get either an overshoot
// (when the user had scrolled before clicking a project) or a lost scroll
// position (when returning to '/').
//
// So: for '/' <-> '/projects/:slug' we leave scroll alone and let the
// translateY do all the work. For every other transition (e.g. '/' -> '/info',
// '/info' -> '/artifacts', initial load) we keep the default top-of-page.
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
      // Preserve scroll. The home's translateY handles row positioning.
      return false
    }

    return { top: 0 }
  },
}
