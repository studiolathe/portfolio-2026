<script setup lang="js">
import { useProjectStore } from '~/stores/project'

definePageMeta({
  pageTransition: false,
})

const route = useRoute()
const projectStore = useProjectStore()
const modalOpen = ref(true)
const activeSlideIndex = ref(0)

const slug = computed(() => route.params.slug)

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
  },
  "projects": *[_type == "project" && defined(slug.current)] | order(year desc){
    _id,
    title,
    slug,
    year,
    client
  }
}`

const { data, pending, error } = await useSanityQuery(
  query,
  () => ({ slug: slug.value }),
  { perspective: 'published' }
)

const project = computed(() => data.value?.project)
const projects = computed(() => data.value?.projects || [])
const currentProjectIndex = computed(() =>
  projects.value.findIndex((item) => item?.slug?.current === project.value?.slug?.current)
)
const nextProject = computed(() => {
  if (projects.value.length <= 1 || currentProjectIndex.value < 0) return null

  return projects.value[(currentProjectIndex.value + 1) % projects.value.length]
})

function getPlaybackId(asset) {
  return asset?.asset?.playbackId || asset?.asset?.data?.playback_ids?.[0]?.id || ''
}

function getMuxVideoSrc(playbackId) {
  return `https://stream.mux.com/${playbackId}.m3u8`
}

function getMuxPosterSrc(playbackId) {
  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=0`
}

const mediaSlides = computed(() => {
  const assets = (project.value?.assets || [])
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
          title: project.value?.title || 'Project video',
        }
      }

      if (imageUrl) {
        return {
          id: asset._key || `image-${index}`,
          type: 'image',
          src: imageUrl,
          caption: asset.caption || '',
          title: project.value?.title || 'Project image',
          width: dimensions?.width,
          height: dimensions?.height,
        }
      }

      return null
    })
    .filter(Boolean)

  if (assets.length) return assets

  const heroImage = project.value?.heroImage?.asset
  if (!heroImage?.url) return []

  return [
    {
      id: 'hero-image',
      type: 'image',
      src: heroImage.url,
      caption: '',
      title: project.value?.title || 'Project image',
      width: heroImage.metadata?.dimensions?.width,
      height: heroImage.metadata?.dimensions?.height,
    },
  ]
})

const slides = computed(() => {
  if (!project.value) return []

  const items = [
    {
      id: 'description',
      type: 'description',
      title: project.value.title || 'Untitled project',
      meta: [project.value.client, project.value.year].filter(Boolean).join(', '),
      description: project.value.description || '',
    },
    ...mediaSlides.value,
  ]

  if (nextProject.value?.slug?.current) {
    items.push({
      id: 'next-project',
      type: 'next',
      title: nextProject.value.title || 'Next project',
      slug: nextProject.value.slug.current,
      meta: [nextProject.value.client, nextProject.value.year].filter(Boolean).join(', '),
    })
  }

  return items
})

const activeSlide = computed(() => slides.value[activeSlideIndex.value])

watch(
  () => project.value,
  (newData) => {
    if (newData?.title) {
      projectStore.setCurrentProject(newData)
    }
  },
  { immediate: true }
)

watch(slides, (newSlides) => {
  if (activeSlideIndex.value > newSlides.length - 1) {
    activeSlideIndex.value = Math.max(newSlides.length - 1, 0)
  }
})

watch(slug, () => {
  activeSlideIndex.value = 0
})

function goToPreviousSlide() {
  activeSlideIndex.value = Math.max(activeSlideIndex.value - 1, 0)
}

async function openNextProject() {
  if (!nextProject.value?.slug?.current) return

  await navigateTo(`/projects/${nextProject.value.slug.current}`)
}

function goToNextSlide() {
  if (activeSlide.value?.type === 'next') {
    openNextProject()
    return
  }

  activeSlideIndex.value = Math.min(activeSlideIndex.value + 1, slides.value.length - 1)
}

function closeModal() {
  modalOpen.value = false
}

function afterModalLeave() {
  navigateTo('/')
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    closeModal()
  } else if (event.key === 'ArrowLeft') {
    goToPreviousSlide()
  } else if (event.key === 'ArrowRight') {
    goToNextSlide()
  }
}

function lockPageScroll() {
  document.documentElement.style.overflow = 'hidden'
  document.body.style.overflow = 'hidden'
}

function unlockPageScroll() {
  document.documentElement.style.overflow = ''
  document.body.style.overflow = ''
}

onMounted(() => {
  lockPageScroll()
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  unlockPageScroll()
  window.removeEventListener('keydown', onKeydown)
  projectStore.clearCurrentProject()
})
</script>

<template>
  <Transition
    name="project-modal"
    appear
    :duration="{ enter: 900, leave: 900 }"
    @after-leave="afterModalLeave"
  >
    <div
      v-if="modalOpen"
      class="project-modal-wrapper"
      role="dialog"
      aria-modal="true"
      :aria-label="project?.title || 'Project story'"
    >
      <div class="project-modal-curtain" aria-hidden="true" />

      <section class="project-modal">
        <div v-if="slides.length" class="project-story-progress" aria-hidden="true">
          <span
            v-for="(slide, index) in slides"
            :key="slide.id"
            class="project-story-progress__segment"
            :class="{
              'is-viewed': index < activeSlideIndex,
              'is-active': index === activeSlideIndex,
            }"
          />
        </div>

        <button
          type="button"
          class="project-modal__close body-1 absolute top-4 right-4 z-20 text-sm"
          aria-label="Close project story"
          @click="closeModal"
        >
          x
        </button>

        <div v-if="pending" class="grid h-full place-items-center px-2 text-sm">
          Loading project...
        </div>
        <div v-else-if="error" class="grid h-full place-items-center px-2 text-sm">
          Unable to load Sanity content.
        </div>
        <div v-else-if="project && activeSlide" class="h-full">
          <article
            class="project-story-slide h-full"
            :class="`is-${activeSlide.type}`"
            @click="activeSlide.type === 'next' ? openNextProject() : null"
          >
            <div
              v-if="activeSlide.type === 'description'"
              class="grid h-full grid-cols-12 gap-6 px-2 pb-10 pt-24"
            >
              <div
                class="body-1 col-span-full flex max-w-[44ch] flex-col justify-end text-sm leading-[1.18] md:col-span-6 md:col-start-4"
              >
                <p v-if="activeSlide.meta" class="mb-3 text-black/55">{{ activeSlide.meta }}</p>
                <h1>{{ activeSlide.title }}</h1>
                <p v-if="activeSlide.description" class="mt-4">{{ activeSlide.description }}</p>
              </div>
            </div>

            <figure
              v-else-if="activeSlide.type === 'image'"
              class="flex h-full flex-col items-center justify-center gap-3 px-2 py-16"
            >
              <img
                :src="activeSlide.src"
                :alt="activeSlide.title"
                :width="activeSlide.width"
                :height="activeSlide.height"
                class="block max-h-full max-w-full object-contain"
              />
              <figcaption v-if="activeSlide.caption" class="body-1 max-w-[44ch] text-center text-sm">
                {{ activeSlide.caption }}
              </figcaption>
            </figure>

            <figure
              v-else-if="activeSlide.type === 'video'"
              class="flex h-full flex-col items-center justify-center gap-3 px-2 py-16"
            >
              <video
                :src="activeSlide.src"
                :poster="activeSlide.poster"
                class="block max-h-full max-w-full object-contain"
                muted
                playsinline
                autoplay
                loop
              />
              <figcaption v-if="activeSlide.caption" class="body-1 max-w-[44ch] text-center text-sm">
                {{ activeSlide.caption }}
              </figcaption>
            </figure>

            <div
              v-else-if="activeSlide.type === 'next'"
              class="grid h-full cursor-pointer grid-cols-12 gap-6 px-2 pb-10 pt-24"
            >
              <div
                class="body-1 col-span-full flex max-w-[44ch] flex-col justify-end text-sm leading-[1.18] md:col-span-6 md:col-start-4"
              >
                <p class="mb-3 text-black/55">Next project</p>
                <p>{{ activeSlide.title }}</p>
                <p v-if="activeSlide.meta" class="mt-1 text-black/55">{{ activeSlide.meta }}</p>
              </div>
            </div>
          </article>

          <button
            v-if="slides.length > 1 && activeSlide.type !== 'next'"
            type="button"
            class="project-story-hitarea project-story-hitarea--prev"
            aria-label="Previous story slide"
            @click="goToPreviousSlide"
          />
          <button
            v-if="slides.length > 1 && activeSlide.type !== 'next'"
            type="button"
            class="project-story-hitarea project-story-hitarea--next"
            aria-label="Next story slide"
            @click="goToNextSlide"
          />
        </div>
        <div v-else class="grid h-full place-items-center px-2 text-sm">Project not found.</div>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.project-modal-wrapper {
  position: fixed;
  inset: 0;
  z-index: 140;
}

.project-modal-curtain {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
}

.project-modal {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: #fff;
  color: #000;
  overflow-y: auto;
  will-change: transform;
}

/* Enter: curtain fades in first, then modal slides up */
.project-modal-enter-active .project-modal-curtain {
  transition: opacity 0.28s cubic-bezier(0.86, 0, 0.07, 1);
}

.project-modal-enter-active .project-modal {
  transition: transform 0.62s cubic-bezier(0.86, 0, 0.07, 1) 0.28s;
}

.project-modal-enter-from .project-modal-curtain {
  opacity: 0;
}

.project-modal-enter-from .project-modal {
  transform: translateY(100%);
}

/* Leave: modal slides down first, then curtain fades out */
.project-modal-leave-active .project-modal {
  transition: transform 0.62s cubic-bezier(0.86, 0, 0.07, 1);
}

.project-modal-leave-active .project-modal-curtain {
  transition: opacity 0.28s cubic-bezier(0.86, 0, 0.07, 1) 0.62s;
}

.project-modal-leave-to .project-modal {
  transform: translateY(100%);
}

.project-modal-leave-to .project-modal-curtain {
  opacity: 0;
}

.project-story-progress {
  position: absolute;
  top: 1rem;
  left: 1rem;
  right: 3.5rem;
  z-index: 20;
  display: flex;
  gap: 0.25rem;
}

.project-story-progress__segment {
  height: 1px;
  flex: 1;
  background: #d8d8d8;
}

.project-story-progress__segment.is-viewed,
.project-story-progress__segment.is-active {
  background: #000;
}

.project-story-slide {
  min-height: 100dvh;
}

.project-story-hitarea {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 10;
  border: 0;
  background: transparent;
}

.project-story-hitarea--prev {
  left: 0;
  width: 35vw;
}

.project-story-hitarea--next {
  right: 0;
  width: 65vw;
}

.project-modal__close {
  line-height: 1;
}
</style>
