import { defineConfig } from 'sanity'
import { schemaTypes } from './schemaTypes'

export default defineConfig({
  projectId: 'rywcy2zu',
  dataset: process.env.SANITY_DATASET || 'production',
  // apiVersion: process.env.SANITY_API_VERSION || '2023-10-01',
  // useCdn: process.env.SANITY_USE_CDN !== 'false'
  schema: {
    types: schemaTypes,
  },
})