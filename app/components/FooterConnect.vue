<script setup lang="js">
// The footer's social links, behind one square "•••" button. Clicking it
// slides three square icon links out to its left (nearest first) and turns
// the dots into ×. Escape or a click elsewhere closes it.
import { Ellipsis, Instagram, Mail, X } from 'lucide-vue-next'

const links = [
  { label: 'Email', href: 'mailto:sam@studiolathe.com', icon: Mail },
  // Lucide only has the old bird, so X is drawn inline in the template.
  { label: 'X (Twitter)', href: 'https://x.com/studiolathe', icon: null },
  { label: 'Instagram', href: 'https://www.instagram.com/studiolathe/', icon: Instagram },
]
const external = (href) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})

const open = ref(false)
const root = ref(null)
const trigger = ref(null)
const sound = useUiSound()

// Every open and close plays a soft tap, however it happens.
function setOpen(value) {
  if (open.value === value) return
  open.value = value
  value ? sound.toggleOpen() : sound.toggleClose()
}

function onKey(event) {
  if (event.key === 'Escape' && open.value) {
    setOpen(false)
    trigger.value?.focus()
  }
}
function onPointerDown(event) {
  if (open.value && !root.value?.contains(event.target)) setOpen(false)
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointerdown', onPointerDown)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('pointerdown', onPointerDown)
})
</script>

<template>
  <div ref="root" class="connect" :class="{ 'is-open': open }">
    <div class="relative">
      <ul id="footer-connect-links" class="connect-links" :inert="!open">
        <li v-for="(link, i) in links" :key="link.label" :style="{ '--i': links.length - 1 - i }">
          <a
            :href="link.href"
            :aria-label="link.label"
            :title="link.label"
            class="connect-square"
            v-bind="external(link.href)"
          >
            <AppIcon v-if="link.icon" :icon="link.icon" />
            <svg v-else viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
              <path
                fill="currentColor"
                d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
              />
            </svg>
          </a>
        </li>
      </ul>
      <button
        ref="trigger"
        type="button"
        class="connect-square connect-trigger"
        :aria-label="open ? 'Close links' : 'Connect'"
        :aria-expanded="open"
        aria-controls="footer-connect-links"
        @click="setOpen(!open)"
      >
        <span class="connect-glyph" :class="{ 'is-shown': !open }"
          ><AppIcon :icon="Ellipsis"
        /></span>
        <span class="connect-glyph" :class="{ 'is-shown': open }"><AppIcon :icon="X" /></span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.connect {
  display: flex;
  justify-content: flex-end;
}

/* The site's grey 28px square button. */
.connect-square {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 6px;
  background: rgb(0 0 0 / 0.05);
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 150ms ease,
    scale 150ms var(--ease-out-quint);
}

.connect-square:active {
  scale: 0.96;
}

@media (hover: hover) and (pointer: fine) {
  .connect-square:hover {
    background-color: rgb(0 0 0 / 0.09);
  }
}

/* ••• and × share the button and crossfade with a little blur. */
.connect-trigger {
  display: grid;
  place-items: center;
}

.connect-glyph {
  grid-area: 1 / 1;
  display: flex;
  opacity: 0;
  filter: blur(2px);
  scale: 0.8;
  transition:
    opacity 150ms ease,
    filter 150ms ease,
    scale 200ms var(--ease-out-quint);
}

.connect-glyph.is-shown {
  opacity: 1;
  filter: none;
  scale: 1;
}

/* The links sit in a row to the button's left, centred on it. */
.connect-links {
  position: absolute;
  right: 100%;
  top: 50%;
  display: flex;
  gap: 0.25rem;
  padding-right: 0.25rem;
  translate: 0 -50%;
  pointer-events: none;
}

.is-open .connect-links {
  pointer-events: auto;
}

.connect-links li {
  opacity: 0;
  translate: 6px 0;
  scale: 0.96;
  transition:
    opacity 120ms ease,
    translate 180ms var(--ease-out-quint),
    scale 180ms var(--ease-out-quint);
}

.is-open .connect-links li {
  opacity: 1;
  translate: 0 0;
  scale: 1;
  transition-duration: 180ms, 260ms, 260ms;
  transition-delay: calc(var(--i) * 40ms);
}

@media (prefers-reduced-motion: reduce) {
  .connect-glyph,
  .connect-links li {
    translate: none !important;
    scale: none !important;
  }
}
</style>
