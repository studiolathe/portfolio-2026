import { defineType, defineField, defineArrayMember } from 'sanity'

export const project = defineType({
  type: "document",
  name: "project",
  fields: [
    defineField({
      type: "string",
      name: "title",
    }),
    defineField({
      type: "slug",
      name: "slug",
      options: { source: "title" },
    }),
    defineField({
      type: "boolean",
      name: "featured",
    }),
    defineField({
      type: "string",
      name: "client",
    }),
    defineField({
      type: "string",
      name: "year",
    }),
    defineField({
      type: "text",
      name: "description",
    }),
    defineField({
      type: "image",
      name: "heroImage",
      options: { hotspot: true },
    }),
    defineField({
      type: "array",
      name: "assets",
      of: [
        // defineArrayMember({
        //   type: "mux.video",
        //   name: "video",
        // }),
        defineArrayMember({
          type: "image",
          name: "image",
          fields: [
            {
              type: "string",
              name: "caption",
            },
            {
              title: 'Layout',
              name: 'layout',
              type: 'string',
              options: {
                list: [
                  { title: 'Full-width', value: 'col-span-12' },
                  { title: 'Half-width', value: 'col-span-6' },
                  { title: 'Third-width', value: 'col-span-4' },
                  { title: 'Quarter-width', value: 'col-span-3' },
                ],
              }
            },
          ],
          options: { hotspot: true },
        }),
      ],
    }),
    defineField({
      type: "array",
      name: "tags",
      of: [
        defineArrayMember({
          type: "string",
        }),
      ],
    }),
    defineField({
      type: "reference",
      name: "category",
      to: [{ type: "category" }],
    }),
  ],
});

