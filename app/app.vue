<script setup lang="js">
const route = useRoute()

const colorMode = useColorMode()

// Transition name is decided by the page-direction plugin so it can also use
// `from` (e.g. only delay the page slide when entering a project from '/').
const transitionName = useState('page-transition-name', () => 'slide-page')

// Stage scroll handoff: pages scroll inside .page-stage, which persists
// across routes, so a scrolled leaving page would otherwise leak its
// scrollTop into the entering page. Zero the stage in the same tick the
// leaving page goes absolute, and park the leaving page at its old offset
// so neither page visibly jumps. Going home needs nothing: the home page
// body is empty, so the stage clamps back to 0 once the leaving page
// unmounts.
function parkLeavingPage(el) {
  const stage = document.querySelector('.page-stage')
  if (!stage || !stage.scrollTop) return
  if (route.path === '/') return
  el.style.top = `-${stage.scrollTop}px`
  stage.scrollTop = 0
}

const pageTransition = computed(() => ({
  name: transitionName.value,
  onBeforeLeave: parkLeavingPage,
}))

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
         /  and /projects/:slug. It sits in normal flow (document scroll for
         the project list); we just translate it -50vw when a project is
         active and remove the translate when returning home. -->
    <HomeProjectIndex />

    <!-- NuxtPage hosts the active page (projects, info, artifacts). The stage
         covers the full viewport so each page can center its content over the
         whole screen; the home animates underneath during the slide. -->
    <main class="page page-stage">
      <NuxtPage :transition="pageTransition" :page-key="(route) => route.path" />
    </main>

    <!-- Pinned active-project image. Lives outside the translated home-root
         and the transitioning stage so position:fixed is viewport-true. -->
    <ActiveProjectImage />

    <!-- <Footer /> -->

    <NuxtRouteAnnouncer />
  </div>
</template>

<style></style>
