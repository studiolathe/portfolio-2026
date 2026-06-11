// Tracks the scroll position of the page stage (`<main class="page page-stage">`
// in app.vue). Project pages scroll inside that fixed element, not the window,
// so window-based scroll utilities don't apply here.
export function useStageScroll() {
  const scrollTop = ref(0)
  let el = null

  const onScroll = () => {
    scrollTop.value = el ? el.scrollTop : 0
  }

  onMounted(() => {
    el = document.querySelector('.page-stage')
    if (el) {
      scrollTop.value = el.scrollTop
      el.addEventListener('scroll', onScroll, { passive: true })
    }
  })

  onBeforeUnmount(() => {
    el?.removeEventListener('scroll', onScroll)
  })

  function reset() {
    if (el) el.scrollTop = 0
    scrollTop.value = 0
  }

  return { scrollTop, reset }
}
