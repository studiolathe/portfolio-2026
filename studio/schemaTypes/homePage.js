import { defineType, defineField, defineArrayMember } from 'sanity'

// Singleton: a single document (id "homePage"), pinned in the desk
// structure in sanity.config.ts.
export const homePage = defineType({
  type: 'document',
  name: 'homePage',
  title: 'Home page',
  fieldsets: [
    {
      name: 'legacy',
      title: 'Legacy (unused)',
      description: 'Settings for earlier home layouts. The current home ignores them.',
      options: { collapsible: true, collapsed: true },
    },
  ],
  fields: [
    defineField({
      type: 'array',
      name: 'about',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [{ title: 'Normal', value: 'normal' }],
          lists: [],
          marks: {
            decorators: [
              { title: 'Strong', value: 'strong' },
              { title: 'Emphasis', value: 'em' },
            ],
            annotations: [
              defineArrayMember({
                type: 'object',
                name: 'link',
                title: 'Link',
                fields: [defineField({ type: 'url', name: 'href' })],
              }),
            ],
          },
        }),
      ],
    }),
    defineField({
      type: 'array',
      name: 'experience',
      description: 'Listed in this order, newest first.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'role',
          fields: [
            defineField({
              type: 'string',
              name: 'dates',
              description: 'e.g. 2023–2025, 2025–Now',
              validation: (rule) => rule.required(),
            }),
            defineField({
              type: 'string',
              name: 'role',
              description: 'e.g. Design Director at Nightjar',
              validation: (rule) => rule.required(),
            }),
            defineField({ type: 'text', name: 'description', rows: 4 }),
            defineField({
              type: 'url',
              name: 'url',
              title: 'Company website',
              description: 'Links the role title, with an arrow on hover.',
            }),
          ],
          preview: { select: { title: 'role', subtitle: 'dates' } },
        }),
      ],
    }),
    defineField({
      type: 'array',
      name: 'selectedWork',
      title: 'Selected work',
      description: 'Up to 4 projects, shown as story cards in this order.',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'project' }] })],
      validation: (rule) => rule.max(4).unique(),
    }),
    defineField({
      type: 'string',
      name: 'layout',
      fieldset: 'legacy',
      title: 'Layout',
      description:
        'Grid: info across the top, projects in a grid of tiles. Centered: info stacked in one column, projects listed one under another, each as a carousel.',
      options: {
        list: [
          { title: 'Grid', value: 'grid' },
          { title: 'Centered', value: 'centered' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'grid',
    }),
    defineField({
      type: 'boolean',
      name: 'masonryGrid',
      fieldset: 'legacy',
      title: 'Masonry grid',
      description:
        'Project grid layout. On: tiles pack tightly into columns. Off: tiles sit in top-aligned rows.',
      initialValue: true,
      hidden: ({ document }) => document?.layout === 'centered',
    }),
    defineField({
      type: 'boolean',
      name: 'randomise',
      fieldset: 'legacy',
      title: 'Randomise order',
      description:
        'Shuffle the projects on every visit. Off: projects in order, newest first, each with its media in order.',
      initialValue: false,
    }),
    defineField({
      type: 'array',
      name: 'content',
      fieldset: 'legacy',
      description: 'Blocks shown below the info section, above the projects.',
      of: [defineArrayMember({ type: 'timeline' })],
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Home page' }),
  },
})
