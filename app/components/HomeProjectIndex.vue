<script setup lang="js">
import { useProjectStore } from '~/stores/project'

const projectStore = useProjectStore()

const query = groq`{
  "info": *[_type == "infoPage"][0]{
    intro
  },
  "projects": *[_type == "project"] | order(year desc){
    _id,
    title,
    slug,
    client,
    year,
    description,
    heroImage{
      asset->{url, metadata{dimensions}}
    },
    assets[]{
      _type,
      asset->{url, playbackId, metadata{dimensions}}
    }
  }
}`

const { data } = await useSanityQuery(query, {}, { perspective: 'published' })

const fallbackIntro =
  'Sam Turner (smtrnr) is a designer and full-stack developer creating brands, products, interactions and experiences across digital and physical mediums.'

const route = useRoute()

// The home stays mounted on every route, so it runs the page sequence itself
// rather than through <NuxtPage>'s transition. It stays visible under the
// project overlay and only sequences out for other pages (info, artifacts);
// coming back it waits for the leaving page's sequence (out-in).
const homeRootRef = ref(null)
const isHomeVisibleOn = (path) => path === '/' || path.startsWith('/projects/')
const isHomeHidden = computed(() => !isHomeVisibleOn(route.path))

watch(
  () => route.path,
  (to, from) => {
    const wasVisible = isHomeVisibleOn(from)
    const isVisible = isHomeVisibleOn(to)
    if (isVisible && !wasVisible) assignSequence(homeRootRef.value, SEQ_TOTAL_MS)
    else if (!isVisible && wasVisible) assignSequence(homeRootRef.value)
  }
)

// --- Artifacts grid (right column) ---------------------------------------

const sliderBreakpoints = [
  { gridColumns: 2 },
  { gridColumns: 3 },
  { gridColumns: 4 },
  { gridColumns: 5 },
  { gridColumns: 6 },
  { gridColumns: 7 },
  { gridColumns: 8 },
]
const gridDensity = ref(4)
const isScrubbing = ref(false)
const densityTrackRef = ref(null)
const densitySteps = sliderBreakpoints.length

const activeBreakpoint = computed(() => sliderBreakpoints[gridDensity.value - 1])
const gridColumnCount = computed(() => activeBreakpoint.value?.gridColumns ?? 4)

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
const isStaggerActive = ref(false)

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
  nextTick(() => {
    requestAnimationFrame(() => {
      isStaggerActive.value = true
    })
  })
})
</script>

<template>
  <div ref="homeRootRef" class="home-root relative z-10" :class="{ 'is-hidden': isHomeHidden }">
    <!-- Density slider (fixed top-right). -->
    <!-- <div class="pointer-events-auto fixed bottom-2 right-2 z-9999">
      <div
        ref="densityTrackRef"
        class="density-slider-wrap"
        :class="{ 'is-scrubbing': isScrubbing }"
        role="slider"
        tabindex="0"
        aria-label="Grid density"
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
          aria-label="Grid density"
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
    </div> -->

    <div class="flex min-h-screen flex-col px-3 pt-6 ">
      <!-- TOP: intro paragraph, sits above the grid. -->
      
      <!-- <page-header data-seq class="col-span-full md:col-span-6 md:col-start-4">
      <h1 data-seq class="text-center text-sm">
        <p class="body-1 max-w-[36ch] text-sm">
          {{ data?.info?.intro || fallbackIntro }}
        </p>
      </h1>
    </page-header> -->

      <!-- BELOW: full-width artifacts-style asset grid. -->
      <div
        v-if="gridItems.length"
        class="artifacts-grid grid w-full items-start gap-3 py-[20vh]"
        :class="{ 'is-stagger-active': isStaggerActive }"
        :style="{ gridTemplateColumns: `repeat(${gridColumnCount}, minmax(0, 1fr))` }"
        @mouseleave="projectStore.clearPreviewProject()"
      >
        <NuxtLink
          v-for="(item, index) in gridItems"
          :key="item.key"
          :to="`/projects/${item.project?.slug?.current}`"
          class="artifact-item group block w-full"
          :style="{ '--stagger-delay': `${index * 35}ms` }"
          @mouseenter="projectStore.setPreviewProject(item.project)"        >
          <!-- data-seq sits on this inner wrapper because the link itself
               holds the mount stagger animation, whose fill would override
               the sequence transition. -->
          <div data-seq>
            <div class="overflow-hidden bg-black/5">
              <img
                v-if="item.url && item.isImage"
                :src="item.url"
                :alt="item.project?.title || 'Project asset'"
                :width="item.asset?.asset?.metadata?.dimensions?.width"
                :height="item.asset?.asset?.metadata?.dimensions?.height"
                class="block h-auto w-full max-w-full transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <video
                v-else-if="item.url && !item.isImage"
                :src="item.url"
                class="block h-auto w-full max-w-full"
                muted
                playsinline
                autoplay
                loop
              />
              <div v-else class="flex aspect-[4/3] items-center justify-center">
                <span class="text-[#9eadc7]">No preview</span>
              </div>
            </div>
            <div class="body-1 mt-2 text-sm leading-tight">
              <!-- <p>{{ item.project?.title }}</p> -->
              <p v-if="item.project?.client || item.project?.year" class="text-black/55">
                {{ [item.project?.client, item.project?.year].filter(Boolean).join(', ') }}
              </p>
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Density slider */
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
  height: 10px;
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

/* Stagger-in for the artifacts grid. Items start hidden; the parent flips
   `.is-stagger-active` on mount (after the shuffle), which runs the keyframe
   with a per-item delay set via the `--stagger-delay` custom property. */
.artifact-item {
  opacity: 0;
  transform: translateY(12px);
}

.artifacts-grid.is-stagger-active > .artifact-item {
  animation: artifact-stagger-in 700ms var(--ease-portfolio) both;
  animation-delay: var(--stagger-delay, 0ms);
}

@keyframes artifact-stagger-in {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
