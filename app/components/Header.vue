<script setup lang="js">
import { ArrowUp } from 'lucide-vue-next'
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

// Home and flow pages (info) scroll the window; project overlays scroll
// the .page-stage, while the window keeps the home's scroll offset underneath.
const flowLayout = useFlowLayout()
const scrollsWindow = () => route.path === '/' || flowLayout.value

function activeScrollTop() {
  if (scrollsWindow()) return window.scrollY
  return document.querySelector('.page-stage')?.scrollTop || 0
}

function updateScrolled() {
  isScrolled.value = activeScrollTop() > SCROLLED_PX
}

function scrollToTop() {
  const target = scrollsWindow() ? window : document.querySelector('.page-stage')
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

// Title on the left. The project page puts its project in the store; the
// last one is kept while the page closes, so the title doesn't blank out
// mid-transition. It's shown only once mounted: the header renders before the
// page sets the title on the server, so showing it there would mismatch on
// hydration (it fades in instead).
const lastProjectTitle = ref('')
// Keyed off the project (its slug), not the route: the page sets these
// before the header's route has switched to /projects/…
watch(
  () => [projectStore.currentProjectSlug, projectStore.currentProjectTitle],
  ([slug, title]) => {
    if (slug && title) lastProjectTitle.value = title
  },
  { immediate: true }
)

const isMounted = ref(false)
const pageTitle = computed(() => {
  if (!isMounted.value) return ''
  if (route.path.startsWith('/projects/')) return lastProjectTitle.value
  const name = route.path.split('/')[1] || ''
  return name.charAt(0).toUpperCase() + name.slice(1)
})

// Opening and closing a project plays a quiet tick: rising into a project,
// falling back out. Keyed off the route so every way in and out (card click,
// Esc, back button, scrolling the panel away) sounds the same.
const sound = useUiSound()
const isProject = (path) => path.startsWith('/projects/')

watch(
  () => route.path,
  (next, prev) => {
    if (isProject(next) && !isProject(prev)) sound.open()
    else if (!isProject(next) && isProject(prev)) sound.close()
  }
)

// Audio may only start after a gesture; take the first one.
const unlockSound = () => sound.unlock()

onMounted(() => {
  isMounted.value = true
  window.addEventListener('pointerdown', unlockSound, { once: true, capture: true })
  window.addEventListener('keydown', unlockSound, { once: true, capture: true })
  window.addEventListener('scroll', onScroll, { capture: true, passive: true })
  updateScrolled()
  updateTheme()
})

// Route changes swap the active scroll container without firing a scroll
// event, so re-read it once the new page has rendered.
watch([() => route.path, flowLayout], () =>
  nextTick(() => {
    updateScrolled()
    updateTheme()
  })
)

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll, { capture: true })
  window.removeEventListener('pointerdown', unlockSound, { capture: true })
  window.removeEventListener('keydown', unlockSound, { capture: true })
  clearTimeout(settleTimer)
})
</script>

<template>
  <header
    class="site-nav ease-portfolio fixed top-0 right-0 left-0 z-100 flex items-center justify-between px-2.5 py-6 transition-[opacity,translate,color] duration-500 md:px-6 dark:text-white"
    ref="headerRef"
    :class="{ dark: isOverDarkPanel }"
  >
    <!-- Breadcrumb: "Selected / {project title}" on project pages ("Selected"
         goes back to the home, like Back and Esc). Other pages show their
         name. The home has its own header row, so shows nothing here. -->
    <p
      v-if="route.path !== '/'"
      class="nav-item nav-title text-sm leading-none"
      :class="{ 'is-hidden': isScrolled || !pageTitle }"
    >
      <template v-if="isProject(route.path)">
        <NuxtLink to="/" class="nav-crumb">Selected</NuxtLink>
        <span class="nav-crumb-sep" aria-hidden="true">/</span>
      </template>
      {{ pageTitle }}
    </p>
    <span v-else />
    <nav class="relative flex items-center text-sm leading-none">
      <div class="nav-items flex items-center gap-1" :class="{ 'is-shifted': isScrolled }">
        <!-- <p class="nav-item rounded-xs transition-colors duration-300" :class="{ 'is-scrolled': isScrolled }">
          © {{ new Date().getFullYear() }}
        </p> -->
        <!-- <NuxtLink v-if="route.path === '/'" class="transition-colors duration-300 hover:underline" to="/artifacts">
          Artifacts
        </NuxtLink> -->
        <!-- Closes the project (the Escape key does the same). -->
        <NuxtLink
          v-if="route.path !== '/'"
          class="nav-item nav-esc transition-colors duration-300"
          :class="{ 'is-scrolled': isScrolled }"
          to="/"
          aria-label="Back to projects (Esc)"
        >
          Back
        </NuxtLink>
      </div>
      <button
        type="button"
        class="nav-item nav-arrow is-scrolled"
        :class="{ 'is-visible': isScrolled }"
        :inert="!isScrolled"
        aria-label="Back to top"
        @click="scrollToTop"
      >
        <AppIcon :icon="ArrowUp" />
      </button>
    </nav>
  </header>
</template>

<style scoped>
/* Every item is a fixed-height pill with its text centred, so the esc pill
   and the arrow match. Padding is always on so toggling the background
   never shifts the text. */
.nav-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--nav-item-size);
  padding-inline: 0.625rem;
  line-height: 1;
  border-radius: 6px;
  background-color: transparent;
}

.site-nav {
  --nav-item-size: 1.75rem;
}

/* The nav holds its row height even when empty (the home has no esc), so
   the arrow, centred on that row, sits where it does on project pages. */
.site-nav > nav {
  min-height: var(--nav-item-size);
}

.nav-item.is-scrolled {
  background-color: #000;
  color: #fff;
}

.dark .nav-item.is-scrolled {
  background-color: #343333;
  color: #fff;
}

.nav-title {
  transition: opacity 300ms ease;
}

.nav-title.is-hidden {
  opacity: 0;
}

.nav-crumb {
  opacity: 0.6;
  transition: opacity 150ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .nav-crumb:hover {
    opacity: 1;
  }
}

.nav-crumb-sep {
  margin-inline: 0.35em;
  opacity: 0.6;
}

/* Back: plain text like "Projects", dimmed until hovered. Esc does the
   same. */
.nav-esc {
  opacity: 0.6;
  transition:
    opacity 150ms ease,
    scale 150ms var(--ease-out-quint),
    background-color 300ms ease,
    color 300ms ease;
}

.nav-esc.is-scrolled {
  opacity: 1;
}

@media (hover: hover) and (pointer: fine) {
  .nav-esc:hover {
    opacity: 1;
  }
}

.nav-esc:active,
.nav-arrow:active {
  scale: 0.96;
}

/* The arrow sits out of flow at the nav's right edge; the other items slide
   left by its width plus the item gap to make room. Entering, the items move
   first and the arrow follows; leaving, the arrow goes first. */
.nav-items,
.nav-arrow {
  --nav-arrow-size: var(--nav-item-size);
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
  width: var(--nav-arrow-size);
  padding-inline: 0;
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
