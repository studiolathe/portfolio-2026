import { defineType, defineField, defineArrayMember } from 'sanity'

// How wide a gallery block sits on desktop. Blocks flow left to right and
// wrap, so two halves (or three thirds) in a row sit side by side. On mobile
// every block is full width.
const blockWidth = defineField({
  type: "string",
  name: "width",
  title: "Width",
  initialValue: "full",
  options: {
    layout: "radio",
    direction: "horizontal",
    list: [
      { title: "Full", value: "full" },
      { title: "Half", value: "half" },
      { title: "Third", value: "third" },
    ],
  },
});

const WIDTH_LABEL = { full: "Full", half: "Half", third: "Third" };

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
      name: "subtitle",
      description: "Shown under the title on story cards. Falls back to the client.",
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
      type: "mux.video",
      name: "heroVideo",
      description: "Shown in place of the hero image when set.",
    }),
    defineField({
      type: "array",
      name: "cardMedia",
      title: "Card hover media",
      description:
        "Up to 4 images or videos for the home story card. Hovering the card scrubs through them left to right. Empty: the first 4 gallery assets.",
      of: [
        defineArrayMember({ type: "image", name: "image", options: { hotspot: true } }),
        defineArrayMember({ type: "mux.video", name: "video" }),
      ],
      options: { layout: "grid" },
      validation: (rule) => rule.max(4),
    }),
    defineField({
      type: "array",
      name: "assets",
      title: "Gallery",
      description:
        "The project page, block by block: images, videos and text, each Full, Half or Third width. Blocks flow left to right and wrap.",
      of: [
        defineArrayMember({
          type: "image",
          name: "image",
          fields: [
            {
              type: "string",
              name: "caption",
            },
            blockWidth,
            {
              // Unused by the site: rows of media are made with "Media row".
              title: 'Layout',
              name: 'layout',
              type: 'string',
              hidden: true,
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
          preview: {
            select: { media: "asset", caption: "caption", width: "width" },
            prepare: ({ media, caption, width }) => ({
              title: caption || "Image",
              subtitle: `Image · ${WIDTH_LABEL[width] || "Full"}`,
              media,
            }),
          },
        }),
        defineArrayMember({
          type: "object",
          name: "videoBlock",
          title: "Video",
          fields: [
            defineField({ type: "mux.video", name: "video" }),
            defineField({ type: "string", name: "caption" }),
            blockWidth,
          ],
          preview: {
            select: { caption: "caption", width: "width" },
            prepare: ({ caption, width }) => ({
              title: caption || "Video",
              subtitle: `Video · ${WIDTH_LABEL[width] || "Full"}`,
            }),
          },
        }),
        // Older block types, kept so existing content still renders. New
        // content: use Video (with a width) and Half/Third widths instead.
        defineArrayMember({
          type: "mux.video",
          name: "video",
          title: "Video (old, always full width)",
        }),
        // Two or three pieces of media side by side at one shared height.
        defineArrayMember({
          type: "object",
          name: "mediaRow",
          title: "Media row (equal heights)",
          fields: [
            defineField({
              type: "array",
              name: "items",
              of: [
                defineArrayMember({
                  type: "image",
                  name: "image",
                  fields: [{ type: "string", name: "caption" }],
                  options: { hotspot: true },
                }),
                defineArrayMember({ type: "mux.video", name: "video" }),
              ],
              options: { layout: "grid" },
              validation: (rule) => rule.min(2).max(3),
            }),
          ],
          preview: {
            select: { items: "items", media: "items.0" },
            prepare: ({ items, media }) => ({
              title: `Media row (${Object.keys(items || {}).length})`,
              media,
            }),
          },
        }),
        // Copy between the media.
        defineArrayMember({
          type: "object",
          name: "textBlock",
          title: "Text",
          fields: [
            defineField({
              type: "array",
              name: "text",
              of: [
                defineArrayMember({
                  type: "block",
                  styles: [{ title: "Normal", value: "normal" }],
                  lists: [],
                  marks: {
                    decorators: [
                      { title: "Strong", value: "strong" },
                      { title: "Emphasis", value: "em" },
                    ],
                    annotations: [
                      defineArrayMember({
                        type: "object",
                        name: "link",
                        title: "Link",
                        fields: [defineField({ type: "url", name: "href" })],
                      }),
                    ],
                  },
                }),
              ],
            }),
            blockWidth,
          ],
          preview: {
            select: { text: "text", width: "width" },
            prepare: ({ text, width }) => ({
              title:
                (text || [])
                  .flatMap((block) => block.children || [])
                  .map((child) => child.text)
                  .join(" ")
                  .slice(0, 80) || "Text",
              subtitle: `Text · ${WIDTH_LABEL[width] || "Full"}`,
            }),
          },
        }),
      ],
    }),
    defineField({
      type: "array",
      name: "tags",
      description: "Shown as pills under the title, e.g. Visual Identity, Digital Design.",
      of: [
        defineArrayMember({
          type: "string",
        }),
      ],
      options: { layout: "tags" },
    }),
    defineField({
      type: "reference",
      name: "category",
      to: [{ type: "category" }],
    }),
  ],
});

