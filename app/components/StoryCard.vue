<script setup lang="js">
import { useProjectStore } from '~/stores/project'

// A project as a story card: its hero, with the title and subtitle below.
// On hover the media scales up slightly and a full-bleed tint fades in. Links to the project, which opens as the
// overlay above the home.
//
// Hover scrub: the card splits into equal left-to-right zones, one per hover
// asset (the project's "Card hover media", else its first 4 gallery assets).
// The pointer's zone picks the asset; bars along the top show which. The
// swap is instant, because scrubbing changes it constantly. Leaving the card
// returns to the hero.
//
// Cursor: with a mouse, the pointer becomes a round "⤢" pill that follows it
// across the media (moved by transform, outside Vue's render loop).
//
// Title and subtitle sit below the media, outside it.
const props = defineProps({
  project: { type: Object, required: true },
})

const MAX_SEGMENTS = 4

const projectStore = useProjectStore()

const hero = computed(() => projectHero(props.project))
const subtitle = computed(() => props.project.subtitle || props.project.client)

const segments = computed(() => {
  const picked = (props.project.cardMedia || []).map(toMedia).filter((m) => m.url || m.playbackId)
  const media = picked.length ? picked : projectMedia(props.project)
  return media.slice(0, MAX_SEGMENTS)
})

// -1: showing the hero. Hover media mounts on first hover only, so cards
// that are never hovered never load it.
const active = ref(-1)
const primed = ref(false)
const cursorShown = ref(false)
const cursorEl = ref(null)

// The pill follows the pointer but stays fully inside the card: near an edge
// it slides along it rather than being cut off. (Letting it cross the edge
// puts white-on-white text in the gaps between cards.)
const CURSOR_INSET = 8

function placeCursor(event, rect) {
  const pill = cursorEl.value?.firstElementChild
  if (!pill) return
  const halfW = pill.offsetWidth / 2 + CURSOR_INSET
  const halfH = pill.offsetHeight / 2 + CURSOR_INSET
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max)
  const x = clamp(event.clientX - rect.left, halfW, rect.width - halfW)
  const y = clamp(event.clientY - rect.top, halfH, rect.height - halfH)
  cursorEl.value.style.translate = `${x}px ${y}px`
}

function onPointerMove(event) {
  if (event.pointerType !== 'mouse') return
  const rect = event.currentTarget.getBoundingClientRect()
  placeCursor(event, rect)
  cursorShown.value = true
  if (segments.value.length < 2) return
  primed.value = true
  const x = Math.min(Math.max(event.clientX - rect.left, 0), rect.width - 1)
  active.value = Math.floor((x / rect.width) * segments.value.length)
}

function onEnter(event) {
  // The pill appears on the first move over the media (onPointerMove).
  if (event.pointerType === 'mouse') primed.value = true
  projectStore.setPreviewProject(props.project)
}

// Pointer moved from the media down to the caption: drop the pill and scrub,
// but stay "hovering" the project.
function onMediaLeave() {
  active.value = -1
  cursorShown.value = false
}

function onLeave() {
  active.value = -1
  cursorShown.value = false
  projectStore.clearPreviewProject()
}
</script>

<template>
  <NuxtLink
    :to="`/projects/${project.slug?.current}`"
    class="story-card block"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
  >
    <!-- The media panel: the scrub and the cursor pill both live here, so
         zones and the pill's bounds are measured against it alone. -->
    <div
      class="story-card-media relative aspect-[4/5]"
      @pointermove="onPointerMove"
      @pointerleave="onMediaLeave"
    >
      <!-- Everything visual is clipped to the card's rounded rect here. -->
      <div class="absolute inset-0 overflow-hidden rounded-[6px] bg-black/5">
        <!-- Hero and hover media scale together on hover. -->
        <div class="story-card-zoom absolute inset-0">
          <div class="absolute inset-0">
            <MuxVideo
              v-if="hero?.playbackId"
              :playback-id="hero.playbackId"
              class="story-card-fill"
            />
            <img
              v-else-if="hero?.url"
              :src="hero.url"
              :alt="project.title"
              :width="hero.width"
              :height="hero.height"
              class="story-card-fill"
              loading="lazy"
            />
          </div>

          <!-- Hover media, stacked over the hero. Images stay mounted once primed
         so scrubbing back is instant; only the active video is mounted. -->
          <div v-if="primed" class="absolute inset-0" aria-hidden="true">
            <template v-for="(media, index) in segments" :key="index">
              <MuxVideo
                v-if="media.playbackId && index === active"
                :playback-id="media.playbackId"
                class="story-card-fill story-card-layer is-active"
              />
              <img
                v-else-if="media.url"
                :src="media.url"
                alt=""
                class="story-card-fill story-card-layer"
                :class="{ 'is-active': index === active }"
              />
            </template>
          </div>
        </div>

        <div class="story-card-tint absolute inset-0 bg-black/5" aria-hidden="true" />

        <div
          v-if="segments.length > 1"
          class="story-card-bars absolute inset-x-3 top-3 flex gap-1"
          :class="{ 'is-visible': active >= 0 }"
          aria-hidden="true"
        >
          <span
            v-for="(media, index) in segments"
            :key="index"
            class="story-card-bar h-px flex-1"
            :class="{ 'is-active': index === active }"
          />
        </div>
      </div>

      <div
        ref="cursorEl"
        class="story-card-cursor pointer-events-none absolute top-0 left-0"
        :class="{ 'is-visible': cursorShown }"
        aria-hidden="true"
      >
        <span
          class="flex size-9 items-center justify-center rounded-full bg-green-500 backdrop-blur-md"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            stroke-width="1.2"
          >
            <path d="M7 1h4v4M11 1 7 5M5 11H1V7M1 11l4-4" />
          </svg>
        </span>
      </div>
    </div>

    <div class="mt-2">
      <p>{{ project.title }}</p>
      <!-- <p v-if="subtitle" class="text-black/50">{{ subtitle }}</p> -->
    </div>
  </NuxtLink>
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

/* Hide the system cursor only over the media, where the pill replaces it. */
@media (hover: hover) and (pointer: fine) {
  .story-card-media {
    cursor: none;
  }
}

/* Hovering anywhere on the card (image or caption): the media eases up a
   touch and the tint fades in. At rest the image shows untinted. */
.story-card-zoom {
  transition: scale 300ms var(--ease-out-quint);
}

.story-card-tint {
  opacity: 0;
  transition: opacity 200ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .story-card:hover .story-card-zoom {
    scale: 1.03;
    transition-duration: 500ms;
  }

  .story-card:hover .story-card-tint {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .story-card:hover .story-card-zoom {
    scale: 1;
  }
}

/* Cursor pill. Appearing: the circle grows from 0.4 with a slight overshoot,
   then the icon pops in 60ms behind it, so it reads as two beats. Leaving:
   one quick shrink and fade, no overshoot. */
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
</style>
