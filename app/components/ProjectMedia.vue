<script setup lang="js">
// One piece of project media (from toMedia) with its caption.
defineProps({
  media: { type: Object, required: true },
  alt: { type: String, default: '' },
})
</script>

<template>
  <MuxVideo v-if="media.playbackId" :playback-id="media.playbackId" :aspect-ratio="media.aspectRatio" />
  <img
    v-else
    :src="media.url"
    :alt="media.caption || alt"
    :width="media.width"
    :height="media.height"
    class="block h-auto w-full"
    loading="lazy"
  />
  <figcaption v-if="media.caption" class="mt-3 text-sm text-white/55">{{ media.caption }}</figcaption>
</template>
