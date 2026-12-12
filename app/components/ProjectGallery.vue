<script setup lang="js">
// A project's gallery, block by block. Each image, video or text block has a
// width (full, half or third) and blocks flow left to right on a 6-column
// grid, wrapping when a row is full; on mobile every block is full width.
// Older "Media row" blocks (2–3 items at one shared height) take a full row.
const props = defineProps({
  blocks: { type: Array, default: () => [] },
  title: { type: String, default: '' },
})

// Mux gives "16:9"; images give pixel dimensions. Rows size each item by its
// ratio so every item in the row comes out the same height, uncropped.
function ratioOf(media) {
  if (media.width && media.height) return media.width / media.height
  const [w, h] = String(media.aspectRatio || '')
    .split(':')
    .map(Number)
  return w && h ? w / h : 16 / 9
}

function toItem(raw, fallbackKey) {
  const media = toMedia(raw)
  if (!media.url && !media.playbackId) return null
  return {
    key: raw._key || fallbackKey,
    caption: raw.caption || '',
    ratio: ratioOf(media),
    ...media,
  }
}

const WIDTHS = ['full', 'half', 'third']

// Rendered widths, for picking image sizes: the article is at most 62.5rem
// of content; below md every block is full width.
const SIZES = {
  full: '(min-width: 65.5rem) 62.5rem, 100vw',
  half: '(min-width: 65.5rem) 31rem, (min-width: 48rem) 50vw, 100vw',
  third: '(min-width: 65.5rem) 20.5rem, (min-width: 48rem) 33vw, 100vw',
}
const ROW_SIZES = '(min-width: 65.5rem) 31rem, (min-width: 48rem) 50vw, 100vw'
const widthOf = (block) => (WIDTHS.includes(block.width) ? block.width : 'full')

const items = computed(() =>
  (props.blocks || [])
    .map((block, index) => {
      const key = block._key || `block-${index}`
      if (block._type === 'textBlock') {
        return block.text?.length
          ? { kind: 'text', key, width: widthOf(block), text: block.text }
          : null
      }
      if (block._type === 'mediaRow') {
        const media = (block.items || [])
          .map((item, i) => toItem(item, `${key}-${i}`))
          .filter(Boolean)
        if (media.length > 1) return { kind: 'row', key, width: 'full', media }
        return media.length ? { kind: 'media', key, width: 'full', media: media[0] } : null
      }
      const media = toItem(block, key)
      return media ? { kind: 'media', key, width: widthOf(block), media } : null
    })
    .filter(Boolean)
)
</script>

<template>
  <div class="project-gallery grid grid-cols-1 items-start gap-5 md:grid-cols-6">
    <template v-for="item in items" :key="item.key">
      <!-- Full-width text is a centred reading column with room around it;
           half/third text sits at the top of its column, beside the media. -->
      <div
        v-if="item.kind === 'text'"
        v-reveal
        class="project-prose"
        :class="[
          `block-${item.width}`,
          item.width === 'full' ? 'mx-auto w-full max-w-[43rem] py-[15vh]' : 'py-2 md:pr-6',
        ]"
      >
        <SanityContent :value="item.text" />
      </div>

      <div v-else-if="item.kind === 'row'" class="media-row block-full">
        <figure
          v-for="(media, index) in item.media"
          :key="media.key"
          v-reveal
          class="media-row-item"
          :style="{ '--ratio': media.ratio, '--d': `${index * 60}ms` }"
        >
          <ProjectMedia :media="media" :alt="title" :sizes="ROW_SIZES" />
        </figure>
      </div>

      <figure v-else v-reveal :class="`block-${item.width}`">
        <ProjectMedia :media="item.media" :alt="title" :sizes="SIZES[item.width]" />
      </figure>
    </template>
  </div>
</template>

<style scoped>
/* Every image and video in the gallery has the site's 6px corners, as on
   the home's story cards (ProjectMedia's frame clips them). */
.project-gallery figure :deep(mux-video) {
  display: block;
}

@media (min-width: 48rem) {
  .block-full {
    grid-column: span 6;
  }

  .block-half {
    grid-column: span 3;
  }

  .block-third {
    grid-column: span 2;
  }
}

/* Stacked on small screens; side by side from md, each item's flex-grow set
   to its aspect ratio so the row shares one height without cropping. */
.media-row {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

@media (min-width: 48rem) {
  .media-row {
    flex-direction: row;
    align-items: flex-start;
  }

  .media-row-item {
    flex: var(--ratio) 1 0;
    min-width: 0;
  }
}

.project-prose :deep(p + p) {
  margin-top: 1em;
}

.project-prose :deep(a) {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.15em;
  transition: opacity 150ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .project-prose :deep(a:hover) {
    opacity: 0.6;
  }
}
</style>
