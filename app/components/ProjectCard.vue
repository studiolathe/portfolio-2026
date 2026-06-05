<script setup lang="js">
import { useInView } from 'motion-v'
import { useProjectStore } from '~/stores/project'

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
})

const projectStore = useProjectStore()
const route = useRoute()
const domRef = ref()
const isInView = useInView(domRef, { amount: 1 })

// Get the Sanity image reference or URL
const imageSource = computed(() => {
  const heroImage = props.project?.heroImage?.asset
  const mainImage = props.project?.mainImage?.asset
  const image = heroImage || mainImage

  if (!image) return null

  // If we have a URL, extract the asset ID or use the URL directly
  if (image.url) {
    return image.url
  }

  // If we have an asset reference
  if (image._ref) {
    return image._ref
  }

  return null
})

// Update store when card comes into view (not on Archive — header uses hover preview there)
watch(isInView, (inView) => {
  if (route.path === '/artifacts') return
  if (inView && props.project?.title) {
    projectStore.setCurrentProject(props.project)
  }
})
</script>

<template>
  <div ref="domRef">
    <NuxtLink
      :to="`/projects/${project?.slug?.current}`"
      class="group block overflow-hidden transition-all"
    >
      <div class="overflow-hidden">
        <img
          v-if="imageSource"
          :src="imageSource"
          :alt="project.title"
          class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div v-else class="flex h-full items-center justify-center">
          <span class="text-[#9eadc7]">No image</span>
        </div>
      </div>

      <!-- <div class="py-2">
        <h3 class="">
          {{ project.title }}
        </h3>
        <p v-if="project.client || project.year" class="mt-1 text-sm">
        {{ project.client || '' }} {{ project.year ? `· ${project.year}` : '' }}
      </p>
      <p v-if="project.description || project.excerpt" class="mt-2 line-clamp-2 text-sm">
        {{ project.description || project.excerpt }}
      </p>
      </div> -->
    </NuxtLink>
  </div>
</template>

<style scoped></style>
