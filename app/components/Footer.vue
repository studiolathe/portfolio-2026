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
  <footer class="site-footer mx-auto max-w-[58rem] px-5 pb-5 text-sm leading-[1.4]">
    <!-- Same 4-column grid as the rows above: © on the left (label
         columns), the haiku in the content column, the links button on the right.
         Below md the haiku takes its own line, with © and the links button
         on one line under it. -->
    <div
      v-reveal
      class="flex flex-wrap items-end gap-x-6 gap-y-3 py-1.5 md:grid md:grid-cols-4 md:gap-x-4"
    >
      <p class="tabular-nums md:col-span-2">© {{ new Date().getFullYear() }}</p>
      <!-- Types a new haiku each time the footer comes into view. -->
      <Haiku class="max-md:order-first max-md:basis-full" />
      <!-- One ••• button that slides out the three social links. -->
      <FooterConnect class="ml-auto md:ml-0" />
    </div>
  </footer>
</template>

<style scoped></style>
