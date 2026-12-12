<script setup lang="js">
// A haiku that types itself out each time it scrolls into view, a different
// one each time (never the same twice in a row). Its space is held from the
// start, so nothing around it moves while it types.
defineProps({
  tag: { type: String, default: 'p' },
})

// Picked in useState so the server-rendered and hydrated haiku match.
const index = useState('footer-haiku', () => Math.floor(Math.random() * HAIKUS.length))
const text = computed(() => HAIKUS[index.value].join('\n'))

// Each time it comes fully into view, it types again: run 1 types the first
// haiku; later runs move to another. As soon as it starts to leave the view,
// it fades out, so scrolling back down always finds a blank space that types
// a fresh one.
const run = ref(0)
const faded = ref(false)
const root = ref(null)
let observer
let shown = false

function nextHaiku() {
  if (HAIKUS.length < 2) return
  const step = 1 + Math.floor(Math.random() * (HAIKUS.length - 1))
  index.value = (index.value + step) % HAIKUS.length
}

onMounted(() => {
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.99) {
        if (shown) {
          shown = false
          faded.value = true
        }
        return
      }
      if (shown) return
      shown = true
      if (run.value > 0) nextHaiku()
      faded.value = false
      run.value++
    },
    { threshold: [0, 0.99, 1] }
  )
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="root">
    <!-- A stable wrapper to observe: the typed text remounts for each run. -->
    <TypedText
      :key="run"
      :tag="tag"
      :text="text"
      :active="run > 0"
      class="haiku-text"
      :class="{ 'is-faded': faded }"
      anchor="bottom"
    />
  </div>
</template>

<style scoped>
/* Leaving: a quick fade. Coming back needs none, as the text restarts
   empty and types in. */
.haiku-text.is-faded {
  opacity: 0;
  transition: opacity 120ms ease;
}
</style>
