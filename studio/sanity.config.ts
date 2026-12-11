import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { muxInput } from 'sanity-plugin-mux-input'
import { schemaTypes } from './schemaTypes'

// Singleton document types: one fixed document each, opened directly from
// the desk rather than listed, and never created, duplicated or deleted.
const SINGLETONS = [{ type: 'homePage', title: 'Home page' }]
const singletonTypes = new Set(SINGLETONS.map(({ type }) => type))
const singletonActions = new Set(['publish', 'discardChanges', 'restore'])

export default defineConfig({
  // Mount Studio at /studio so all internal links/assets resolve correctly
  // when proxied through Nuxt (nitro.devProxy in nuxt.config.ts).
  basePath: '/studio',
  projectId: 'rywcy2zu',
  dataset: process.env.SANITY_DATASET || 'production',
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Content')
          .items([
            ...SINGLETONS.map(({ type, title }) =>
              S.listItem()
                .title(title)
                .id(type)
                .child(S.document().schemaType(type).documentId(type))
            ),
            S.divider(),
            ...S.documentTypeListItems().filter((item) => !singletonTypes.has(item.getId())),
          ]),
    }),
    visionTool(),
    muxInput(),
  ],
  schema: {
    types: schemaTypes,
    // Hide singletons from "Create new document".
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  document: {
    // Singletons can only be published, reverted or restored.
    actions: (actions, { schemaType }) =>
      singletonTypes.has(schemaType)
        ? actions.filter(({ action }) => action && singletonActions.has(action))
        : actions,
  },
})