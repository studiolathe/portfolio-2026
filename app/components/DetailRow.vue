<script setup lang="js">
// One row of the résumé layout on a four-column grid (the same columns and
// gap as the story cards below, so they line up): label 25%, date 25%,
// content 50% from the middle. Stacks into one column below md.
// - label + date: label, date, then content across the last two columns
// - label only: the label spans the first two columns
// - `wide`: the label takes one column, the content the other three
const props = defineProps({
  label: { type: String, default: '' },
  date: { type: String, default: '' },
  wide: { type: Boolean, default: false },
  // Extra classes for the label cell (e.g. spacing when the row stacks).
  labelClass: { type: [String, Array, Object], default: '' },
})
</script>

<template>
  <div class="grid grid-cols-1 gap-x-4 py-1.5 md:grid-cols-4">
    <div :class="[{ 'md:col-span-2': !props.date && !props.wide }, props.labelClass]">
      <slot name="label">{{ props.label }}</slot>
    </div>
    <div v-if="props.date" class="text-black/50 tabular-nums">{{ props.date }}</div>
    <div class="min-w-0" :class="props.wide ? 'md:col-span-3' : 'md:col-span-2'">
      <slot />
    </div>
  </div>
</template>
