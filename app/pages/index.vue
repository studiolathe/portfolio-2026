<script setup lang="js">
// The home UI is mounted persistently in app.vue (HomeProjectIndex). This
// page is intentionally empty so navigating between / and /projects/:slug
// only swaps the NuxtPage body.
definePageMeta({
  keepalive: true,
})
</script>

<template>
  <div aria-hidden="true" data-index-page />
</template>
