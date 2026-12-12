<script setup lang="js">
// One piece of project media (from toMedia) with its caption.
//
// The media sits in a frame that holds its exact size with a faint
// placeholder fill (like the home's story cards), and an image fades in once
// it has loaded rather than popping in. Images come from Sanity at a width
// to suit `sizes`, not the full-resolution original.
const props = defineProps({
  media: { type: Object, required: true },
  alt: { type: String, default: '' },
  // How wide the media renders, for the browser to pick an image width.
  sizes: { type: String, default: '(min-width: 65.5rem) 62.5rem, 100vw' },
})

const img = ref(null)
const loaded = ref(false)

// A cached image can finish before hydration, so its load event is missed.
onMounted(() => {
  if (img.value?.complete && img.value.naturalWidth) loaded.value = true
})

const widths = [640, 960, 1280, 1920, 2560]
const src = computed(() => sanitySrc(props.media.url, 1920))
const srcset = computed(() => sanitySrcset(props.media.url, widths))
</script>

<template>
  <div class="media-frame">
    <MuxVideo
      v-if="media.playbackId"
      :playback-id="media.playbackId"
      :aspect-ratio="media.aspectRatio"
    />
    <img
      v-else
      ref="img"
      :src="src"
      :srcset="srcset"
      :sizes="sizes"
      :alt="media.caption || alt"
      :width="media.width"
      :height="media.height"
      class="media-image block h-auto w-full"
      :class="{ 'is-loaded': loaded }"
      loading="lazy"
      decoding="async"
      @load="loaded = true"
      @error="loaded = true"
    />
  </div>
  <figcaption v-if="media.caption" class="mt-3 text-sm text-white/55">
    {{ media.caption }}
  </figcaption>
</template>

<style scoped>
.media-frame {
  overflow: hidden;
  border-radius: 6px;
  background: rgb(255 255 255 / 0.05);
}

/* Loading → loaded is a state change, not an entrance: a short ease. */
.media-image {
  opacity: 0;
  transition: opacity 300ms ease;
}

.media-image.is-loaded {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .media-image {
    transition: none;
  }
}
</style>
