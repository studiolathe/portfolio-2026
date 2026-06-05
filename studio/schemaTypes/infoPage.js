import { defineType, defineField, defineArrayMember } from 'sanity'

export const infoPage = defineType({
  type: 'document',
  name: 'infoPage',
  fields: [
    defineField({
      type: 'string',
      name: 'title',
    }),
    defineField({
      type: 'slug',
      name: 'slug',
      options: { source: 'title' },
    }),
    defineField({
      type: 'image',
      name: 'headshot',
    }),
    defineField({
      type: 'text',
      name: 'intro',
    }),
    defineField({
      name: 'bio',
      type: 'array',
      of: [{ type: 'block' }],
    }),
    defineField({
      name: 'cv',
      type: 'array',
      of: [{ type: 'block' }],
    }),
    defineField({
      name: 'services',
      type: 'array',
      of: [{ type: 'block' }],
    }),
    defineField({
      name: 'clients',
      type: 'array',
      of: [{ type: 'block' }],
    }),
    defineField({
      type: 'array',
      name: 'content',
      of: [
        defineArrayMember({
          type: 'block',
        }),
        defineArrayMember({
          type: 'image',
          fields: [
            {
              type: 'string',
              name: 'caption',
            },
          ],
          options: { hotspot: true },
        }),
      ],
    }),
  ],
})
