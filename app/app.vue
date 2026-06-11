<script setup lang="js">
const route = useRoute()

const colorMode = useColorMode()

// Transition name is decided by the page-direction plugin so it can also use
// `from` (e.g. only delay the page slide when entering a project from '/').
const transitionName = useState('page-transition-name', () => 'slide-page')
const pageTransition = computed(() => ({ name: transitionName.value }))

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

    <!-- <Footer /> -->

    <NuxtRouteAnnouncer />
  </div>
</template>

<style></style>
