<script setup lang="js">
// Types `text` out one character at a time on mount. Newlines in `text` are
// kept as line breaks. The full text is laid out invisibly underneath so the
// element holds its final size while typing, and nothing around it shifts.
const props = defineProps({
  text: { type: String, required: true },
  tag: { type: String, default: 'p' },
  interval: { type: Number, default: 42 },
})

const typed = ref('')
let timer = null

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    typed.value = props.text
    return
  }
  let index = 0
  timer = window.setInterval(() => {
    index += 1
    typed.value = props.text.slice(0, index)
    if (index >= props.text.length) window.clearInterval(timer)
  }, props.interval)
})

onBeforeUnmount(() => window.clearInterval(timer))
</script>

<template>
  <component :is="tag" class="relative whitespace-pre-line">
    <span class="sr-only">{{ text }}</span>
    <span class="invisible" aria-hidden="true">{{ text }}</span>
    <span class="absolute inset-0" aria-hidden="true">{{ typed }}</span>
  </component>
</template>
