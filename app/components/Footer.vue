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
  <footer class="site-footer fixed right-0 bottom-0 z-100 flex p-4">
    <div class="tabular-nums">
      <Clock />
    </div>
  </footer>
</template>

<style scoped></style>
