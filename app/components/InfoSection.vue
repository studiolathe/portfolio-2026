<script setup lang="js">
// The info content (haiku, bio, C.V., services, clients), shared by the home
// and /info. Fetches its own data so it can be dropped in anywhere.
// `stacked` puts every column in the centre column, one under another (the
// home's centered layout).
const props = defineProps({
  stacked: { type: Boolean, default: false },
})

const query = groq`*[_type == "infoPage"][0]{
  bio,
  cv,
  services,
  clients
}`

const { data } = await useSanityQuery(query)

const haikus = [
  ['Morning code wakes slow', 'Small cursors blink into light', 'Pages breathe again'],
  ['Glass screens hold the rain', 'Quiet systems start to hum', 'Ideas find their shape'],
  ['Green letters appear', 'One by one the site speaks back', 'Night folds into dawn'],
]

// Picked once in useState so the server-rendered and hydrated haiku match.
const haiku = useState('info-haiku', () =>
  haikus[Math.floor(Math.random() * haikus.length)].join('\n')
)

const columns = [
  {
    key: 'bio',
    label: 'Bio',
    columnClass: props.stacked
      ? 'col-span-full md:col-start-5 md:col-span-4'
      : 'col-span-full md:col-span-6',
    bodyClass: props.stacked ? 'pb-12' : 'pb-12 md:max-w-[46ch]',
  },
  {
    key: 'cv',
    label: 'C.V.',
    columnClass: props.stacked
      ? 'col-span-full md:col-start-5 md:col-span-2'
      : 'col-span-6 md:col-span-2',
    bodyClass: '[&_li]:pb-2',
  },
  {
    key: 'services',
    label: 'Services',
    columnClass: props.stacked
      ? 'col-span-full md:col-start-5 md:col-span-2'
      : 'col-span-6 md:col-span-2',
    bodyClass: '[&_ul]:pb-2',
  },
  {
    key: 'clients',
    label: 'Clients',
    columnClass: props.stacked
      ? 'col-span-full md:col-start-5 md:col-span-2'
      : 'col-span-6 md:col-span-2',
    bodyClass: '[&_ul]:pb-2',
  },
]
</script>

<template>
  <section class="grid grid-cols-12 gap-6 py-24">
    <PageHeader class="col-span-full md:col-span-6 md:col-start-4">
      <TypedText tag="h1" class="text-center text-sm" :text="haiku" />
    </PageHeader>
    <div v-for="column in columns" :key="column.key" class="text-sm" :class="column.columnClass">
      <template v-if="data?.[column.key]">
        <p class="pl-10">{{ column.label }}</p>
        <div :class="column.bodyClass">
          <SanityContent :value="data[column.key]" />
        </div>
      </template>
    </div>
  </section>
</template>
