import { defineType, defineField, defineArrayMember } from 'sanity'

// Timeline block: a dated list (year, then a short rich-text description).
// Hovering an item on the site reveals its media beside the cursor.
const toPlainText = (blocks = []) =>
  blocks
    .filter((block) => block._type === 'block')
    .map((block) => (block.children || []).map((child) => child.text).join(''))
    .join(' ')

export const timelineItem = defineType({
  type: 'object',
  name: 'timelineItem',
  title: 'Timeline item',
  fields: [
    defineField({
      type: 'date',
      name: 'date',
      description: 'Shown as the year.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      type: 'array',
      name: 'description',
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
                fields: [
                  defineField({
                    type: 'url',
                    name: 'href',
                    validation: (rule) => rule.uri({ scheme: ['http', 'https', 'mailto'] }),
                  }),
                ],
              }),
            ],
          },
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      type: 'array',
      name: 'media',
      description: 'Revealed on hover. Several items play in turn.',
      of: [
        defineArrayMember({ type: 'image', name: 'image', options: { hotspot: true } }),
        defineArrayMember({ type: 'mux.video', name: 'video' }),
      ],
    }),
  ],
  preview: {
    select: { date: 'date', description: 'description', media: 'media.0' },
    prepare: ({ date, description, media }) => ({
      title: toPlainText(description) || 'Untitled',
      subtitle: date?.slice(0, 4),
      media: media?._type === 'image' ? media : undefined,
    }),
  },
})

export const timeline = defineType({
  type: 'object',
  name: 'timeline',
  title: 'Timeline',
  fields: [
    defineField({
      type: 'array',
      name: 'items',
      description: 'Listed in this order (newest first, usually).',
      of: [defineArrayMember({ type: 'timelineItem' })],
    }),
  ],
  preview: {
    select: { items: 'items' },
    prepare: ({ items }) => ({
      title: 'Timeline',
      subtitle: `${items?.length || 0} items`,
    }),
  },
})
