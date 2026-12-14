<script setup lang="js">
import { Link } from 'lucide-vue-next'
import { useProjectStore } from '~/stores/project'

definePageMeta({
  keepalive: false,
  // Projects with "Has case study" off have no page: their cards don't link,
  // and any visit (old link, typed URL) goes to the home instead. Checked
  // before the page opens, so the overlay never starts. The list of those
  // slugs is fetched once and shared from the server render to the client.
  middleware: async (to) => {
    const hiddenSlugs = useState('noCaseStudySlugs', () => null)
    if (!hiddenSlugs.value) {
      try {
        hiddenSlugs.value = await useSanity().fetch(
          '*[_type == "project" && hasCaseStudy == false].slug.current',
          {},
          { perspective: 'published' }
        )
      } catch {
        return
      }
    }
    if (hiddenSlugs.value.includes(to.params.slug)) {
      return navigateTo('/', { replace: true, redirectCode: 302 })
    }
  },
})

const route = useRoute()
const projectStore = useProjectStore()

// The page is keyed by route.path in app.vue, so each /projects/:slug change
// remounts this component — params can stay a plain object (useSanityQuery
// JSON-stringifies the params for its cache key and can't accept a Ref).
const slug = route.params.slug

const MEDIA_ASSET = 'url, playbackId, data{aspect_ratio}, metadata{dimensions}'

// "categories": the category titles for the pills, from the Categories list,
// else the old single category.
const query = groq`{
  "project": *[_type == "project" && slug.current == $slug][0]{
    _id,
    title,
    subtitle,
    slug,
    year,
    client,
    liveUrl,
    intro,
    description,
    "categories": coalesce(categories[]->title, [category->title])[defined(@)],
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
const hasIntro = computed(() => project.value?.intro?.length || project.value?.description)

// The live site's link text: its bare host, e.g. "sunday.ai".
const liveHost = computed(() => {
  try {
    return new URL(project.value?.liveUrl).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
})

// The page shows no hero (the home card already does); the gallery is the
// project's media, in order.
const galleryBlocks = computed(() => project.value?.assets || [])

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
    <div data-overlay-panel class="dark relative min-h-screen bg-[#232323] pb-[25vh] text-white">
      <!-- While loading the panel stays empty; the content's entrance plays
           once it lands (a loading line mid-slide reads as broken). -->
      <div v-if="pending" aria-busy="true" />
      <div v-else-if="error" class="mx-auto max-w-3xl px-8 pt-8 text-sm">
        Unable to load project.
      </div>

      <article v-else-if="project" class="mx-auto max-w-[65.5rem] px-5">
        <!-- Entrances (v-reveal) land as the panel finishes sliding up:
             title, then subtitle, description and categories in turn. -->
        <header
          v-reveal
          class="project-header mx-auto max-w-[43rem] pb-[20vh] text-center"
          style="--d: 200ms"
        >
          <h1 class="project-display">{{ project.title }}</h1>
          <p
            v-if="project.subtitle || project.year"
            class="project-display text-balance text-white/45"
          >
            {{ project.subtitle || project.year }}
          </p>
        </header>

        <!-- Description: rich text (one size, links), else the old plain text. -->
        <div
          v-if="hasIntro"
          v-reveal
          class="project-prose project-intro mx-auto max-w-[43rem]"
          style="--d: 320ms"
        >
          <SanityContent v-if="project.intro?.length" :value="project.intro" />
          <p v-else>{{ project.description }}</p>
        </div>

        <ul
          v-if="project.categories?.length"
          v-reveal
          style="--d: 400ms"
          class="mx-auto flex max-w-[43rem] flex-wrap justify-center gap-2"
          :class="{ 'mt-10': hasIntro }"
        >
          <li
            v-for="category in project.categories"
            :key="category"
            class="rounded-[6px] bg-white/10 px-4 py-2 text-sm leading-none"
          >
            {{ category }}
          </li>
        </ul>

        <ProjectGallery :blocks="galleryBlocks" :title="project.title" class="mt-10" />

        <!-- The live site closes the page, in the tags' grey treatment. -->
        <div v-if="liveHost" v-reveal class="mt-16 flex justify-center">
          <a
            :href="project.liveUrl"
            target="_blank"
            rel="noopener"
            class="project-live inline-flex items-center gap-2 rounded-[6px] bg-white/10 py-2 pr-3 pl-4 text-sm leading-none"
          >
            {{ liveHost }}
            <Link class="size-3.5" :stroke-width="2" aria-hidden="true" />
            <span class="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </article>
    </div>
    <div class="h-screen" aria-hidden="true" />
  </div>
</template>

<style scoped>
/* The fixed header (breadcrumb, Back) covers the top of the panel, so the
   title's top space counts from the header's bottom edge (2.8rem down),
   matching the 20vh below the subtitle. */
.project-header {
  padding-top: calc(20vh + 2.8rem);
}

.project-intro :deep(p + p) {
  margin-top: 1em;
}

.project-intro :deep(a) {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.15em;
  transition: opacity 150ms ease;
}

.project-live {
  transition:
    transform 160ms cubic-bezier(0.23, 1, 0.32, 1),
    background-color 150ms ease;
}

.project-live:active {
  transform: scale(0.97);
}

.project-live:focus-visible {
  outline: 2px solid white;
  outline-offset: 3px;
}

@media (hover: hover) and (pointer: fine) {
  .project-intro :deep(a:hover) {
    opacity: 0.6;
  }

  .project-live:hover {
    background-color: rgb(255 255 255 / 0.16);
  }
}
</style>
