import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: 'rywcy2zu',
    dataset: process.env.SANITY_DATASET || 'production',
  },
})
