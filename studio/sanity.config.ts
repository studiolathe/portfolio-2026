import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { schemaTypes } from './schemaTypes'

export default defineConfig({
  // Mount Studio at /studio so all internal links/assets resolve correctly
  // when proxied through Nuxt (nitro.devProxy in nuxt.config.ts).
  basePath: '/studio',
  projectId: 'rywcy2zu',
  dataset: process.env.SANITY_DATASET || 'production',
  plugins: [structureTool(), visionTool()],
  schema: {
    types: schemaTypes,
  },
})