<script setup lang="js">
import { useInView } from 'motion-v'
import { useProjectStore } from '~/stores/project'

const query = groq`{
  "projects": *[_type == "project"] | order(year desc){
    _id,
    title,
    slug,
    year,
    client,
    description,
    heroImage{
      asset->{url}
    },
    assets[]{
      _type,
      asset->{url, playbackId, metadata{dimensions}}
    }
  },
  "info": *[_type == "infoPage"][0]{
    title,
    intro,
    bio,
    cv,
    services,
    clients,
    headshot{
      asset->{url}
    }
  }
}`

const { data } = await useSanityQuery(query, {}, { perspective: 'published' })

const projectStore = useProjectStore()
const domRef = ref()
const isInView = useInView(domRef, { margin: '0px 20% -50% 0px' })

const viewMode = ref('grid')
const sliderBreakpoints = [
  { gridColumns: 2, listWidthVw: 72 },
  { gridColumns: 3, listWidthVw: 69 },
  { gridColumns: 4, listWidthVw: 66 },
  { gridColumns: 5, listWidthVw: 63 },
  { gridColumns: 6, listWidthVw: 60 },
  { gridColumns: 7, listWidthVw: 57 },
  { gridColumns: 8, listWidthVw: 54 },
  { gridColumns: 9, listWidthVw: 51 },
  { gridColumns: 10, listWidthVw: 48 },
  { gridColumns: 11, listWidthVw: 45 },
  { gridColumns: 12, listWidthVw: 42 },
  { gridColumns: 13, listWidthVw: 39 },
]
const gridDensity = ref(7)
const isScrubbing = ref(false)
const densityTrackRef = ref(null)
const densitySteps = sliderBreakpoints.length

const activeBreakpoint = computed(() => sliderBreakpoints[gridDensity.value - 1])
const gridColumnCount = computed(() => activeBreakpoint.value?.gridColumns ?? 7)
const listWidth = computed(() => `${activeBreakpoint.value?.listWidthVw ?? 57}vw`)

function clampDensity(step) {
  return Math.max(1, Math.min(densitySteps, step))
}

function setDensityFromClientX(clientX) {
  const trackEl = densityTrackRef.value
  if (!trackEl) return

  const { left, width } = trackEl.getBoundingClientRect()
  if (!width) return

  const ratio = Math.max(0, Math.min(1, (clientX - left) / width))
  const step = Math.round(ratio * (densitySteps - 1)) + 1
  gridDensity.value = clampDensity(step)
}

function onDensityPointerDown(event) {
  isScrubbing.value = true
  setDensityFromClientX(event.clientX)
}

function onDensityPointerMove(event) {
  if (!isScrubbing.value) return
  setDensityFromClientX(event.clientX)
}

function onDensityPointerUp() {
  isScrubbing.value = false
}

function onDensityKeydown(event) {
  if (event.key === 'ArrowLeft') {
    gridDensity.value = clampDensity(gridDensity.value - 1)
  } else if (event.key === 'ArrowRight') {
    gridDensity.value = clampDensity(gridDensity.value + 1)
  }
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

const gridItems = ref([])

function buildGridItems(projects) {
  return (projects || []).flatMap((project) => {
    const fromAssets = (project?.assets || [])
      .map((a, idx) => ({
        key: `${project._id}:${a?.asset?.url || a?.asset?.playbackId || idx}`,
        project,
        asset: a,
        url: a?.asset?.url,
        playbackId: a?.asset?.playbackId,
        isImage: a?._type === 'image' || Boolean(a?.asset?.metadata?.dimensions),
      }))
      .filter((x) => x.url || x.playbackId)

    if (fromAssets.length) return fromAssets

    const heroUrl = project?.heroImage?.asset?.url
    if (!heroUrl) return []

    return [
      {
        key: `${project._id}:hero`,
        project,
        asset: null,
        url: heroUrl,
        playbackId: null,
        isImage: true,
      },
    ]
  })
}

function setGridItems(projects, shuffle = false) {
  const items = buildGridItems(projects)
  gridItems.value = shuffle ? shuffleInPlace([...items]) : items
}

watch(
  () => data.value?.projects,
  (projects) => setGridItems(projects, false),
  { immediate: true }
)

onMounted(() => {
  setGridItems(data.value?.projects, true)
})

watch(isInView, (inView) => {
  if (!inView) {
    // projectStore.clearCurrentProject()
  }
})
</script>

<template>
  <section class="grid grid-cols-12 justify-end gap-2 p-2 pt-100">
    <div class="fixed top-2 right-2 z-130">
      <div
        ref="densityTrackRef"
        class="density-slider-wrap"
        :class="{ 'is-scrubbing': isScrubbing }"
        role="slider"
        tabindex="0"
        aria-label="Grid density and list width"
        :aria-valuemin="1"
        :aria-valuemax="densitySteps"
        :aria-valuenow="gridDensity"
        @keydown.prevent="onDensityKeydown"
        @pointerdown.prevent="onDensityPointerDown"
        @pointermove.prevent="onDensityPointerMove"
        @pointerup.prevent="onDensityPointerUp"
        @pointerleave="onDensityPointerUp"
        @lostpointercapture="onDensityPointerUp"
      >
        <input
          v-model.number="gridDensity"
          type="range"
          min="1"
          :max="densitySteps"
          step="1"
          class="density-range"
          aria-label="Grid density and list width"
        />
        <div class="density-ticks" aria-hidden="true">
          <button
            v-for="step in densitySteps"
            :key="step"
            type="button"
            class="density-tick"
            :class="{
              'is-active': step <= gridDensity,
              'is-compressed': isScrubbing && step > gridDensity,
            }"
            @click="gridDensity = step"
          />
        </div>
      </div>
    </div>
    <div
      v-if="data?.projects?.length"
      class="col-span-12 flex flex-col gap-2 pt-20"
      :class="viewMode === 'grid' ? 'lg:col-span-2' : ''"
      :style="viewMode === 'list' ? { width: listWidth, marginLeft: 'auto' } : null"
    >
      <div
        v-if="viewMode === 'list'"
        ref="domRef"
        class="my-[50vh] ml-auto flex w-full flex-col gap-2"
        @mouseleave="projectStore.clearPreviewProject()"
      >
        <div
          v-for="project in data?.projects"
          :key="project._id"
          @mouseenter="projectStore.setPreviewProject(project)"
        >
          <ProjectCard :project="project" class="col-span-12" />
        </div>
      </div>
    </div>

    <div
      v-if="viewMode === 'grid' && gridItems.length"
      class="col-span-full md:col-span-6 md:col-start-4 grid items-start gap-10"
      :style="{ gridTemplateColumns: `repeat(${gridColumnCount}, minmax(0, 1fr))` }"
      @mouseleave="projectStore.clearPreviewProject()"
    >
      <NuxtLink
        v-for="item in gridItems"
        :key="item.key"
        :to="`/projects/${item.project?.slug?.current}`"
        class="group block w-full overflow-hidden bg-black/5"
        @mouseenter="projectStore.setPreviewProject(item.project)"
      >
        <img
          v-if="item.url && item.isImage"
          :src="item.url"
          :alt="item.project?.title || 'Project asset'"
          :width="item.asset?.asset?.metadata?.dimensions?.width"
          :height="item.asset?.asset?.metadata?.dimensions?.height"
          class="block h-auto max-w-full w-full transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <video
          v-else-if="item.url && !item.isImage"
          :src="item.url"
          class="block h-auto max-w-full w-full"
          muted
          playsinline
          autoplay
          loop
        />
        <div v-else class="flex aspect-[4/3] items-center justify-center">
          <span class="text-[#9eadc7]">No preview</span>
        </div>
      </NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.density-slider-wrap {
  position: relative;
  cursor: grab;
  user-select: none;
  touch-action: none;
}

.density-slider-wrap.is-scrubbing {
  cursor: grabbing;
}

.density-range {
  position: absolute;
  pointer-events: none;
  opacity: 0;
}

.density-ticks {
  display: flex;
  gap: 0.75rem;
  mix-blend-mode: difference;
}

.density-tick {
  width: 2px;
  height: 2px;
  background: #c6c6c6;
  border: 0;
  padding: 0;
  cursor: pointer;
  transform-origin: center;
  transition: transform 0.2s ease;
}

.density-tick.is-compressed {
  transform: scaleY(0.55);
}

.density-tick.is-active {
  background: #000;
}
</style>
