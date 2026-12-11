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

// TODO(Sam): confirm the Instagram and X handles.
const links = [
  { label: 'Email', href: 'mailto:sam@studiolathe.com' },
  { label: 'Instagram', href: 'https://www.instagram.com/smtrnr' },
  { label: 'X (Twitter)', href: 'https://x.com/smtrnr' },
]
</script>

<template>
  <footer class="site-footer mx-auto max-w-[58rem] px-5 pb-5 text-sm leading-[1.4]">
    <!-- Same 4-column grid as the rows above: links sit in the content column. -->
    <div v-reveal class="grid grid-cols-2 gap-x-4 gap-y-3 py-1.5 md:grid-cols-4">
      <p class="col-span-2 md:col-span-2">Sydney, working globally</p>
      <ul class="flex flex-wrap gap-x-4">
        <li v-for="link in links" :key="link.label">
          <a
            :href="link.href"
            class="link-draw"
            v-bind="link.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}"
          >{{ link.label }}</a>
        </li>
      </ul>
      <p class="text-right tabular-nums">© {{ new Date().getFullYear() }}</p>
    </div>
  </footer>
</template>

<style scoped></style>
