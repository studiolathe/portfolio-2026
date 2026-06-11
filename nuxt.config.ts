// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxtjs/sanity', '@nuxt/image', '@pinia/nuxt', 'motion-v/nuxt', '@nuxtjs/color-mode'],
  css: ['~/assets/css/tailwind.css'],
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
  app: {
    // Parallel transition (no `mode: 'out-in'`) so the leaving page is pushed
    // off-left while the entering page slides in from the right.
    pageTransition: { name: 'slide-page' },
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
