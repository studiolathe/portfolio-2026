<script setup lang="js">
// The home: a résumé (header, About, Experience) and Selected work, centred
// at a max width. Content comes from the Home page singleton in Sanity.
//
// Mounted persistently in app.vue like HomeProjectIndex before it, so a
// project opens as the overlay above it and closing reveals it unchanged.

// Everything a story card needs from a project.
const PROJECT_CARD_FIELDS = `
  _id,
  title,
  subtitle,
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
    selectedWork[]->{${PROJECT_CARD_FIELDS}}
  },
  "fallbackWork": *[_type == "project" && defined(slug.current)]
    | order(coalesce(featured, false) desc, year desc)[0...4]{${PROJECT_CARD_FIELDS}}
}`

const { data } = await useSanityQuery(query, {}, { perspective: 'published' })

const home = computed(() => data.value?.home)
// Until projects are picked in Sanity, show the first four (featured first,
// then newest) so the section is never empty.
const selectedWork = computed(() => {
  const picked = (home.value?.selectedWork || []).filter((project) => project?.slug?.current)
  return picked.length ? picked : data.value?.fallbackWork || []
})

// Visibility across routes, as in HomeProjectIndex: stays visible under the
// project overlay, fades out for other pages (info, artifacts), and leaves
// layout while a flow page is showing.
const route = useRoute()
const isHomeVisibleOn = (path) => path === '/' || path.startsWith('/projects/')
const flowLayout = useFlowLayout()
const isHomeHidden = computed(() => !isHomeVisibleOn(route.path) || flowLayout.value)
</script>

<template>
  <div
    class="home-root relative z-10"
    :class="{ 'is-hidden': isHomeHidden, 'is-collapsed': flowLayout }"
  >
    <div
      class="mx-auto flex min-h-screen max-w-[58rem] flex-col px-5 pt-6 pb-32 text-sm leading-[1.4] md:pb-40"
    >
      <DetailRow v-reveal>
        <template #label>Sam Turner</template>
        <div class="flex justify-between gap-6">
          <p>
            Design Director &amp; Developer<br />
            <a href="mailto:sam@studiolathe.com" class="link-draw text-black/50 hover:text-black">
              sam@studiolathe.com
            </a>
          </p>
          <p class="text-right">Resumé</p>
        </div>
      </DetailRow>

      <section class="mt-28 md:mt-40">
        <DetailRow v-if="home?.about" v-reveal style="--d: 120ms" label="About">
          <div class="about-copy text-black/50">
            <SanityContent :value="home.about" />
          </div>
        </DetailRow>
      </section>

      <section v-if="selectedWork.length" class="mt-20 md:mt-28">
        <DetailRow
          v-reveal
          :label="`Selected work${selectedWork.length > 1 ? 's [' + selectedWork.length + ']' : ''}`"
        />
        <!-- Cards run the full width under the label: 4 across on desktop,
             2 on tablet, 1 on mobile. -->
        <div v-reveal class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StoryCard v-for="project in selectedWork" :key="project._id" :project="project" />
        </div>
      </section>

      <section
        v-if="home?.experience?.length"
        class="experience mt-20 flex flex-col gap-4 md:mt-28"
      >
        <DetailRow
          v-for="(role, index) in home.experience"
          :key="role._key"
          v-reveal
          class="experience-role"
          :label="index === 0 ? 'Experience' : ''"
          :date="role.dates"
        >
          <p>
            <a v-if="role.url" :href="role.url" target="_blank" rel="noopener" class="link-draw">
              <span class="link-arrow" aria-hidden="true">→</span>{{ role.role }}
            </a>
            <template v-else>{{ role.role }}</template>
          </p>
          <p v-if="role.description" class="text-black/50">{{ role.description }}</p>
        </DetailRow>
      </section>
    </div>
  </div>
</template>

<style scoped>
.about-copy :deep(p + p) {
  margin-top: 0.875rem;
}

.about-copy :deep(a) {
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
