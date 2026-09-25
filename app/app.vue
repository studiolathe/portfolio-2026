<script setup lang="js">
const route = useRoute()

const colorMode = useColorMode()

// Stage scroll handoff: pages scroll inside .page-stage, which persists
// across routes, so a scrolled leaving page would otherwise leak its
// scrollTop into the entering page. Clip the leaving page to one viewport
// scrolled to where the stage was, then zero the stage, so nothing visibly
// jumps and only what was on screen animates out (the project overlay
// slides down as a single screen rather than dragging earlier content in).
function parkLeavingPage(el) {
  const stage = document.querySelector('.page-stage')
  if (!stage) return
  const offset = stage.scrollTop
  el.style.height = '100vh'
  el.style.overflow = 'hidden'
  el.scrollTop = offset
  stage.scrollTop = 0
}

const router = useRouter()

// Explicit timings because the visible motion is on `[data-seq]` children,
// not the page element Vue would otherwise watch for transitionend.
const pageTransition = {
  name: 'fade-page',
  mode: 'out-in',
  duration: { enter: SEQ_TOTAL_MS },
  onBeforeLeave(el) {
    assignSequence(el)
    parkLeavingPage(el)
  },
  // Nothing to wait for when opening a project from '/' (only the empty
  // index page leaves, and the home stays visible under the overlay) or when
  // a project overlay has already been scrolled out of the top.
  onLeave(el, done) {
    const isIndex = el.hasAttribute('data-index-page')
    const toProject = router.currentRoute.value.path.startsWith('/projects/')
    if ((isIndex && toProject) || el.hasAttribute('data-scrolled-out')) done()
    else setTimeout(done, SEQ_TOTAL_MS)
  },
  onEnter(el) {
    assignSequence(el)
  },
}

// Set color mode based on route
// watch(
//   () => route.path,
//   (newPath) => {
//     if (newPath === '/info') {
//       colorMode.value = 'dark'
//     } else {
//       colorMode.value = 'light'
//     }
//   },
//   { immediate: true }
// )

useHead({
  title: 'Sam Turner',
  meta: [{ name: 'description', content: 'My amazing site.' }],
  bodyAttrs: {
    class: 'dark:bg-black dark:text-white',
  },
})
</script>

<template>
  <div class="">
    <Header />

    <!-- HomeProjectIndex is mounted at the layout level so it persists across
         every route. It sits in normal flow (document scroll for the grid),
         stays visible under the project overlay, and sequences out for
         other pages. -->
    <HomeProjectIndex />

    <!-- NuxtPage hosts the active page (projects, info, artifacts). The stage
         covers the full viewport so each page can center its content over the
         whole screen. -->
    <main class="page page-stage">
      <NuxtPage :transition="pageTransition" :page-key="(route) => route.path" />
    </main>

    <Footer />

    <NuxtRouteAnnouncer />
  </div>
</template>

<style></style>
