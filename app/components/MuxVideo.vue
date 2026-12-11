<script setup lang="js">
// Silent, looping Mux video for project media. The aspect ratio (from the
// Mux asset, e.g. "16:9") reserves the video's space before it loads, so
// layouts that measure their tiles (the home masonry grid) don't shift.
const props = defineProps({
  playbackId: { type: String, required: true },
  aspectRatio: { type: String, default: '' },
})

const poster = computed(() => `https://image.mux.com/${props.playbackId}/thumbnail.webp?time=0`)
const style = computed(() =>
  props.aspectRatio ? { aspectRatio: props.aspectRatio.replace(':', ' / ') } : undefined
)
</script>

<template>
  <mux-video
    :playback-id="playbackId"
    :poster="poster"
    :style="style"
    class="block h-auto w-full"
    muted
    playsinline
    autoplay
    loop
  />
</template>
