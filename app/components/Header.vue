<script setup lang="js">
import { useProjectStore } from '~/stores/project'

const projectStore = useProjectStore()
const route = useRoute()

// Clear project title when navigating away from project lists/details
watch(
  () => route.path,
  (newPath) => {
    projectStore.clearPreviewProject()
    if (!newPath.includes('projects') && newPath !== '/artifacts') {
      projectStore.clearCurrentProject()
    }
  }
)
</script>

<template>
  <header class="site-header fixed lg:pt-10 grid grid-cols-12 gap-6 px-2 py-6 z-100 w-full">
    <nav class="body-1 flex col-span-full md:col-span-6 gap-6 md:col-start-4 text-sm leading-none">
      <NuxtLink class="transition-colors duration-300 hover:underline" to="/">
       S.T.
      </NuxtLink>
      <NuxtLink class="transition-colors duration-300 hover:underline" to="/info">Info</NuxtLink>
      <NuxtLink class="transition-colors duration-300 hover:underline" to="/artifacts">
        Artifacts
      </NuxtLink>
    </nav>
  </header>
</template>

<style scoped></style>
