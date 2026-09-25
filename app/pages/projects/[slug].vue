<script setup lang="js">
import { useProjectStore } from '~/stores/project'

definePageMeta({
  keepalive: false,
})

const route = useRoute()
const projectStore = useProjectStore()

// The page is keyed by route.path in app.vue, so each /projects/:slug change
// remounts this component — params can stay a plain object (useSanityQuery
// JSON-stringifies the params for its cache key and can't accept a Ref).
const slug = route.params.slug

const query = groq`{
  "project": *[_type == "project" && slug.current == $slug][0]{
    _id,
    title,
    slug,
    year,
    client,
    description,
    assets[]{
      _key,
      _type,
      caption,
      asset->{url, playbackId, data{playback_ids}, metadata{dimensions}}
    }
  }
}`

const { data, pending, error } = await useSanityQuery(query, { slug }, { perspective: 'published' })

const project = computed(() => data.value?.project)

function getPlaybackId(asset) {
  return asset?.asset?.playbackId || asset?.asset?.data?.playback_ids?.[0]?.id || ''
}

function getMuxVideoSrc(playbackId) {
  return `https://stream.mux.com/${playbackId}.m3u8`
}

function getMuxPosterSrc(playbackId) {
  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=0`
}

const mediaAssets = computed(() => {
  return (project.value?.assets || [])
    .map((asset, index) => {
      const playbackId = getPlaybackId(asset)
      const imageUrl = asset?.asset?.url
      const isVideo = asset?._type === 'video' || Boolean(playbackId)
      const dimensions = asset?.asset?.metadata?.dimensions

      if (isVideo && playbackId) {
        return {
          id: asset._key || `video-${index}`,
          type: 'video',
          src: getMuxVideoSrc(playbackId),
          poster: getMuxPosterSrc(playbackId),
          caption: asset.caption || '',
        }
      }

      if (imageUrl) {
        return {
          id: asset._key || `image-${index}`,
          type: 'image',
          src: imageUrl,
          caption: asset.caption || '',
          width: dimensions?.width,
          height: dimensions?.height,
        }
      }

      return null
    })
    .filter(Boolean)
})

watch(
  project,
  (next) => {
    if (next?.title) projectStore.setCurrentProject(next)
  },
  { immediate: true }
)

onUnmounted(() => {
  projectStore.clearCurrentProject()
})

const router = useRouter()

function onKeydown(event) {
  if (event.key === 'Escape') router.push('/')
}

// Scrolling past the end of the panel carries it up out of the top through
// the transparent spacer below it. Once it has fully left the viewport the
// index is already showing, so close without a leave animation.
const scrolledOut = ref(false)
let stage = null

function onStageScroll() {
  if (scrolledOut.value || !stage) return
  const maxScroll = stage.scrollHeight - stage.clientHeight
  if (maxScroll > 0 && stage.scrollTop >= maxScroll - 1) {
    scrolledOut.value = true
    router.push('/')
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  stage = document.querySelector('.page-stage')
  stage?.addEventListener('scroll', onStageScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  stage?.removeEventListener('scroll', onStageScroll)
})
</script>

<template>
  <div class="project-overlay w-screen" :data-scrolled-out="scrolledOut || undefined">
    <!-- This comment must live inside the root div: a sibling comment makes
         the page multi-root, which breaks the page transition.
         The page slides up over the persistent <HomeProjectIndex/> as a dark
         panel, followed by a viewport-tall transparent spacer that lets the
         panel scroll out of the top to reveal the index again. -->
    <div data-overlay-panel class="dark relative min-h-screen bg-[#232323] pb-24 text-white">
      <div v-if="pending" class="mx-auto max-w-3xl px-8 pt-8 text-sm">Loading project…</div>
      <div v-else-if="error" class="mx-auto max-w-3xl px-8 pt-8 text-sm">Unable to load project.</div>

      <div v-else-if="project" class="mx-auto max-w-3xl px-8 pt-8">
        <p v-if="project.year" class="body-1 mb-4 text-sm text-white/55">{{ project.year }}</p>
        <h1 class="body-1 mb-12 py-36 text-center text-2xl leading-tight">{{ project.title }}</h1>
        <p v-if="project.description" class="text-lg leading-[1.25]">
          {{ project.description }}
        </p>

        <div v-if="mediaAssets.length" class="mt-24 flex flex-col gap-16">
          <figure
            v-for="media in mediaAssets"
            :key="media.id"
            class="flex flex-col items-center gap-3"
          >
            <img
              v-if="media.type === 'image'"
              :src="media.src"
              :alt="media.caption || project.title"
              :width="media.width"
              :height="media.height"
              class="block h-auto w-full"
              loading="lazy"
            />
            <video
              v-else-if="media.type === 'video'"
              :src="media.src"
              :poster="media.poster"
              class="block h-auto w-full"
              muted
              playsinline
              autoplay
              loop
            />
            <figcaption v-if="media.caption" class="body-1 max-w-[44ch] text-center text-sm">
              {{ media.caption }}
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
    <div class="h-screen" aria-hidden="true" />
  </div>
</template>

<style scoped></style>
