<script setup lang="js">
// Types `text` out one character at a time on mount (or, with `active`,
// once it turns true). Newlines in `text` are
// kept as line breaks. The full text is laid out invisibly underneath so the
// element holds its final size while typing, and nothing around it shifts.
const props = defineProps({
  text: { type: String, required: true },
  tag: { type: String, default: 'p' },
  interval: { type: Number, default: 42 },
  // False holds the text back (its space still reserved) until it's true.
  active: { type: Boolean, default: true },
  // 'bottom' starts typing on the last line's baseline and pushes earlier
  // lines up as new ones begin, like a terminal.
  anchor: { type: String, default: 'top' },
})

const typed = ref('')
let timer = null

function start() {
  if (timer) return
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
}

onMounted(() => {
  if (props.active) start()
})
watch(
  () => props.active,
  (active) => {
    if (active) start()
  }
)

onBeforeUnmount(() => window.clearInterval(timer))
</script>

<template>
  <component :is="tag" class="relative whitespace-pre-line">
    <span class="sr-only">{{ text }}</span>
    <span class="invisible" aria-hidden="true">{{ text }}</span>
    <span
      class="absolute inset-x-0"
      :class="anchor === 'bottom' ? 'bottom-0' : 'top-0'"
      aria-hidden="true"
      >{{ typed }}</span
    >
  </component>
</template>
