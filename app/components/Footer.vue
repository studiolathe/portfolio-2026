<script setup lang="js">
import { useProjectStore } from '~/stores/project'

const projectStore = useProjectStore()
const route = useRoute()

// Clear project title when navigating away from project lists/details
watch(
  () => route.path,
  (newPath) => {
    if (!newPath.includes('projects') && newPath !== '/artifacts') {
      projectStore.clearCurrentProject()
    }
  }
)
</script>

<template>
  <footer class="site-footer fixed bottom-0 z-100 grid w-full grid-cols-12 p-2">
    <div class="flex-1 tabular-nums">
      <!-- <p>©2012-2026</p> -->
      <Clock />
    </div>
  </footer>
</template>

<style scoped></style>
