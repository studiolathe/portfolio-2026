<script setup lang="js">
import { useProjectStore } from '~/stores/project'

const projectStore = useProjectStore()
const route = useRoute()

watch(
  () => route.path,
  (newPath) => {
    projectStore.clearPreviewProject()
    if (!newPath.includes('projects') && newPath !== '/artifacts') {
      projectStore.clearCurrentProject()
    }
  }
)

const description = 'Brands, products, interactions and experiences'
const TYPE_INTERVAL_MS = 42

const typedDescription = ref('')
let typeTimer = null

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    typedDescription.value = description
    return
  }
  let index = 0
  typeTimer = window.setInterval(() => {
    index += 1
    typedDescription.value = description.slice(0, index)
    if (index >= description.length) window.clearInterval(typeTimer)
  }, TYPE_INTERVAL_MS)
})

onBeforeUnmount(() => window.clearInterval(typeTimer))

// Project pages are a dark overlay panel, so the header switches to the dark
// theme while the panel is behind it, and back to light once the panel has
// scrolled up past it.
const headerRef = ref(null)
const isOverDarkPanel = ref(false)

function updateTheme() {
  if (!route.path.startsWith('/projects/')) {
    isOverDarkPanel.value = false
    return
  }
  const panel = document.querySelector('[data-overlay-panel]')
  const headerMid = (headerRef.value?.offsetHeight || 0) / 2
  isOverDarkPanel.value = !panel || panel.getBoundingClientRect().bottom > headerMid
}

const SETTLE_MS = 250
const SCROLLED_PX = 100

const isHidden = ref(false)
const isScrolled = ref(false)
let lastScrollTop = 0
let lastTarget = null
let settleTimer = null

function scrollTopOf(target) {
  return target === document || target === document.documentElement
    ? window.scrollY
    : target.scrollTop || 0
}

// Home scrolls the window; every other route scrolls the .page-stage, while
// the window keeps the home's scroll offset underneath.
function activeScrollTop() {
  if (route.path === '/') return window.scrollY
  return document.querySelector('.page-stage')?.scrollTop || 0
}

function updateScrolled() {
  isScrolled.value = activeScrollTop() > SCROLLED_PX
}

function scrollToTop() {
  const target = route.path === '/' ? window : document.querySelector('.page-stage')
  target?.scrollTo({ top: 0, behavior: 'smooth' })
}

// Capture phase so element scrolls (the fixed .page-stage on project/info
// pages) are caught alongside window scroll on the home page.
function onScroll(event) {
  const target = event.target
  const top = scrollTopOf(target)
  if (target !== lastTarget) {
    lastTarget = target
    lastScrollTop = top
  }

  const delta = top - lastScrollTop
  lastScrollTop = top
  if (delta > 0 && top > 0) isHidden.value = true
  else if (delta < 0) isHidden.value = false
  updateScrolled()
  updateTheme()

  clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    isHidden.value = false
  }, SETTLE_MS)
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { capture: true, passive: true })
  updateScrolled()
  updateTheme()
})

// Route changes swap the active scroll container without firing a scroll
// event, so re-read it once the new page has rendered.
watch(
  () => route.path,
  () =>
    nextTick(() => {
      updateScrolled()
      updateTheme()
    })
)

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll, { capture: true })
  clearTimeout(settleTimer)
})
</script>

<template>
  <header
    class="site-nav ease-portfolio fixed top-0 right-0 left-0 z-100 p-3 transition-[opacity,translate,color] duration-500 flex items-center justify-between dark:text-white"
    ref="headerRef"
    :class="{ dark: isOverDarkPanel }"
  >
  <NuxtLink
    class="nav-item rounded-xs text-sm leading-none transition-opacity duration-300 hover:underline"
    :class="{ 'opacity-0': isScrolled }"
    to="/"
  >smtrnr</NuxtLink>
  <p v-if="route.path === '/'" class="relative text-sm leading-none text-center transition-opacity duration-300" :class="{ 'opacity-0': isScrolled }">
    <span class="sr-only">{{ description }}</span>
    <!-- The invisible full text holds the final width so the typed line
         doesn't shift its justify-between position as it grows. -->
    <span class="invisible" aria-hidden="true">{{ description }}</span>
    <span class="absolute inset-0" aria-hidden="true">{{ typedDescription }}</span>
  </p>
    <nav class="relative flex items-center text-sm leading-none">
      <div class="nav-items flex items-center gap-1" :class="{ 'is-shifted': isScrolled }">
        <NuxtLink
          v-if="route.path === '/'"
          class="nav-item rounded-xs transition-colors duration-300 hover:underline"
          :class="{ 'is-scrolled': isScrolled }"
          to="/info"
        >
          Info
        </NuxtLink>
        <!-- <p class="nav-item rounded-xs transition-colors duration-300" :class="{ 'is-scrolled': isScrolled }">
          © {{ new Date().getFullYear() }}
        </p> -->
        <!-- <NuxtLink v-if="route.path === '/'" class="transition-colors duration-300 hover:underline" to="/artifacts">
          Artifacts
        </NuxtLink> -->
        <NuxtLink
          v-if="route.path !== '/'"
          class="nav-item rounded-xs transition-colors duration-300 hover:underline"
          :class="{ 'is-scrolled': isScrolled }"
          to="/"
        >
          Back
        </NuxtLink>
      </div>
      <button
        type="button"
        class="nav-item rounded-xs nav-arrow is-scrolled"
        :class="{ 'is-visible': isScrolled }"
        :inert="!isScrolled"
        aria-label="Back to top"
        @click="scrollToTop"
      >
        ↑
      </button>
    </nav>
  </header>
</template>

<style scoped>
/* Padding is always on so toggling the background never shifts the text. */
.nav-item {
  padding: 0.375rem;
  background-color: transparent;
}

.nav-item.is-scrolled {
  background-color: #f0f0f0;
}

.dark .nav-item.is-scrolled {
  background-color: #000;
}

/* The arrow sits out of flow at the nav's right edge; the other items slide
   left by its width plus the item gap to make room. Entering, the items move
   first and the arrow follows; leaving, the arrow goes first. */
.nav-items,
.nav-arrow {
  --nav-arrow-size: 1.625rem;
  --nav-shift-ms: 500ms;
  --nav-arrow-ms: 300ms;
}

.nav-items {
  transition: transform var(--nav-shift-ms) var(--ease-portfolio) var(--nav-arrow-ms);
}

.nav-items.is-shifted {
  transform: translateX(calc(-1 * (var(--nav-arrow-size) + 0.25rem)));
  transition-delay: 0ms;
}

.nav-arrow {
  position: absolute;
  top: 50%;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--nav-arrow-size);
  height: var(--nav-arrow-size);
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transform: translate(0.5rem, -50%);
  transition:
    opacity var(--nav-arrow-ms) var(--ease-portfolio),
    transform var(--nav-arrow-ms) var(--ease-portfolio);
}

.nav-arrow.is-visible {
  opacity: 1;
  pointer-events: auto;
  transform: translate(0, -50%);
  transition-delay: calc(var(--nav-shift-ms) * 0.6);
}
</style>
