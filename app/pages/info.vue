<script setup lang="js">
// definePageMeta({
//   colorMode: 'dark',
//   pageTransition: {
//     name: 'fade-in',
//     mode: 'out-in',
//     onAfterEnter: () => {
//       const colorMode = useColorMode()
//       colorMode.preference = 'dark'
//     },
//   },
// })

const query = groq`*[_type == "infoPage"][0]{
  title,
  intro,
  bio,
  cv,
  services,
  clients,
  headshot{
    asset->{url}
  }
}`

const { data, pending, error } = await useSanityQuery(query)

const haikus = [
  ['Morning code wakes slow', 'Small cursors blink into light', 'Pages breathe again'],
  ['Glass screens hold the rain', 'Quiet systems start to hum', 'Ideas find their shape'],
  ['Green letters appear', 'One by one the site speaks back', 'Night folds into dawn'],
]
const typedHaiku = ref('')
const typewriterTimer = ref(null)

onMounted(() => {
  const haiku = haikus[Math.floor(Math.random() * haikus.length)].join('\n')
  let index = 0

  typewriterTimer.value = window.setInterval(() => {
    typedHaiku.value = haiku.slice(0, index + 1)
    index += 1

    if (index >= haiku.length && typewriterTimer.value) {
      window.clearInterval(typewriterTimer.value)
    }
  }, 42)
})

onBeforeUnmount(() => {
  if (typewriterTimer.value) {
    window.clearInterval(typewriterTimer.value)
  }
})
</script>

<template>
  <section class="grid grid-cols-12 gap-6 px-3 py-24">
    <page-header class="col-span-full md:col-span-6 md:col-start-4">
      <h1 data-seq class="text-center text-sm">
        <template v-for="(line, index) in typedHaiku.split('\n')" :key="`${line}-${index}`">
          {{ line }}<br v-if="index < typedHaiku.split('\n').length - 1" />
        </template>
      </h1>
    </page-header>
    <div class="text-sm col-span-full md:col-span-6">
      <div data-seq class="pl-10" v-if="data?.bio">
        <p>Bio</p>
      </div>
      <div data-seq class="pb-12 md:max-w-[46ch]" v-if="data?.bio">
        <div class="">
          <SanityContent :value="data.bio" />
        </div>
      </div>
    </div>
    <div class="text-sm col-span-6 md:col-span-2">
      <div data-seq class="pl-10" v-if="data?.cv">
        <p>C.V.</p>
      </div>
      <div data-seq class="[&_li]:pb-2" v-if="data?.cv">
        <SanityContent :value="data.cv" />
      </div>
    </div>
    <div class="text-sm col-span-6 md:col-span-2">
      <div data-seq class="pl-10" v-if="data?.services">
        <p>Services</p>
      </div>
      <div data-seq class="[&_ul]:pb-2" v-if="data?.services">
        <SanityContent :value="data.services" />
      </div>
    </div>
    <div class="text-sm col-span-6 md:col-span-2">
      <div data-seq class="pl-10" v-if="data?.clients">
        <p>Clients</p>
      </div>
      <div data-seq class="[&_ul]:pb-2" v-if="data?.clients">
        <SanityContent :value="data.clients" />
      </div>
    </div>
  </section>
</template>

<style scoped></style>
