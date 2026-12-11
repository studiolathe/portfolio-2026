// v-reveal: an element's children rise into place the first time it scrolls
// into view (styles in tailwind.css, "Reveal"). The server renders the
// element already marked, so its text never flashes before the entrance;
// app.vue's <noscript> style shows everything when JavaScript is off.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('reveal', {
    getSSRProps: () => ({ 'data-reveal': '' }),
    mounted(el) {
      el.setAttribute('data-reveal', '')
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            el.setAttribute('data-in', '')
            observer.disconnect()
          }
        },
        { threshold: 0.1 }
      )
      observer.observe(el)
      el._revealObserver = observer
    },
    unmounted(el) {
      el._revealObserver?.disconnect()
    },
  })
})
