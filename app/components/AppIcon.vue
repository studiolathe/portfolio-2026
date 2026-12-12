<script setup lang="js">
// Every icon on the site, at one size and stroke weight. Pass a Lucide
// component:
//   import { ArrowUp } from 'lucide-vue-next'
//   <AppIcon :icon="ArrowUp" />
// Change the size or weight here to change it everywhere.
defineProps({
  icon: { type: [Object, Function], required: true },
})

const ICON_SIZE = 14
const ICON_STROKE = 1.75
</script>

<template>
  <component
    :is="icon"
    :size="ICON_SIZE"
    :stroke-width="ICON_STROKE"
    class="app-icon shrink-0"
    aria-hidden="true"
  />
</template>
