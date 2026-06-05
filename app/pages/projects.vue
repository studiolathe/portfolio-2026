<script setup lang="js">
definePageMeta({
  pageTransition: false,
  keepalive: true,
})
</script>

<template>
  <div class="relative">
    <HomeProjectIndex />
    <NuxtPage :page-key="() => 'project-modal'" />
  </div>
</template>

<style scoped></style>
