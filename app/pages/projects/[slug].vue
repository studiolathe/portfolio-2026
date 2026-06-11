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
    heroImage{
      asset->{url, metadata{dimensions}}
    },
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

    // Feed the pinned overlay. Runs during SSR setup too, so the image is in
    // the Pinia payload on deep link and the overlay server-renders without
    // a flash. Deliberately NOT cleared on unmount: it must survive the
    // leave transition back home.
    if (next) {
      const heroUrl = next.heroImage?.asset?.url
      projectStore.setActiveImage(
        heroUrl
          ? {
              url: heroUrl,
              width: next.heroImage.asset.metadata?.dimensions?.width,
              height: next.heroImage.asset.metadata?.dimensions?.height,
              alt: next.title || 'Project',
              slug: next.slug?.current || '',
            }
          : null
      )
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  projectStore.clearCurrentProject()
})
</script>

<template>
  <div class="project-page relative min-h-screen w-screen bg-white pb-24">
    <!-- This comment must live inside the root div: a sibling comment makes
         the page multi-root, which breaks the page transition.
         The page is sized to the full viewport (see .page-stage) so content
         can be centered over the whole screen. The persistent
         <HomeProjectIndex/> sits behind during the slide and is covered once
         the page is in place. -->
    <div v-if="pending" class="mx-auto max-w-3xl px-8 pt-8 text-sm">Loading project…</div>
    <div v-else-if="error" class="mx-auto max-w-3xl px-8 pt-8 text-sm">Unable to load project.</div>

    <div v-else-if="project" class="mx-auto max-w-3xl px-8 pt-8">
      <p v-if="project.year" class="body-1 mb-4 text-sm text-black/55">{{ project.year }}</p>
      <h1 class="body-1 mb-12 py-36 text-center text-2xl leading-tight">{{ project.title }}</h1>
      <p v-if="project.description" class="body-1 text-sm leading-[1.45]">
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
</template>

<style scoped></style>
