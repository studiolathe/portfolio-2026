<script setup lang="js">
const query = groq`{
  "info": *[_type == "infoPage"][0]{
    intro
  },
  "projects": *[_type == "project"] | order(year desc){
    _id,
    title,
    slug,
    client,
    description,
    heroImage{
      asset->{url, metadata{dimensions}}
    }
  }
}`

const { data } = await useSanityQuery(query, {}, { perspective: 'published' })

const fallbackIntro =
  'Sam Turner (smtrnr) is a designer and full-stack developer creating brands, products, interactions and experiences across digital and physical mediums.'
</script>

<template>
  <div>
    <section class="relative grid min-h-screen grid-cols-12 gap-6 px-2 py-24">
      <p
        class="col-span-full flex max-w-[36ch] flex-col justify-end text-sm leading-[1.18] md:col-span-6 md:col-start-4"
      >
        {{ data?.info?.intro || fallbackIntro }}
      </p>
    </section>
    <section v-if="data?.projects?.length" class="grid grid-cols-12 gap-6 px-2 py-24">
      <div class="col-span-full md:col-span-6 md:col-start-4">
        <NuxtLink
          v-for="project in data.projects"
          :key="project._id"
          :to="`/projects/${project.slug?.current}`"
          class="group block pb-20"
        >
          <div class="overflow-hidden bg-black/5">
            <img
              v-if="project.heroImage?.asset?.url"
              :src="project.heroImage.asset.url"
              :alt="project.title || 'Project'"
              :width="project.heroImage.asset.metadata?.dimensions?.width"
              :height="project.heroImage.asset.metadata?.dimensions?.height"
              class="block h-auto w-full transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
            <div v-else class="flex aspect-[4/3] items-center justify-center">
              <span class="text-sm text-black/40">No image</span>
            </div>
          </div>
          <div class="body-1 mt-2 grid gap-1 text-sm leading-[1.18]">
            <div>
              <p>{{ project.title }}</p>
              <p v-if="project.client" class="text-black/55">{{ project.client }}</p>
            </div>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
