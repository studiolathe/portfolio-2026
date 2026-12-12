<script setup lang="js">
import { BlossomCarousel } from '@blossom-carousel/vue'
import { ArrowUpRight } from 'lucide-vue-next'
import '@blossom-carousel/vue/style.css'

// The home: a résumé (header, About, Experience) and Selected work, centred
// at a max width. Content comes from the Home page singleton in Sanity.
//
// Mounted persistently in app.vue like HomeProjectIndex before it, so a
// project opens as the overlay above it and closing reveals it unchanged.

// holding: smtrnr.com's holding page, just the header row (name, role,
// email), without Résumé, About, Selected work or Experience.
const props = defineProps({
  holding: { type: Boolean, default: false },
})

// Everything a story card needs from a project.
const PROJECT_CARD_FIELDS = `
  _id,
  title,
  subtitle,
  hasCaseStudy,
  client,
  slug,
  heroImage{asset->{url, metadata{dimensions}}},
  heroVideo{asset->{playbackId, data{aspect_ratio}}},
  assets[]{
    _type,
    asset->{url, playbackId, data{aspect_ratio}, metadata{dimensions}},
    _type == "videoBlock" => {"asset": video.asset->{url, playbackId, data{aspect_ratio}, metadata{dimensions}}}
  },
  cardMedia[]{_key, _type, asset->{url, playbackId, data{aspect_ratio}, metadata{dimensions}}}
`

const query = groq`{
  "home": *[_type == "homePage"][0]{
    about,
    experience,
    selectedWorkLayout,
    selectedWorkCardSize,
    selectedWork[]->{${PROJECT_CARD_FIELDS}}
  },
  "noCaseStudySlugs": *[_type == "project" && hasCaseStudy == false].slug.current,
  "fallbackWork": *[_type == "project" && defined(slug.current)]
    | order(coalesce(featured, false) desc, year desc)[0...8]{${PROJECT_CARD_FIELDS}}
}`

const { data } = await useSanityQuery(query, {}, { perspective: 'published' })

const home = computed(() => data.value?.home)

// Slugs of projects without a case study, for the project page's route guard
// (projects/[slug].vue), so opening a project needs no extra request.
const noCaseStudySlugs = useState('noCaseStudySlugs', () => null)
watchEffect(() => {
  if (data.value?.noCaseStudySlugs) noCaseStudySlugs.value = data.value.noCaseStudySlugs
})
// Until projects are picked in Sanity, show the first four (featured first,
// then newest) so the section is never empty.
// Grid: up to 4 cards in the column. Carousel: any number, in a row that
// starts at the column's left edge and runs off the right of the viewport.
const isCarousel = computed(() => home.value?.selectedWorkLayout === 'carousel')
// Card width on desktop: 24% of the column (4 across) or 50% (2 across).
const isLargeCards = computed(() => home.value?.selectedWorkCardSize === 'large')
const selectedWork = computed(() => {
  const picked = (home.value?.selectedWork || []).filter((project) => project?.slug?.current)
  const work = picked.length ? picked : data.value?.fallbackWork || []
  return isCarousel.value ? work : work.slice(0, 4)
})

// Carousel: the card nearest the column's left edge (where cards snap) is
// the current one; its open arrow turns to point straight right.
const carousel = ref(null)
const currentSlide = ref(0)
let slideFrame = 0

function measureCurrentSlide() {
  slideFrame = 0
  const scroller = carousel.value?.$el ?? carousel.value
  if (!scroller) return
  const edge =
    scroller.getBoundingClientRect().left + parseFloat(getComputedStyle(scroller).paddingLeft)
  let nearest = 0
  let best = Infinity
  ;[...scroller.querySelectorAll('.work-slide')].forEach((slide, index) => {
    const distance = Math.abs(slide.getBoundingClientRect().left - edge)
    if (distance < best) {
      best = distance
      nearest = index
    }
  })
  currentSlide.value = nearest
}

function onCarouselScroll() {
  if (!slideFrame) slideFrame = requestAnimationFrame(measureCurrentSlide)
}

onBeforeUnmount(() => cancelAnimationFrame(slideFrame))

// Visibility across routes, as in HomeProjectIndex: stays visible under the
// project overlay, fades out for other pages (info, artifacts), and leaves
// layout while a flow page is showing.
const route = useRoute()
const isHomeVisibleOn = (path) => path === '/' || path.startsWith('/projects/')
const flowLayout = useFlowLayout()
const isHomeHidden = computed(
  () => !props.holding && (!isHomeVisibleOn(route.path) || flowLayout.value)
)
</script>

<template>
  <div
    class="home-root relative z-10"
    :class="{ 'is-hidden': isHomeHidden, 'is-collapsed': flowLayout }"
  >
    <div class="flex min-h-screen flex-col pt-6 pb-32 text-sm leading-[1.4] md:pb-40">
      <div class="home-col">
        <DetailRow v-reveal>
          <!-- Below md the row stacks, so Résumé moves up beside the name. -->
          <template #label>
            <div class="flex justify-between gap-6">
              <span>Sam Turner</span>
              <span v-if="!holding" class="md:hidden">Résumé</span>
            </div>
          </template>
          <div class="flex justify-between gap-6">
            <p>
              Design Director &amp; Developer<br />
              <a href="mailto:sam@studiolathe.com" class="link-draw text-black/50 hover:text-black">
                sam[at]studiolathe.com
              </a>
            </p>
            <p v-if="!holding" class="hidden text-right md:block">Résumé</p>
          </div>
        </DetailRow>

        <section v-if="!holding" class="mt-28 md:mt-40">
          <DetailRow v-if="home?.about" v-reveal style="--d: 120ms" label="About">
            <div class="about-copy text-black/50">
              <SanityContent :value="home.about" />
            </div>
          </DetailRow>
        </section>
      </div>

      <!-- Full width, so the carousel can run past the column's edges. -->
      <section v-if="!holding && selectedWork.length" class="selected-work mt-20 md:mt-28">
        <div class="home-col">
          <DetailRow v-reveal :label="`Selected work${selectedWork.length > 1 ? 's' : ''}`" />
        </div>

        <!-- Carousel: cards the grid's width, the first one on the column's
             left edge, the rest running off the right. Dragging or scrolling
             sideways pulls them out past the left edge of the viewport. -->
        <div v-if="isCarousel" v-reveal class="mt-4">
          <BlossomCarousel
            ref="carousel"
            class="work-carousel"
            :class="{ 'is-large': isLargeCards }"
            @scroll.passive="onCarouselScroll"
          >
            <div v-for="(project, index) in selectedWork" :key="project._id" class="work-slide">
              <StoryCard :project="project" :current="index === currentSlide" />
            </div>
          </BlossomCarousel>
        </div>

        <!-- Grid: cards run the full column width under the label, 4 across
             on desktop, 2 on tablet, 1 on mobile. -->
        <div v-else class="home-col">
          <div
            v-reveal
            class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2"
            :class="{ 'lg:grid-cols-4': !isLargeCards }"
          >
            <StoryCard v-for="project in selectedWork" :key="project._id" :project="project" />
          </div>
        </div>
      </section>

      <div class="home-col">
        <section
          v-if="!holding && home?.experience?.length"
          class="experience mt-20 flex flex-col gap-4 md:mt-28"
        >
          <DetailRow
            v-for="(role, index) in home.experience"
            :key="role._key"
            v-reveal
            class="experience-role"
            :label="index === 0 ? 'Experience' : ''"
            :label-class="index === 0 ? 'max-md:pb-7' : ''"
            :date="role.dates"
          >
            <p>
              <a v-if="role.url" :href="role.url" target="_blank" rel="noopener" class="link-draw">
                <span class="link-arrow" aria-hidden="true"><AppIcon :icon="ArrowUpRight" /></span
                >{{ role.role }}
              </a>
              <template v-else>{{ role.role }}</template>
            </p>
            <p v-if="role.description" class="text-black/50">{{ role.description }}</p>
          </DetailRow>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The centred column everything but the carousel sits in. */
.home-col {
  width: 100%;
  max-width: 58rem;
  margin-inline: auto;
  padding-inline: 1.25rem;
}

/* Lengths for the carousel, measured from the section's full width:
   --col-inset: from the viewport edge to the column's content edge.
   --col: the column's content width. */
.selected-work {
  container-type: inline-size;
  --col-inset: max(1.25rem, (100cqw - 58rem) / 2 + 1.25rem);
  --col: (min(100cqw, 58rem) - 2.5rem);
  --gap: 1rem;
}

/* Starts at the column's left edge and scrolls to end at its right edge;
   between, cards overflow both sides of the viewport. Cards match the
   grid's width (4 across the column), wider on smaller screens so the
   next one peeks in. */
.work-carousel {
  display: flex;
  gap: var(--gap);
  padding-inline: var(--col-inset);
  scroll-padding-inline: var(--col-inset);
  scroll-snap-type: x mandatory;
  --snap-type: x mandatory;
  --card: calc((var(--col) - var(--gap)) * 0.8);
}

/* Small (default): 24% of the column on desktop, 4 across like the grid.
   Large: 50%, 2 across. Both show part of the next card on smaller screens. */
@media (min-width: 48rem) {
  .work-carousel {
    --card: calc(var(--col) * 0.4);
  }

  .work-carousel.is-large {
    --card: calc(var(--col) * 0.5);
  }
}

@media (min-width: 64rem) {
  .work-carousel {
    --card: calc(var(--col) * 0.24);
  }
}

.work-slide {
  flex: none;
  width: var(--card);
  scroll-snap-align: start;
}

.about-copy :deep(p + p) {
  margin-top: 0.875rem;
}

.about-copy :deep(a) {
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
