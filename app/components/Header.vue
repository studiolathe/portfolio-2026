<script setup lang="js">
import { useProjectStore } from '~/stores/project'

const projectStore = useProjectStore()
const route = useRoute()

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
  <header class="site-nav fixed bottom-0 left-0 z-100 p-8">
    <nav class="body-1 flex items-center gap-4 text-sm leading-none">
      <NuxtLink v-if="route.path === '/'" class="transition-colors duration-300 hover:underline" to="/info">Info</NuxtLink>
      <NuxtLink v-if="route.path === '/'" class="transition-colors duration-300 hover:underline" to="/artifacts">
        Artifacts
      </NuxtLink>
      <NuxtLink v-if="route.path !== '/'" class="transition-colors duration-300 hover:underline" to="/">Back</NuxtLink>
    </nav>
  </header>
</template>

<style scoped></style>
