<script setup lang="js">
import { useProjectStore } from '~/stores/project'

const projectStore = useProjectStore()

const query = groq`{
  "info": *[_type == "infoPage"][0]{
    intro
  },
  "home": *[_type == "homePage"][0]{
    layout,
    masonryGrid,
    randomise,
    content[]{
      ...,
      _type == "timeline" => {
        items[]{
          _key,
          date,
          description,
          media[]{_key, _type, asset->{url, playbackId, data{aspect_ratio}, metadata{dimensions}}}
        }
      }
    }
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
    heroVideo{
      asset->{playbackId, data{aspect_ratio}}
    },
    assets[]{
      _type,
      asset->{url, playbackId, data{aspect_ratio}, metadata{dimensions}}
    }
  }
}`

const { data } = await useSanityQuery(query, {}, { perspective: 'published' })

const fallbackIntro =
  'Sam Turner (smtrnr) is a designer and full-stack developer creating brands, products, interactions and experiences across digital and physical mediums.'

const route = useRoute()

// The home stays mounted on every route, so it runs the page fade itself
// rather than through <NuxtPage>'s transition. It stays visible under the
// project overlay and only fades out for other pages (info, artifacts);
// coming back it waits for the leaving page's fade (out-in).
const isHomeVisibleOn = (path) => path === '/' || path.startsWith('/projects/')
const flowLayout = useFlowLayout()
// Stay hidden while a flow page is still leaving, so the grid doesn't pop
// in under info. Un-hide only once the stage is no longer in flow.
const isHomeHidden = computed(() => !isHomeVisibleOn(route.path) || flowLayout.value)

// Layout (Home page singleton in Sanity): "grid" (the default) is the info
// section above the artifacts grid below. "centered" stacks the info section
// in the centre column and lists projects vertically, each as a carousel
// (HomeProjectList).
const isCentered = computed(() => data.value?.home?.layout === 'centered')

// --- Artifacts grid --------------------------------------------------------

// Every tile gets a random width (of 12 columns on desktop, 2 on mobile).
// Spans are even so no 1-column slivers are left that nothing can fill.
//
// Grid settings come from the Home page singleton in Sanity; unset fields
// fall back to masonry on, randomise off.
//
// Masonry: each tile's row span is measured from its rendered height
// against a fine row track, and dense auto-placement drops it into the
// highest spot it fits. Must match `grid-auto-rows` / `column-gap` in the
// CSS. Off: plain rows, tiles top-aligned.
const isMasonry = computed(() => data.value?.home?.masonryGrid !== false)
// Randomise: shuffle the tiles on every visit. Off: projects in query order
// (newest first), each project's media in order.
const isRandomised = computed(() => data.value?.home?.randomise === true)
const ROW_UNIT_PX = 2
const TILE_GAP_PX = 8

const DESKTOP_SPANS = [2, 2, 2, 2, 4, 4]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

function randomTileStyle() {
  return {
    '--span': pick(DESKTOP_SPANS),
    '--span-sm': Math.random() < 0.15 ? 2 : 1,
  }
}

const gridRef = ref(null)
let tileObserver = null

function fitTileRows(entries) {
  for (const { target } of entries) {
    // Skip tiles that haven't laid out yet rather than collapsing them.
    if (!target.offsetHeight) continue
    const rows = Math.ceil((target.offsetHeight + TILE_GAP_PX) / ROW_UNIT_PX)
    target.parentElement.style.gridRowEnd = `span ${rows}`
  }
}

function observeTiles() {
  if (!tileObserver || !gridRef.value) return
  tileObserver.disconnect()
  for (const tile of gridRef.value.children) {
    if (!isMasonry.value) tile.style.gridRowEnd = ''
    else if (tile.firstElementChild) tileObserver.observe(tile.firstElementChild)
  }
}

const gridItems = ref([])
const isStaggerActive = ref(false)

// One tile per media, in project order (see utils/projectMedia.js).
function buildGridItems(projects) {
  return (projects || []).flatMap((project) =>
    projectMedia(project).map((media) => ({ ...media, project }))
  )
}

// The random widths (and the shuffle, when randomised) are only applied on
// the client, so the server-rendered markup and hydration agree.
function setGridItems(projects, randomLayout = false) {
  const items = buildGridItems(projects)
  if (!randomLayout) {
    gridItems.value = items
    return
  }
  if (isRandomised.value) shuffleInPlace(items)
  gridItems.value = items.map((item) => ({ ...item, tileStyle: randomTileStyle() }))
}

watch(
  () => data.value?.projects,
  (projects) => setGridItems(projects, false),
  { immediate: true }
)

watch([gridItems, isMasonry], () => nextTick(observeTiles), { flush: 'post' })

onMounted(() => {
  tileObserver = new ResizeObserver(fitTileRows)
  setGridItems(data.value?.projects, true)
  nextTick(() => {
    observeTiles()
    requestAnimationFrame(() => {
      isStaggerActive.value = true
    })
  })
})

onBeforeUnmount(() => tileObserver?.disconnect())
</script>

<template>
  <div
    class="home-root relative z-10"
    :class="{ 'is-hidden': isHomeHidden, 'is-collapsed': flowLayout }"
  >
    <div class="flex min-h-screen flex-col px-3 pt-6">
      <!-- <div class="grid grid-cols-12 gap-6">
        <PageHeader class="col-span-full md:col-span-6 md:col-start-4">
          <TypedText
            class="text-center text-sm"
            text="Brands, products, interactions and experiences"
          />
        </PageHeader>
      </div> -->

      <!-- <page-header data-seq class="col-span-full md:col-span-6 md:col-start-4">
      <h1 data-seq class="text-center text-sm">
        <p class="body-1 max-w-[36ch] text-sm">
          {{ data?.info?.intro || fallbackIntro }}
        </p>
      </h1>
    </page-header> -->
      <!-- TOP: the info content, shared with /info. -->
      <InfoSection :stacked="isCentered" />

      <!-- Page-builder blocks from the Home page (e.g. the timeline). -->
      <PageBlocks :blocks="data?.home?.content" />

      <!-- BELOW: full-width artifacts-style asset grid. -->
      <div
        v-if="!isCentered && gridItems.length"
        ref="gridRef"
        class="artifacts-grid grid w-full items-start pb-[20vh]"
        :class="{ 'is-masonry': isMasonry, 'is-stagger-active': isStaggerActive }"
        @mouseleave="projectStore.clearPreviewProject()"
      >
        <NuxtLink
          v-for="(item, index) in gridItems"
          :key="item.key"
          :to="`/projects/${item.project?.slug?.current}`"
          class="artifact-item block w-full"
          :style="{ ...item.tileStyle, '--stagger-delay': `${index * 35}ms` }"
          @mouseenter="projectStore.setPreviewProject(item.project)"
        >
          <!-- Measured by fitTileRows to size the link's row span (masonry). -->
          <div>
            <div class="overflow-hidden bg-black/5">
              <MuxVideo
                v-if="item.playbackId"
                :playback-id="item.playbackId"
                :aspect-ratio="item.aspectRatio"
              />
              <img
                v-else-if="item.url"
                :src="item.url"
                :alt="item.project?.title || 'Project asset'"
                :width="item.width"
                :height="item.height"
                class="block h-auto w-full max-w-full"
                loading="lazy"
              />
              <div v-else class="flex aspect-[4/3] items-center justify-center">
                <span class="text-[#9eadc7]">No preview</span>
              </div>
            </div>
            <!-- <div class="body-1 mt-2 text-sm leading-tight">
              <p>{{ item.project?.title }}</p>
              <p v-if="item.project?.client || item.project?.year" class="text-black/55">
                {{ [item.project?.client, item.project?.year].filter(Boolean).join(', ') }}
              </p>
            </div> -->
          </div>
        </NuxtLink>
      </div>

      <!-- Centered layout: a vertical list of fixed-width carousels. -->
      <HomeProjectList
        v-else-if="isCentered"
        :projects="data?.projects"
        :randomise="isRandomised"
      />
    </div>
  </div>
</template>

<style scoped>
/* Plain rows by default, tiles top-aligned (items-start). Masonry swaps in
   a fine 2px row track with no row gap: each tile spans as many rows as its
   measured height plus the 8px gap (see fitTileRows). Dense flow slots later
   tiles into holes left by earlier ones. */
.artifacts-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-auto-flow: row dense;
  gap: 0.5rem;
}

.artifacts-grid.is-masonry {
  grid-auto-rows: 2px;
  row-gap: 0;
}

.artifact-item {
  grid-column: span var(--span-sm, 1);
}

@media (min-width: 768px) {
  .artifacts-grid {
    grid-template-columns: repeat(12, minmax(0, 1fr));
  }

  .artifact-item {
    grid-column: span var(--span, 2);
  }
}

/* Stagger-in for the artifacts grid. Items start hidden; the parent flips
   `.is-stagger-active` on mount (after the random layout), which runs the keyframe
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
