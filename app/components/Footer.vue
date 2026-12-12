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

const links = [
  { label: 'Email', href: 'mailto:sam@studiolathe.com' },
  { label: 'Instagram', href: 'https://www.instagram.com/studiolathe/' },
  { label: 'X (Twitter)', href: 'https://x.com/studiolathe' },
]
</script>

<template>
  <footer class="site-footer mx-auto max-w-[58rem] px-5 pb-5 text-sm leading-[1.4]">
    <!-- Same 4-column grid as the rows above: links sit in the content column.
         Below md it's one line (location, links, ©), wrapping only if it
         runs out of room. -->
    <div
      v-reveal
      class="flex flex-wrap items-baseline gap-x-6 gap-y-3 py-1.5 md:grid md:grid-cols-4 md:gap-x-4"
    >
      <p class="md:col-span-2">Sydney, working globally</p>
      <ul class="flex flex-wrap gap-x-4">
        <li v-for="link in links" :key="link.label" class="whitespace-nowrap">
          <a
            :href="link.href"
            class="link-draw"
            v-bind="link.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}"
            >{{ link.label }}</a
          >
        </li>
      </ul>
      <p class="ml-auto text-right tabular-nums md:ml-0">© {{ new Date().getFullYear() }}</p>
    </div>
  </footer>
</template>

<style scoped></style>
