<script setup lang="js">
import { ArrowUpRight } from 'lucide-vue-next'
import { useProjectStore } from '~/stores/project'

// A project as a story card: its hero, with the title and subtitle below.
// On hover a full-bleed tint fades in. Links to the project, which opens as the
// overlay above the home.
//
// Hover scrub: the card splits into equal left-to-right zones, one per hover
// asset (the project's "Card hover media", else its first 10 gallery assets).
// The pointer's zone picks the asset; bars along the bottom show which. The
// swap is instant, because scrubbing changes it constantly. Leaving the card
// returns to the hero.
//
// Cursor: with a mouse, the pointer becomes a round pill with the open arrow (as on touch) that follows it
// across the media (moved by transform, outside Vue's render loop).
//
// Bars: the bar area splits into 10 equal columns and each bar takes one,
// from the left, so bars are the same width on every card.
//
// Title and subtitle sit below the media, outside it.
//
// Touch screens (no hover): tap the right of the image for the next one, the
// left third to go back, starting from the hero. Bars always show. The image
// no longer opens the project; the title row below does, with an arrow
// button under the text.
const props = defineProps({
  project: { type: Object, required: true },
  // The carousel's current card (nearest the left edge): its open arrow
  // turns to point straight right.
  current: { type: Boolean, default: false },
})

// Also the bar area's column count, so a full set of bars fills its width.
const MAX_SEGMENTS = 10

const projectStore = useProjectStore()

// Projects without a case study ("Has case study" off in Sanity) show as a
// plain card: no link, no cursor pill. Unset counts as on.
const linked = computed(() => props.project.hasCaseStudy !== false)
const NuxtLink = resolveComponent('NuxtLink')

const hero = computed(() => projectHero(props.project))
const subtitle = computed(() => props.project.subtitle || props.project.client)

const segments = computed(() => {
  const picked = (props.project.cardMedia || []).map(toMedia).filter((m) => m.url || m.playbackId)
  const media = picked.length ? picked : projectMedia(props.project)
  return media.slice(0, MAX_SEGMENTS)
})

// -1: showing the hero. Hover media mounts on first hover (or, on touch, as
// the card nears the screen), so cards nobody reaches never load it.
const active = ref(-1)
const primed = ref(false)

// Swaps are instant, like a carousel: the chosen slide shows at once and
// everything else, the hero included, is hidden. Preloading (below) is what
// keeps the next slide from arriving blank.
// Sanity images at a size that fits the card, not the full-resolution original.
// Card videos start 1s in, and their still comes from the same moment: some
// open on a blank or fading frame that reads as a flash when scrubbing.
const VIDEO_START = 1
const muxStill = (playbackId) =>
  `https://image.mux.com/${playbackId}/thumbnail.webp?time=${VIDEO_START}&width=1200`
const CARD_SIZES = '(min-width: 48rem) 60vw, 85vw'
const cursorShown = ref(false)
const cursorEl = ref(null)

// Set after mount, so the server render (and first paint) is the mouse card.
const touch = ref(false)
const frame = ref(0)
const pressed = ref(false)

const mediaKey = (m) => m?.playbackId || m?.url
const touchFrames = computed(() => {
  const seen = new Set()
  return [hero.value, ...segments.value]
    .filter((m) => {
      const key = mediaKey(m)
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, MAX_SEGMENTS)
})

// On touch, the next frame's video mounts early so it's buffered before the tap.
const upcoming = computed(() => {
  if (!touch.value || !primed.value) return -1
  const next = touchFrames.value[(frame.value + 1) % touchFrames.value.length]
  return next === hero.value ? -1 : segments.value.indexOf(next)
})

// Videos stay mounted once shown (no reload flash). Whenever one is swapped
// out it pauses and rewinds to VIDEO_START, the frame its still shows, so
// every time it comes back it plays from the start.
const seenVideos = reactive(new Set())
watch(active, (index) => {
  if (index >= 0 && segments.value[index]?.playbackId) seenVideos.add(index)
})

function syncPlayback() {
  mediaEl.value?.querySelectorAll('mux-video[data-segment]').forEach((video) => {
    if (Number(video.dataset.segment) === active.value) {
      video.play?.()?.catch?.(() => {})
      return
    }
    video.pause?.()
    if (video.currentTime !== VIDEO_START) video.currentTime = VIDEO_START
  })
}
watch([active, upcoming], () => nextTick(syncPlayback))

const bars = computed(() => (touch.value ? touchFrames.value : segments.value))
const activeBar = computed(() => (touch.value ? frame.value : active.value))

function onTap(event) {
  if (!touch.value) return
  const n = touchFrames.value.length
  if (n < 2) return
  const rect = event.currentTarget.getBoundingClientRect()
  const back = event.clientX - rect.left < rect.width / 3
  frame.value = back ? Math.max(frame.value - 1, 0) : (frame.value + 1) % n
  primed.value = true
  const media = touchFrames.value[frame.value]
  active.value = media === hero.value ? -1 : segments.value.indexOf(media)
}

// The pill follows the pointer but stays fully inside the card: near an edge
// it slides along it rather than being cut off. (Letting it cross the edge
// puts white-on-white text in the gaps between cards.)
//
// Smoothing: pointer events only set a target; a frame loop eases the pill
// toward it (frame-rate independent), so it glides at the display's refresh
// rate instead of jumping at the mouse's event rate. It snaps on first show
// and with reduced motion.
const CURSOR_INSET = 8
const CURSOR_FOLLOW = 22 // higher = tighter follow; ~22 settles in ~150ms

const cursorTarget = { x: 0, y: 0 }
const cursorPos = { x: 0, y: 0 }
let cursorFrame = 0
let lastFrameTime = 0
let reducedMotion = false

const mediaEl = ref(null)
let nearObserver

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  touch.value = window.matchMedia('(hover: none)').matches
})

// Start loading the card's other images (and its videos' still frames) as it
// comes near the screen, so the first hover or tap shows them at once rather
// than the empty card. (Waits for the project's media, which can arrive
// after mount.)
watch(
  () => bars.value.length > 1 && !primed.value && mediaEl.value,
  (shouldWatch) => {
    nearObserver?.disconnect()
    if (!shouldWatch) return
    nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) primed.value = true
      },
      { rootMargin: '50% 100%' }
    )
    nearObserver.observe(mediaEl.value)
  }
)
onBeforeUnmount(() => {
  cancelAnimationFrame(cursorFrame)
  nearObserver?.disconnect()
})

function writeCursor() {
  if (cursorEl.value) cursorEl.value.style.translate = `${cursorPos.x}px ${cursorPos.y}px`
}

function stepCursor(now) {
  const dt = Math.min((now - lastFrameTime) / 1000, 0.05)
  lastFrameTime = now
  const k = 1 - Math.exp(-CURSOR_FOLLOW * dt)
  cursorPos.x += (cursorTarget.x - cursorPos.x) * k
  cursorPos.y += (cursorTarget.y - cursorPos.y) * k
  const settled =
    Math.abs(cursorTarget.x - cursorPos.x) < 0.1 && Math.abs(cursorTarget.y - cursorPos.y) < 0.1
  if (settled) {
    cursorPos.x = cursorTarget.x
    cursorPos.y = cursorTarget.y
  }
  writeCursor()
  cursorFrame = settled ? 0 : requestAnimationFrame(stepCursor)
}

function placeCursor(event, rect) {
  const pill = cursorEl.value?.firstElementChild
  if (!pill) return
  const halfW = pill.offsetWidth / 2 + CURSOR_INSET
  const halfH = pill.offsetHeight / 2 + CURSOR_INSET
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max)
  cursorTarget.x = clamp(event.clientX - rect.left, halfW, rect.width - halfW)
  cursorTarget.y = clamp(event.clientY - rect.top, halfH, rect.height - halfH)

  // Hidden (first move in) or reduced motion: jump straight there.
  if (!cursorShown.value || reducedMotion) {
    cancelAnimationFrame(cursorFrame)
    cursorFrame = 0
    cursorPos.x = cursorTarget.x
    cursorPos.y = cursorTarget.y
    writeCursor()
    return
  }
  if (!cursorFrame) {
    lastFrameTime = performance.now()
    cursorFrame = requestAnimationFrame(stepCursor)
  }
}

function onPointerMove(event) {
  if (event.pointerType !== 'mouse') return
  const rect = event.currentTarget.getBoundingClientRect()
  if (linked.value) {
    placeCursor(event, rect)
    if (!cursorShown.value) cursorShown.value = true
  }
  if (segments.value.length < 2) return
  if (!primed.value) primed.value = true
  const x = Math.min(Math.max(event.clientX - rect.left, 0), rect.width - 1)
  const zone = Math.floor((x / rect.width) * segments.value.length)
  if (zone !== active.value) active.value = zone
}

function onEnter(event) {
  // The pill appears on the first move over the media (onPointerMove).
  if (event.pointerType === 'mouse') primed.value = true
  projectStore.setPreviewProject(props.project)
}

// Pointer moved from the media down to the caption: drop the pill and scrub,
// but stay "hovering" the project.
function onMediaLeave() {
  if (touch.value) return
  active.value = -1
  cursorShown.value = false
}

function onLeave() {
  if (!touch.value) active.value = -1
  cursorShown.value = false
  projectStore.clearPreviewProject()
}
</script>

<template>
  <component
    :is="linked && !touch ? NuxtLink : 'div'"
    :to="linked && !touch ? `/projects/${project.slug?.current}` : undefined"
    class="story-card block"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
  >
    <!-- The media panel: the scrub and the cursor pill both live here, so
         zones and the pill's bounds are measured against it alone. -->
    <div
      ref="mediaEl"
      class="story-card-media relative aspect-square"
      :class="{
        'is-linked': linked,
        'is-touch': touch,
        'is-pressed': pressed && touchFrames.length > 1,
      }"
      @pointermove="onPointerMove"
      @pointerleave="onMediaLeave"
      @click="onTap"
      @pointerdown="pressed = touch"
      @pointerup="pressed = false"
      @pointercancel="pressed = false"
    >
      <!-- Everything visual is clipped to the card's rounded rect here. -->
      <div class="absolute inset-0 overflow-hidden rounded-[6px] bg-black/5">
        <div class="absolute inset-0">
          <div class="story-card-hero absolute inset-0" :class="{ 'is-hidden': active >= 0 }">
            <MuxVideo
              v-if="hero?.playbackId"
              :playback-id="hero.playbackId"
              class="story-card-fill"
            />
            <img
              v-else-if="hero?.url"
              :src="sanitySrc(hero.url)"
              :srcset="sanitySrcset(hero.url)"
              :sizes="CARD_SIZES"
              :alt="project.title"
              :width="hero.width"
              :height="hero.height"
              class="story-card-fill"
              loading="lazy"
            />
          </div>

          <!-- Hover media, stacked over the hero. Images stay mounted once primed
               so going back is instant; a video is mounted only while it's
               showing or (on touch) up next. -->
          <div v-if="primed" class="absolute inset-0" aria-hidden="true">
            <template v-for="(media, index) in segments" :key="index">
              <!-- A video's first frame, loaded with the images: shows the
                   instant it's chosen, under the video until that plays. -->
              <img
                v-if="media.playbackId"
                :src="muxStill(media.playbackId)"
                alt=""
                decoding="async"
                class="story-card-fill story-card-layer"
                :class="{ 'is-active': index === active }"
              />
              <MuxVideo
                v-if="
                  media.playbackId &&
                  (index === active || index === upcoming || seenVideos.has(index))
                "
                :playback-id="media.playbackId"
                :data-segment="index"
                :start-time="VIDEO_START"
                class="story-card-fill story-card-layer"
                :class="{ 'is-active': index === active }"
              />
              <img
                v-else-if="!media.playbackId && media.url"
                :src="sanitySrc(media.url)"
                :srcset="sanitySrcset(media.url)"
                :sizes="CARD_SIZES"
                alt=""
                decoding="async"
                class="story-card-fill story-card-layer"
                :class="{ 'is-active': index === active }"
              />
            </template>
          </div>
        </div>

        <div class="story-card-tint absolute inset-0 bg-black/5" aria-hidden="true" />

        <div
          v-if="bars.length > 1"
          class="story-card-bars absolute inset-x-[18px] bottom-[18px] flex gap-1"
          :class="{ 'is-visible': touch || active >= 0 }"
          aria-hidden="true"
        >
          <span
            v-for="(media, index) in bars"
            :key="index"
            class="story-card-bar h-[3px] w-[calc((100%-36px)/10)] flex-none rounded-full"
            :class="{ 'is-active': index === activeBar }"
          />
        </div>
      </div>

      <div
        v-if="linked"
        ref="cursorEl"
        class="story-card-cursor pointer-events-none absolute top-0 left-0"
        :class="{ 'is-visible': cursorShown }"
        aria-hidden="true"
      >
        <span class="flex size-9 items-center justify-center rounded-full bg-green-500">
          <AppIcon :icon="ArrowUpRight" />
        </span>
      </div>
    </div>

    <component
      :is="linked && touch ? NuxtLink : 'div'"
      :to="linked && touch ? `/projects/${project.slug?.current}` : undefined"
      class="story-card-caption mt-2 flex gap-4"
    >
      <div class="min-w-0 flex-1">
        <p>{{ project.title }}</p>
        <p v-if="subtitle" class="text-black/50 md:pr-20 md:text-balance">{{ subtitle }}</p>
        <span
          v-if="linked && touch"
          class="story-card-open mt-2 flex size-7 items-center justify-center rounded-[6px]"
          :class="{ 'is-current': current }"
        >
          <AppIcon :icon="ArrowUpRight" />
        </span>
      </div>
    </component>
  </component>
</template>

<style scoped>
/* Media covers the card whatever its own ratio (MuxVideo sets an inline
   aspect-ratio and h-auto, so both are overridden here). The video inside
   <mux-video> is in its shadow DOM; it reads its fit from these variables. */
.story-card-fill {
  --media-object-fit: cover;
  --media-object-position: 50% 50%;
  display: block;
  width: 100%;
  height: 100% !important;
  aspect-ratio: auto !important;
  object-fit: cover;
}

.story-card-layer {
  position: absolute;
  inset: 0;
  opacity: 0;
}

.story-card-hero.is-hidden {
  opacity: 0;
}

.story-card-layer.is-active {
  opacity: 1;
}

.story-card-bars {
  opacity: 0;
  transition: opacity 200ms ease;
}

.story-card-bars.is-visible {
  opacity: 1;
}

.story-card-bar {
  background: rgb(255 255 255 / 0.35);
}

/* Hide the system cursor only over a linked card's media, where the pill
   replaces it. */
@media (hover: hover) and (pointer: fine) {
  .story-card-media.is-linked {
    cursor: none;
  }
}

/* Hovering anywhere on the card (image or caption): the tint fades in. At
   rest the image shows untinted. */
.story-card-tint {
  opacity: 0;
  transition: opacity 200ms ease;
}

/* TEMP: hover dim switched off; restore this rule to bring it back.
@media (hover: hover) and (pointer: fine) {
  .story-card:hover .story-card-tint {
    opacity: 1;
  }
}
*/

/* Cursor pill. Appearing: the circle grows from 0.4 with a slight overshoot,
   then the icon pops in 60ms behind it, so it reads as two beats. Leaving:
   one quick shrink and fade, no overshoot. */
.story-card-cursor {
  will-change: translate;
}

.story-card-cursor > span {
  translate: -50% -50%;
  opacity: 0;
  scale: 0.4;
  transition:
    opacity 120ms ease,
    scale 150ms var(--ease-out-quint);
}

.story-card-cursor > span > svg {
  opacity: 0;
  scale: 0.5;
  transition:
    opacity 100ms ease,
    scale 150ms var(--ease-out-quint);
}

.story-card-cursor.is-visible > span {
  opacity: 1;
  scale: 1;
  transition:
    opacity 150ms ease,
    scale 400ms cubic-bezier(0.34, 1.4, 0.64, 1);
}

.story-card-cursor.is-visible > span > svg {
  opacity: 1;
  scale: 1;
  transition:
    opacity 150ms ease 60ms,
    scale 350ms cubic-bezier(0.34, 1.4, 0.64, 1) 60ms;
}

@media (prefers-reduced-motion: reduce) {
  .story-card-cursor > span,
  .story-card-cursor > span > svg {
    scale: 1;
  }
}

.story-card-bar.is-active {
  background: #fff;
}

/* Touch: tapping steps through the images. Each tap cuts instantly (the
   layers have no transition) and tints briefly as press feedback. */
.story-card-media.is-touch {
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.story-card-media.is-pressed .story-card-tint {
  opacity: 1;
  transition-duration: 0ms;
}

.story-card-caption {
  -webkit-tap-highlight-color: transparent;
}

.story-card-open {
  background: rgb(0 0 0 / 0.05);
  transition: scale 150ms var(--ease-out-quint);
}

.story-card-open > svg {
  transition: rotate 250ms var(--ease-out-quint);
}

.story-card-open.is-current > svg {
  rotate: 45deg;
}

@media (prefers-reduced-motion: reduce) {
  .story-card-open > svg {
    transition: none;
  }
}

.story-card-caption:active .story-card-open {
  scale: 0.96;
}
</style>
