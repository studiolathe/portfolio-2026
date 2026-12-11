<script setup lang="js">
// Timeline block (Sanity "timeline"): a dated list, year then a short
// rich-text description. Hovering an item that has media reveals it in a
// small card beside the cursor; several media items play in turn.
const props = defineProps({
  block: { type: Object, required: true },
})

const CARD_WIDTH_PX = 320
const CURSOR_OFFSET_PX = 24
const EDGE_PX = 16
const CYCLE_MS = 1200
// Matches the card's fade-out, so its media stays until it's invisible.
const FADE_OUT_MS = 220

const items = computed(() =>
  (props.block.items || []).map((item) => ({
    ...item,
    // The date is "YYYY-MM-DD"; read the year off the string so time zones
    // can't shift it.
    year: item.date?.slice(0, 4),
    media: (item.media || []).map(toMedia).filter((media) => media.url || media.playbackId),
  }))
)

const activeItem = ref(null)
const isVisible = ref(false)
const mediaIndex = ref(0)
const cardPosition = ref({ x: 0, y: 0 })
let cycleTimer = null
let clearTimer = null

const activeMedia = computed(() => activeItem.value?.media[mediaIndex.value] || null)

function show(item, event) {
  if (!item.media.length) return
  clearTimeout(clearTimer)
  activeItem.value = item
  isVisible.value = true
  mediaIndex.value = 0
  move(event)
  clearInterval(cycleTimer)
  if (item.media.length > 1) {
    cycleTimer = setInterval(() => {
      mediaIndex.value = (mediaIndex.value + 1) % item.media.length
    }, CYCLE_MS)
  }
}

function hide() {
  isVisible.value = false
  clearInterval(cycleTimer)
  clearTimeout(clearTimer)
  clearTimer = setTimeout(() => {
    activeItem.value = null
  }, FADE_OUT_MS)
}

// The card sits to the right of the cursor, flipping to the left near the
// right edge, and is clamped to stay on screen.
function move(event) {
  const width = Math.min(CARD_WIDTH_PX, window.innerWidth - EDGE_PX * 2)
  const ratio = activeMedia.value ? mediaRatio(activeMedia.value) : 4 / 3
  const height = width / ratio
  let x = event.clientX + CURSOR_OFFSET_PX
  if (x + width > window.innerWidth - EDGE_PX) x = event.clientX - CURSOR_OFFSET_PX - width
  const y = Math.min(
    Math.max(event.clientY - height / 2, EDGE_PX),
    window.innerHeight - height - EDGE_PX
  )
  cardPosition.value = { x: Math.max(x, EDGE_PX), y }
}

function mediaRatio(media) {
  if (media.aspectRatio) {
    const [w, h] = media.aspectRatio.split(':').map(Number)
    if (w && h) return w / h
  }
  return media.width && media.height ? media.width / media.height : 4 / 3
}

onBeforeUnmount(() => {
  clearInterval(cycleTimer)
  clearTimeout(clearTimer)
})
</script>

<template>
  <section class="grid grid-cols-12 gap-6 pb-24">
    <ol class="col-span-full text-sm md:col-span-6 md:col-start-4">
      <li
        v-for="item in items"
        :key="item._key"
        class="timeline-item flex gap-6 py-1.5"
        :class="{ 'has-media': item.media.length }"
        @mouseenter="show(item, $event)"
        @mousemove="isVisible && activeItem === item && move($event)"
        @mouseleave="hide"
      >
        <span class="w-10 shrink-0 tabular-nums">{{ item.year }}</span>
        <div class="timeline-description min-w-0 flex-1">
          <SanityContent :value="item.description" />
        </div>
      </li>
    </ol>

    <!-- The hover card. Fixed to the viewport and following the cursor; the
         media inside only mounts while it's showing (and through its fade
         out), so videos don't load until they're wanted. -->
    <div
      class="timeline-card"
      :class="{ 'is-visible': isVisible }"
      :style="{ transform: `translate(${cardPosition.x}px, ${cardPosition.y}px)` }"
      aria-hidden="true"
    >
      <div class="timeline-card-inner overflow-hidden bg-black/5">
        <template v-if="activeMedia">
          <MuxVideo
            v-if="activeMedia.playbackId"
            :key="activeMedia.playbackId"
            :playback-id="activeMedia.playbackId"
            :aspect-ratio="activeMedia.aspectRatio"
          />
          <img
            v-else
            :key="activeMedia.url"
            :src="activeMedia.url"
            :width="activeMedia.width"
            :height="activeMedia.height"
            alt=""
            class="block h-auto w-full"
          />
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Rich text inside a row reads as one line: no paragraph margins. Items
   with media get a dotted underline so it's clear they reveal something. */
.timeline-description :deep(p) {
  margin: 0;
}

.timeline-description :deep(a) {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.timeline-item.has-media {
  cursor: default;
}

.timeline-item.has-media .timeline-description {
  text-decoration: underline dotted;
  text-underline-offset: 3px;
  text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
}

/* Positioned by transform from the cursor; the inner element does the
   fade and lift so the two transforms don't fight. */
.timeline-card {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 50;
  width: min(320px, 100vw - 32px);
  pointer-events: none;
}

.timeline-card-inner {
  opacity: 0;
  transform: translateY(6px) scale(0.98);
  box-shadow: 0 8px 28px rgb(0 0 0 / 0.08);
  transition:
    opacity 180ms ease,
    transform 220ms var(--ease-portfolio);
}

.timeline-card.is-visible .timeline-card-inner {
  opacity: 1;
  transform: none;
}

/* Hover only means something with a mouse. */
@media (hover: none) {
  .timeline-card {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .timeline-card-inner {
    transform: none;
    transition: none;
  }
}
</style>
