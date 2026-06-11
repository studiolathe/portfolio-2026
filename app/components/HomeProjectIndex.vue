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
    }
  }
}`

const { data } = await useSanityQuery(query, {}, { perspective: 'published' })

const fallbackIntro =
  'Sam Turner (smtrnr) is a designer and full-stack developer creating brands, products, interactions and experiences across digital and physical mediums.'

// Target y-position for the active row's top edge.
const TARGET_TOP_PX = 32

// Forward sequence (`/ → /projects/:slug`):
//   t=0     project list begins translating Y so the selected row aligns to
//           TARGET_TOP_PX and siblings fade out (600ms, no delay).
//   t=600   home root begins translating X by -50vw, and the <NuxtPage> body
//           begins sliding in from the right. Both share the same 1600ms
//           duration / ease and the same 600ms delay so they stay glued.
//   t=2200  everything settled.
//
// The 600ms enter delay on the page transition is set in CSS via the
// `slide-page-deferred` variant (selected by the page-direction plugin).
// The matching delay on the home X is applied below via inline style.
const LIST_DURATION_MS = 600
const X_DURATION_MS = 1600
const X_DELAY_MS = LIST_DURATION_MS

const route = useRoute()
const router = useRouter()
const homeXDelay = useState('home-x-delay', () => false)

const selectedSlug = ref('')
const selectedDy = ref(0)

const isProjectActive = computed(() => route.path.startsWith('/projects/'))
const isOffStageRoute = computed(() => route.path === '/info' || route.path === '/artifacts')
const activeSlug = computed(
  () => selectedSlug.value || (isProjectActive.value ? route.params.slug : '') || ''
)

// Home root X translate:
//   - /projects/*     : -50vw (project body occupies the right half)
//   - /info, /artifacts: -100vw (home is fully off-stage)
//   - everything else : 0
const homeTransform = computed(() => {
  if (isProjectActive.value) return 'translateX(-88vw)'
  if (isOffStageRoute.value) return 'translateX(-100vw)'
  return 'translateX(0)'
})

// CSS for the home root's transition. Delay is applied only when the router
// plugin flagged this navigation as a `/ → /projects/*` move; in every other
// direction (back to /, sideways to /info, /info → /projects/*, etc.) the X
// transition starts immediately.
const homeTransitionStyle = computed(() => {
  const delay = homeXDelay.value ? `${X_DELAY_MS}ms` : '0ms'
  return `transform ${X_DURATION_MS}ms var(--ease-portfolio) ${delay}`
})

// Y translate on the project list. Only animates when a project is active so
// the row can scroll to the top; reverts to 0 the moment we leave /projects/*.
const listTransform = computed(() => {
  if (!isProjectActive.value && !selectedSlug.value) return 'translateY(0)'
  return `translateY(${selectedDy.value}px)`
})

function isModifiedClick(event) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0
}

function handleProjectClick(event, project) {
  if (isModifiedClick(event)) return
  const slug = project?.slug?.current
  if (!slug) return
  event.preventDefault()

  // Measure the clicked row's viewport-top and translate the list by exactly
  // (TARGET_TOP_PX - rect.top) so the row ends up at TARGET_TOP_PX in the
  // viewport. Document scroll is preserved across the '/' <-> '/projects/:slug'
  // transition (see app/router.options.ts), so viewport-relative math is
  // stable: returning to '/' lands the user back at the same scroll position
  // with the row in its original spot.
  const item = event.currentTarget.closest('[data-project-item]')
  if (item) {
    const rect = item.getBoundingClientRect()
    selectedDy.value = TARGET_TOP_PX - rect.top
  }
  selectedSlug.value = slug

  // Hand the overlay its image before the slug page's query resolves. Same
  // raw asset URL as the row <img> so the browser cache makes handoffs
  // seamless.
  const heroUrl = project.heroImage?.asset?.url
  projectStore.setActiveImage(
    heroUrl
      ? {
          url: heroUrl,
          width: project.heroImage.asset.metadata?.dimensions?.width,
          height: project.heroImage.asset.metadata?.dimensions?.height,
          alt: project.title || 'Project',
          slug,
        }
      : null
  )

  // Fire navigation immediately. The 600ms enter delay on the page slide
  // (and on the home X-translate) ensures the list scroll completes first.
  router.push(`/projects/${slug}`)
}

watch(
  () => route.path,
  async (path) => {
    // Returning to /, or sideways to /info or /artifacts: clear the active
    // project so the list snaps back to its natural state.
    if (path === '/' || path === '/info' || path === '/artifacts') {
      selectedSlug.value = ''
      selectedDy.value = 0
      return
    }

    // Direct navigation to /projects/:slug (refresh, deep link). We need to
    // measure the matching row after it renders so the list can position it
    // at the top. DOM is client-only — skip during SSR.
    if (path.startsWith('/projects/') && !selectedSlug.value) {
      const slug = route.params.slug
      if (!slug) return

      if (import.meta.client) {
        await nextTick()
        const itemEl = document.querySelector(`[data-project-item][data-slug="${slug}"]`)
        if (itemEl) {
          const rect = itemEl.getBoundingClientRect()
          selectedDy.value = TARGET_TOP_PX - rect.top
        }
      }
      selectedSlug.value = slug
    }
  },
  { immediate: true }
)
</script>

<template>
  <div
    class="home-root relative z-30"
    :style="{ transform: homeTransform, transition: homeTransitionStyle }"
  >
    <div class="grid min-h-screen grid-cols-2 gap-16 px-8 pt-8 pb-24">
      <!-- LEFT: intro, never translates vertically. -->
      <div class="relative">
        <div class="sticky top-8">
          <p class="body-1 max-w-[36ch] text-sm">
            {{ data?.info?.intro || fallbackIntro }}
          </p>
        </div>
      </div>

      <!-- RIGHT: project list. Translates Y so the selected row aligns
           with TARGET_TOP_PX; siblings fade. -->
      <ul
        class="project-list ease-portfolio flex flex-col gap-16 transition-transform duration-[600ms]"
        :class="{ 'has-active': !!activeSlug }"
        :style="{ transform: listTransform }"
      >
        <li
          v-for="(project, index) in data?.projects"
          :key="project._id"
          :data-slug="project.slug?.current"
          data-project-item
          class="project-item ease-portfolio transition-opacity duration-[600ms]"
          :class="{
            'pointer-events-none opacity-0': activeSlug && activeSlug !== project.slug?.current,
          }"
        >
          <div class="project-item-inner" :style="{ '--stagger-delay': `${index * 80}ms` }">
            <NuxtLink
              :to="`/projects/${project.slug?.current}`"
              class="group flex items-start gap-4"
              @click="handleProjectClick($event, project)"
            >
              <div
                class="body-1 flex-1 text-sm transition-opacity duration-[600ms]"
                :class="{
                  'pointer-events-none opacity-0':
                    activeSlug && activeSlug === project.slug?.current,
                }"
              >
                <p>{{ project.title }}</p>
                <p v-if="project.client" class="text-black/55">{{ project.client }}</p>
                <p v-if="project.year" class="text-black/55">{{ project.year }}</p>
              </div>
              <div class="w-36 shrink-0 overflow-hidden bg-black/5">
                <img
                  v-if="project.heroImage?.asset?.url"
                  :src="project.heroImage.asset.url"
                  :alt="project.title || 'Project'"
                  :width="project.heroImage.asset.metadata?.dimensions?.width"
                  :height="project.heroImage.asset.metadata?.dimensions?.height"
                  class="block aspect-square h-auto w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                <div v-else class="flex aspect-square items-center justify-center">
                  <span class="text-[10px] text-black/40">no image</span>
                </div>
              </div>
            </NuxtLink>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
/* Stagger-in animation. Lives on an inner wrapper so it doesn't fight the
   <li>'s opacity transition used for the active-project fade-out. */
@keyframes project-stagger-in {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.project-item-inner {
  animation: project-stagger-in 700ms var(--ease-portfolio) both;
  animation-delay: var(--stagger-delay, 0ms);
}

/* Hover sibling fade. Only when no project is active so we don't conflict
   with the activeSlug opacity logic (which fades non-active siblings to 0). */
.project-list:not(.has-active):hover > .project-item {
  opacity: 0.5;
  transition: opacity 250ms var(--ease-portfolio);
}
.project-list:not(.has-active) > .project-item:hover {
  opacity: 1;
}
</style>
