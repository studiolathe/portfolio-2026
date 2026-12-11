<script setup lang="js">
import { BlossomCarousel, BlossomDots } from '@blossom-carousel/vue'
import '@blossom-carousel/vue/style.css'
import { useProjectStore } from '~/stores/project'

// The home's "centered" layout: projects as a vertical list, each one a
// Blossom carousel of its media with its title linking through.
const props = defineProps({
  projects: { type: Array, default: () => [] },
  randomise: { type: Boolean, default: false },
})

const projectStore = useProjectStore()

function buildItems(projects) {
  return (projects || [])
    .map((project) => ({ project, media: projectMedia(project) }))
    .filter((item) => item.media.length)
}

// Shuffled on the client only, so the server-rendered markup and hydration
// agree.
const items = ref(buildItems(props.projects))

watch(
  () => props.projects,
  (projects) => {
    items.value = buildItems(projects)
  }
)

onMounted(() => {
  if (props.randomise) items.value = shuffleInPlace([...items.value])
})
</script>

<template>
  <ul class="flex flex-col gap-24 pb-[20vh]" @mouseleave="projectStore.clearPreviewProject()">
    <li
      v-for="{ project, media } in items"
      :key="project._id"
      class="flex flex-col items-center gap-4"
      @mouseenter="projectStore.setPreviewProject(project)"
    >
      <BlossomCarousel :id="`carousel-${project._id}`" class="project-carousel">
        <div v-for="slide in media" :key="slide.key" data-blossom-slide class="project-slide">
          <MuxVideo
            v-if="slide.playbackId"
            :playback-id="slide.playbackId"
            :aspect-ratio="slide.aspectRatio"
          />
          <img
            v-else
            :src="slide.url"
            :alt="project.title || 'Project asset'"
            :width="slide.width"
            :height="slide.height"
            class="block h-auto w-full"
            loading="lazy"
            draggable="false"
          />
        </div>
      </BlossomCarousel>

      <BlossomDots v-if="media.length > 1" :for="`carousel-${project._id}`" />

      <NuxtLink :to="`/projects/${project.slug?.current}`" class="text-sm hover:underline">
        {{ project.title }}<template v-if="project.year">, {{ project.year }}</template>
      </NuxtLink>
    </li>
  </ul>
</template>

<style scoped>
/* One slide at a time in a fixed-width carousel (narrower on small screens,
   inside the site gutters). Every slide is the carousel's full width at its
   media's own height; the carousel is as tall as its tallest slide and
   shorter ones sit on its bottom edge. */
.project-carousel {
  --carousel-width: 40rem;
  width: min(var(--carousel-width), 100vw - 1.5rem);
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 100%;
  align-items: end;
  scroll-snap-type: inline mandatory;
}

.project-slide {
  scroll-snap-align: center;
  scroll-snap-stop: always;
}
</style>
