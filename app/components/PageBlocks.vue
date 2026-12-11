<script setup lang="js">
// Renders a Sanity page-builder array (e.g. the Home page "content" field),
// one component per block type. Unknown types are skipped.
const props = defineProps({
  blocks: { type: Array, default: () => [] },
})

const components = {
  timeline: resolveComponent('TimelineBlock'),
}
</script>

<template>
  <template v-for="block in props.blocks" :key="block._key">
    <component :is="components[block._type]" v-if="components[block._type]" :block="block" />
  </template>
</template>
