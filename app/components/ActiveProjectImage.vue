<script setup lang="js">
import { useProjectStore } from '~/stores/project'

// Pinned active-project image. Mounted in app.vue as a sibling of the page
// stage — outside the translated home-root and the transitioning NuxtPage —
// so `position: fixed` actually means the viewport, on refresh, deep link
// and mid-transition alike.
//
// Pinned spot: top 32px / left 32px at 144x144, matching TARGET_TOP_PX and
// the px-8 page padding in HomeProjectIndex.
const route = useRoute()
const projectStore = useProjectStore()

const outerEl = ref(null)
const innerEl = ref(null)

const image = computed(() => projectStore.activeImage)
const isProjectRoute = computed(() => route.path.startsWith('/projects/'))
const visible = computed(() => Boolean(isProjectRoute.value && image.value))

// Scroll-scale: past 200px of project-page scroll the image eases down to
// 0.8 from its top-left corner; back above the threshold it returns to 1.
const SCALE_SCROLL_THRESHOLD_PX = 200
const { scrollTop } = useStageScroll()
const scaled = computed(() => isProjectRoute.value && scrollTop.value > SCALE_SCROLL_THRESHOLD_PX)

// Set after mount so SSR and first client render agree on the style attr.
const reducedMotion = ref(false)
onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

const scaleStyle = computed(() => ({
  transform: scaled.value ? 'scale(0.8)' : 'scale(1)',
  transition: reducedMotion.value ? 'none' : 'transform 600ms var(--ease-portfolio)',
  transformOrigin: 'top left',
}))
</script>

<template>
  <div v-show="visible" ref="outerEl" class="pointer-events-none fixed top-8 left-8 z-40 h-36 w-36">
    <div ref="innerEl" class="h-full w-full">
      <img
        v-if="image"
        :src="image.url"
        :alt="image.alt || 'Project'"
        :width="image.width"
        :height="image.height"
        class="block h-full w-full object-cover"
        :style="scaleStyle"
      />
    </div>
  </div>
</template>

<style scoped></style>
