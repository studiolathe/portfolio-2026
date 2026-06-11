<script setup lang="js">
import { useProjectStore } from '~/stores/project'

// Pinned active-project image. Mounted in app.vue as a sibling of the page
// stage — outside the translated home-root and the transitioning NuxtPage —
// so `position: fixed` actually means the viewport, on refresh, deep link
// and mid-transition alike.
//
// Pinned spot: top 32px / left 32px at 144x144, matching TARGET_TOP_PX and
// the px-8 page padding in HomeProjectIndex.
//
// FLIP handoff: on a home click this element flies from the clicked row's
// image rect to the pinned spot (Y rides the 600ms list move, X rides the
// 1600ms home slide); on back-nav it flies in reverse and only then reveals
// the row image. Two nested wrappers keep the X and Y animations on separate
// elements so they compose with the scroll-scale on the <img> itself.
const route = useRoute()
const projectStore = useProjectStore()

const outerEl = ref(null)
const innerEl = ref(null)

const image = computed(() => projectStore.activeImage)
const isProjectRoute = computed(() => route.path.startsWith('/projects/'))

// Keeps the overlay rendered while a flight is in progress even though the
// route has already changed (reverse flight happens on '/').
const inFlight = ref(false)
const visible = computed(() => Boolean(image.value && (isProjectRoute.value || inFlight.value)))

const PINNED_PX = 32
const FLIP_EASE = 'cubic-bezier(0.86, 0, 0.07, 1)' // = var(--ease-portfolio)
const Y_MS = 600 // matches the list translateY duration
const X_MS = 1600 // matches the home-root translateX duration

// Set after mount so SSR and first client render agree on the style attr.
const reducedMotion = ref(false)
onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
})

let activeAnimations = []
let flightId = 0

function cancelFlight() {
  activeAnimations.forEach((anim) => anim.cancel())
  activeAnimations = []
}

// Animation.finished promises only resolve on a rendering opportunity, which
// never comes while the tab is hidden — so completion is also detected by
// polling playState on a timer (timers keep ticking, just throttled, when
// hidden). 'idle' covers animations cancelled by a superseding flight.
function waitForFlight(anims, expectedMs) {
  const settled = () =>
    anims.every((anim) => anim.playState === 'finished' || anim.playState === 'idle')
  return Promise.race([
    Promise.allSettled(anims.map((anim) => anim.finished)),
    new Promise((resolve) => {
      const tick = () => (settled() ? resolve() : setTimeout(tick, 200))
      setTimeout(tick, expectedMs + 100)
    }),
  ])
}

// Flies the overlay between the pinned spot and a row offset (dx/dy are the
// row rect relative to the pinned spot). Resolves true if this flight ran to
// completion without being superseded by a newer one.
async function fly({ dx, dy, reverse }) {
  const id = ++flightId
  cancelFlight()
  inFlight.value = true
  await nextTick()
  if (id !== flightId || !outerEl.value || !innerEl.value) return false

  const yFrames = [{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }]
  const xFrames = [{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }]
  if (reverse) {
    yFrames.reverse()
    xFrames.reverse()
  }

  // Forward mirrors the old row choreography: Y with the list (600ms), X with
  // the home slide (1600ms @ 600ms delay, held by fill:both). Back-nav starts
  // both at t=0, matching the returning row whose Y settles at 600ms and X at
  // 1600ms.
  const yAnim = innerEl.value.animate(yFrames, {
    duration: Y_MS,
    easing: FLIP_EASE,
    fill: 'both',
  })
  const xAnim = outerEl.value.animate(xFrames, {
    duration: X_MS,
    delay: reverse ? 0 : Y_MS,
    easing: FLIP_EASE,
    fill: 'both',
  })
  activeAnimations = [yAnim, xAnim]

  await waitForFlight([yAnim, xAnim], (reverse ? 0 : Y_MS) + X_MS)
  return id === flightId
}

function readTranslate(selector) {
  const el = document.querySelector(selector)
  if (!el) return { x: 0, y: 0 }
  const transform = getComputedStyle(el).transform
  if (!transform || transform === 'none') return { x: 0, y: 0 }
  const matrix = new DOMMatrixReadOnly(transform)
  return { x: matrix.m41, y: matrix.m42 }
}

// Forward flight: HomeProjectIndex captured the clicked row's image rect and
// hid the row image in the same frame; we take over at that exact rect.
watch(
  () => projectStore.flipFromRect,
  async (rect) => {
    if (!rect || !import.meta.client) return
    projectStore.setFlipFromRect(null) // consume once
    if (reducedMotion.value) return // overlay simply appears pinned

    const done = await fly({
      dx: rect.left - PINNED_PX,
      dy: rect.top - PINNED_PX,
      reverse: false,
    })
    if (done) {
      inFlight.value = false
      cancelFlight() // both axes ended at identity; drop the fills
    }
  }
)

// Reverse flight: back to '/', fly from the pinned spot onto the row image's
// natural rect, then reveal the row image. Measured in a pre-flush watcher,
// so rect and the home/list transforms are still their pre-navigation values
// and natural position = rect - current translates.
watch(
  () => route.path,
  async (to, from) => {
    if (!import.meta.client || !from?.startsWith('/projects/')) return

    if (to !== '/') {
      // Sideways to /info or /artifacts: the overlay just disappears
      // (HomeProjectIndex reveals the row image immediately).
      return
    }

    const slug = image.value?.slug || projectStore.hiddenRowSlug
    const imgBox = slug
      ? document.querySelector(`[data-project-item][data-slug="${slug}"] [data-row-image]`)
      : null

    if (!imgBox || reducedMotion.value) {
      projectStore.setHiddenRowSlug('')
      return
    }

    const rect = imgBox.getBoundingClientRect()
    const home = readTranslate('.home-root')
    const list = readTranslate('.project-list')

    const done = await fly({
      dx: rect.left - home.x - PINNED_PX,
      dy: rect.top - list.y - PINNED_PX,
      reverse: true,
    })
    if (done) {
      projectStore.setHiddenRowSlug('')
      inFlight.value = false
      await nextTick() // let v-show hide the overlay before dropping the fill
      cancelFlight()
    }
  }
)

// Scroll-scale: past 200px of project-page scroll the image eases down to
// 0.8 from its top-left corner; back above the threshold it returns to 1.
const SCALE_SCROLL_THRESHOLD_PX = 200
const { scrollTop } = useStageScroll()
const scaled = computed(() => isProjectRoute.value && scrollTop.value > SCALE_SCROLL_THRESHOLD_PX)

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
