<script setup lang="js">
const route = useRoute()

const colorMode = useColorMode()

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

    <main class="page">
      <NuxtPage :page-key="(route) => route.matched?.[0]?.path || route.path" />
    </main>

    <Footer />

    <NuxtRouteAnnouncer />
  </div>
</template>

<style>
.fade-in-enter-active,
.fade-in-leave-active {
  transition: all 0.35s ease-in-out;
}
.fade-in-enter-from {
  opacity: 0;
  transform: translateY(20px);
}
.fade-in-enter-to {
  opacity: 1;
  transform: translateY(0);
}
.fade-in-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
