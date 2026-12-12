// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: [
    '@nuxtjs/sanity',
    '@nuxt/image',
    '@pinia/nuxt',
    'motion-v/nuxt',
    '@nuxtjs/color-mode',
    // Vercel Web Analytics (page views). Enable Analytics on the project in
    // Vercel for it to collect.
    '@vercel/analytics/nuxt',
  ],
  css: ['~/assets/css/tailwind.css'],
  vue: {
    compilerOptions: {
      // <mux-video> is a web component, registered in plugins/mux-video.client.js.
      isCustomElement: (tag) => tag.startsWith('mux-'),
    },
  },
  postcss: {
    plugins: {
      '@tailwindcss/postcss': {},
      autoprefixer: {},
    },
  },
  sanity: {
    projectId: process.env.SANITY_PROJECT_ID || 'rywcy2zu',
    dataset: process.env.SANITY_DATASET || 'production',
    apiVersion: process.env.SANITY_API_VERSION || '2023-10-01',
    useCdn: process.env.SANITY_USE_CDN !== 'false',
  },
  image: {
    sanity: {
      projectId: 'rywcy2zu',
    },
  },
  colorMode: {
    classSuffix: '', // Ensures the module uses the simple 'dark' class (e.g., <html class="dark">)
  },
  runtimeConfig: {
    public: {
      // '' picks the site by hostname (shared/utils/siteMode.js); set
      // NUXT_PUBLIC_SITE_MODE=holding or =full to force one.
      siteMode: '',
    },
  },
  app: {
    // Sequenced out-in transition between top-level pages; the full config
    // (hooks, durations) is passed to <NuxtPage> in app.vue.
    pageTransition: { name: 'fade-page', mode: 'out-in' },
    // Favicon set, generated from public/Avatar.png: small sizes are cropped
    // in on the face so it reads at 16px; larger ones use the whole image.
    head: {
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
    },
  },
  nitro: {
    // Proxy Sanity Studio (running locally via `npm run studio`) so it's
    // reachable at http://localhost:3000/studio during dev.
    devProxy: {
      '/studio': {
        target: 'http://localhost:3333',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  // runtimeConfig: {
  //   sanity: {
  //     token: process.env.SANITY_TOKEN
  //   }
  // }
  vite: {
    optimizeDeps: {
      include: ['react-compiler-runtime', 'react', 'react-dom'], // Add these
    },
  },
})
