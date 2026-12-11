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

const MEDIA_ASSET = 'url, playbackId, data{aspect_ratio}, metadata{dimensions}'

const query = groq`{
  "project": *[_type == "project" && slug.current == $slug][0]{
    _id,
    title,
    subtitle,
    slug,
    year,
    client,
    description,
    tags,
    heroImage{asset->{${MEDIA_ASSET}}},
    heroVideo{asset->{${MEDIA_ASSET}}},
    assets[]{
      _key,
      _type,
      caption,
      width,
      asset->{${MEDIA_ASSET}},
      _type == "videoBlock" => {"asset": video.asset->{${MEDIA_ASSET}}},
      _type == "mediaRow" => {items[]{_key, _type, caption, asset->{${MEDIA_ASSET}}}},
      _type == "textBlock" => {text}
    }
  }
}`

const { data, pending, error } = await useSanityQuery(query, { slug }, { perspective: 'published' })

const project = computed(() => data.value?.project)

// Hero video first, then hero image (no fallback to the first asset, which
// would show twice).
const hero = computed(() =>
  [project.value?.heroVideo, project.value?.heroImage]
    .map(toMedia)
    .find((media) => media.url || media.playbackId)
)

// The gallery, without a first item that repeats the hero (often the hero is
// also the first asset).
const galleryBlocks = computed(() => {
  const blocks = project.value?.assets || []
  const first = blocks[0] && toMedia(blocks[0])
  const repeatsHero =
    first && hero.value &&
    ((first.url && first.url === hero.value.url) ||
      (first.playbackId && first.playbackId === hero.value.playbackId))
  return repeatsHero ? blocks.slice(1) : blocks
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

      <article v-else-if="project" class="mx-auto max-w-[65.5rem] px-5 pt-40">
        <header class="mx-auto max-w-[43rem] text-center">
          <h1 class="project-display">{{ project.title }}</h1>
          <p v-if="project.subtitle || project.year" class="project-display text-white/45">
            {{ project.subtitle || project.year }}
          </p>
        </header>

        <ul v-if="project.tags?.length" class="mt-24 flex flex-wrap justify-center gap-2">
          <li v-for="tag in project.tags" :key="tag" class="rounded-full bg-white/10 px-4 py-2 text-sm leading-none">
            {{ tag }}
          </li>
        </ul>

        <figure v-if="hero" class="mt-8">
          <ProjectMedia :media="hero" :alt="project.title" />
        </figure>

        <p v-if="project.description" class="project-prose mx-auto max-w-[43rem] py-16">
          {{ project.description }}
        </p>

        <ProjectGallery :blocks="galleryBlocks" :title="project.title" :class="{ 'mt-8': !project.description }" />
      </article>
    </div>
    <div class="h-screen" aria-hidden="true" />
  </div>
</template>

<style scoped></style>
