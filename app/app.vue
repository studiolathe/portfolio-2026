<script setup lang="js">
const route = useRoute()
const siteMode = useSiteMode()

// Keep everything but smtrnr.com out of search results.
if (siteMode.noindex) {
  useHead({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] })
}
const router = useRouter()
const flowLayout = useFlowLayout()

// Stage scroll handoff: pages scroll inside .page-stage (or the window, for
// flow pages), and that scroll would otherwise leak into the entering page.
// Clip the leaving page to one viewport scrolled to where it was, then zero
// the stage, so nothing visibly jumps and only what was on screen animates
// out (the project overlay slides down as a single screen rather than
// dragging earlier content in).
// Closing a project (Esc / esc / Projects) always pushes the panel up and
// out of the top: the same direction as scrolling it away, so a panel that
// is mostly scrolled out never drags its last strip back down over the home.
// It travels only as far as the panel still covers the screen, and the time
// scales with that distance (350ms minimum, full --overlay-ms for a screen).
function setOverlayExit(el) {
  const panel = el.querySelector('[data-overlay-panel]')
  if (!panel) return
  const vh = window.innerHeight
  const distance = Math.ceil(Math.min(Math.max(panel.getBoundingClientRect().bottom, 0), vh))
  el.style.setProperty('--overlay-leave', `translateY(${-distance}px)`)
  const fullMs = parseFloat(getComputedStyle(el).getPropertyValue('--overlay-ms')) || 750
  el.style.setProperty('--overlay-ms', `${Math.max(350, Math.round((fullMs * distance) / vh))}ms`)
}

// Curtain: a dim over the home while a project is open. It fades in as the
// project opens (just ahead of the panel), eases off as the panel is
// scrolled out of the top, and fades out only once the panel has left.
const isProjectPath = (path) => path.startsWith('/projects/')
const curtainOn = ref(isProjectPath(route.path))
const curtainReveal = ref(1)

watch(
  () => route.path,
  (path) => {
    if (isProjectPath(path)) {
      curtainReveal.value = 1
      curtainOn.value = true
    }
  }
)

function onStageScroll() {
  if (!isProjectPath(route.path)) return
  const panel = document.querySelector('[data-overlay-panel]')
  if (!panel) return
  const bottom = panel.getBoundingClientRect().bottom
  curtainReveal.value = Math.min(Math.max(bottom / window.innerHeight, 0), 1)
}

onMounted(() => {
  document
    .querySelector('.page-stage')
    ?.addEventListener('scroll', onStageScroll, { passive: true })
})

onBeforeUnmount(() => {
  document.querySelector('.page-stage')?.removeEventListener('scroll', onStageScroll)
})

function parkLeavingPage(el) {
  if (el.classList.contains('project-overlay')) setOverlayExit(el)
  const stage = document.querySelector('.page-stage')
  if (!stage) return
  const offset = flowLayout.value ? window.scrollY : stage.scrollTop
  el.style.height = '100vh'
  el.style.overflow = 'hidden'
  el.scrollTop = offset
  stage.scrollTop = 0
}

// Longest transition on an element, in ms (0 when it has none).
function transitionMs(el) {
  const style = getComputedStyle(el)
  const toMs = (value) => (value.endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000) || 0
  const durations = style.transitionDuration.split(',').map((v) => toMs(v.trim()))
  const delays = style.transitionDelay.split(',').map((v) => toMs(v.trim()))
  return Math.max(0, ...durations.map((d, i) => d + (delays[i] || 0)))
}

// Project overlay: skip the empty index leave so the home stays put and the
// overlay slides up over it; a scrolled-out overlay has already revealed the
// home, so it leaves instantly. Everything else (home ↔ info) is a plain
// out-in fade. The home isn't the page element there, so the leave waits
// out its fade by timer, then swaps the stage into (or out of) document flow.
const pageTransition = {
  name: 'fade-page',
  mode: 'out-in',
  onBeforeLeave(el) {
    parkLeavingPage(el)
  },
  onLeave(el, done) {
    const to = router.currentRoute.value.path
    const isIndex = el.hasAttribute('data-index-page')
    const toProject = to.startsWith('/projects/')
    if ((isIndex && toProject) || el.hasAttribute('data-scrolled-out')) {
      if (!isIndex) curtainOn.value = false
      done()
      return
    }
    const finish = () => {
      if (el.classList.contains('project-overlay')) curtainOn.value = false
      flowLayout.value = isFlowRoute(to)
      done()
      nextTick(afterPageSwap)
    }
    // The project overlay slides out (--overlay-ms), which can take longer than
    // the page fade. Wait for its own transition to end, or it's removed
    // mid-slide. No transition (reduced motion): finish now.
    if (el.classList.contains('project-overlay')) {
      const ms = transitionMs(el)
      if (!ms) return finish()
      let finished = false
      const end = () => {
        if (finished) return
        finished = true
        el.removeEventListener('transitionend', onEnd)
        clearTimeout(fallback)
        finish()
      }
      const onEnd = (event) => {
        if (event.target === el && event.propertyName === 'transform') end()
      }
      el.addEventListener('transitionend', onEnd)
      const fallback = setTimeout(end, ms + 100)
      return
    }
    setTimeout(finish, PAGE_FADE_MS)
  },
}

// Share previews: crawlers need an absolute image URL, so it's built from
// the host serving the page (smtrnr.com or resume.smtrnr.com).
const DESCRIPTION = 'Design Director & Developer'
const ogImage = `${useRequestURL().origin}/og-image.png`
useSeoMeta({
  description: DESCRIPTION,
  ogType: 'website',
  ogSiteName: 'Sam Turner',
  ogTitle: 'Sam Turner',
  ogDescription: DESCRIPTION,
  ogImage,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'A hand-drawn smiling face on yellow',
  twitterCard: 'summary_large_image',
  twitterTitle: 'Sam Turner',
  twitterDescription: DESCRIPTION,
  twitterImage: ogImage,
})

useHead({
  title: 'Sam Turner',
  meta: [
    // Light only: no dark mode, and browsers shouldn't darken anything.
    { name: 'color-scheme', content: 'light only' },
  ],
  // Without JavaScript nothing triggers v-reveal, so show it all as is.
  noscript: [
    {
      innerHTML:
        '<style>[data-reveal] > * { animation: none !important; } .media-image { opacity: 1 !important; }</style>',
    },
  ],
})
</script>

<template>
  <!-- smtrnr.com shows only the home's header row; the résumé subdomain and
       previews get the full site (see shared/utils/siteMode.js). -->
  <div v-if="siteMode.holding">
    <HomeResume holding />
  </div>

  <div v-else>
    <Header />

    <!-- The home is mounted at the layout level so it persists across every
         route. It sits in normal flow (document scroll), stays visible under
         the project overlay, and fades out for other pages. HomeProjectIndex
         (the earlier grid / carousel home) is kept but not rendered. -->
    <HomeResume />

    <!-- Dim over the home while a project is open (above the home, under
         the page stage). The outer layer fades on open/close; the inner one
         follows the scroll-out with no transition. -->
    <div class="overlay-curtain" :class="{ 'is-on': curtainOn }" aria-hidden="true">
      <div class="overlay-curtain-fill" :style="{ opacity: curtainReveal }" />
    </div>

    <!-- NuxtPage hosts the active page (projects, info, artifacts). The stage
         is a fixed overlay for project pages. Flow pages (info) sit in
         document flow and scroll the window. -->
    <main
      class="page page-stage"
      :class="{ 'is-empty': route.path === '/', 'is-flow': flowLayout }"
    >
      <NuxtPage :transition="pageTransition" :page-key="(route) => route.path" />
    </main>

    <Footer />

    <NuxtRouteAnnouncer />
  </div>
</template>

<style></style>
