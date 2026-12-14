import { createElement } from 'react'
import { defineType, defineField, defineArrayMember } from 'sanity'

// A still from a Mux video for list previews, so videos are recognisable at a
// glance. 1s in, the same frame the site's video stills use.
const muxThumb = (playbackId) =>
  playbackId
    ? createElement('img', {
        src: `https://image.mux.com/${playbackId}/thumbnail.webp?time=1&width=160`,
        alt: '',
        style: { width: '100%', height: '100%', objectFit: 'cover' },
      })
    : undefined

const formatDuration = (seconds) => {
  if (!seconds) return null
  const s = Math.round(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// How wide a gallery block sits on desktop. Blocks flow left to right and
// wrap, so two halves (or three thirds) in a row sit side by side. On mobile
// every block is full width.
const blockWidth = defineField({
  type: 'string',
  name: 'width',
  title: 'Width',
  initialValue: 'full',
  options: {
    layout: 'radio',
    direction: 'horizontal',
    list: [
      { title: 'Full', value: 'full' },
      { title: 'Half', value: 'half' },
      { title: 'Third', value: 'third' },
    ],
  },
})

const WIDTH_LABEL = { full: 'Full', half: 'Half', third: 'Third' }

export const project = defineType({
  type: 'document',
  name: 'project',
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
      type: 'boolean',
      name: 'featured',
    }),
    defineField({
      type: 'boolean',
      name: 'hasCaseStudy',
      title: 'Has case study',
      description:
        "On: the card on the home opens this project's page. Off: the card is for show only, with no click-through or hover cursor.",
      initialValue: true,
    }),
    defineField({
      type: 'string',
      name: 'subtitle',
      description: 'Shown under the title on story cards. Falls back to the client.',
    }),
    defineField({
      type: 'string',
      name: 'client',
    }),
    defineField({
      type: 'string',
      name: 'year',
    }),
    defineField({
      type: 'url',
      name: 'liveUrl',
      title: 'Live site',
      description: 'Optional. Adds a "Visit site" link under the project\'s description.',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      type: 'array',
      name: 'intro',
      title: 'Description',
      description: 'The paragraph(s) under the title. One text size; select text to add a link.',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [{ title: 'Normal', value: 'normal' }],
          lists: [],
          marks: {
            decorators: [],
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
    // Earlier plain-text description. Still shown when "Description" is
    // empty; hidden unless it has a value, so it can be copied over and
    // cleared.
    defineField({
      type: 'text',
      name: 'description',
      title: 'Description (old, plain text)',
      description: 'Replaced by Description above. Copy the text there, then clear it here.',
      hidden: ({ value }) => !value,
    }),
    defineField({
      type: 'image',
      name: 'heroImage',
      options: { hotspot: true },
    }),
    defineField({
      type: 'mux.video',
      name: 'heroVideo',
      description: 'Shown in place of the hero image when set.',
    }),
    defineField({
      type: 'array',
      name: 'cardMedia',
      title: 'Card hover media',
      description:
        '2 to 10 images or videos for the home story card. Hovering the card scrubs through them left to right. Empty: the first 10 gallery assets. Fewer than 2: no scrub, just the hero.',
      of: [
        defineArrayMember({ type: 'image', name: 'image', options: { hotspot: true } }),
        defineArrayMember({ type: 'mux.video', name: 'video' }),
      ],
      options: { layout: 'grid' },
      validation: (rule) => rule.max(10),
    }),
    defineField({
      type: 'array',
      name: 'assets',
      title: 'Gallery',
      description:
        'The project page, block by block: images, videos and text, each Full, Half or Third width. Blocks flow left to right and wrap.',
      of: [
        defineArrayMember({
          type: 'image',
          name: 'image',
          fields: [
            {
              type: 'string',
              name: 'caption',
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
              },
            },
          ],
          options: { hotspot: true },
          preview: {
            select: { media: 'asset', caption: 'caption', width: 'width' },
            prepare: ({ media, caption, width }) => ({
              title: caption || 'Image',
              subtitle: `Image · ${WIDTH_LABEL[width] || 'Full'}`,
              media,
            }),
          },
        }),
        defineArrayMember({
          type: 'object',
          name: 'videoBlock',
          title: 'Video',
          fields: [
            defineField({ type: 'mux.video', name: 'video' }),
            defineField({ type: 'string', name: 'caption' }),
            blockWidth,
          ],
          preview: {
            select: {
              caption: 'caption',
              width: 'width',
              playbackId: 'video.asset.playbackId',
              filename: 'video.asset.filename',
              duration: 'video.asset.data.duration',
            },
            prepare: ({ caption, width, playbackId, filename, duration }) => ({
              title: caption || filename || 'Video',
              subtitle: ['Video', WIDTH_LABEL[width] || 'Full', formatDuration(duration)]
                .filter(Boolean)
                .join(' · '),
              media: muxThumb(playbackId),
            }),
          },
        }),
        // Older block types, kept so existing content still renders. New
        // content: use Video (with a width) and Half/Third widths instead.
        defineArrayMember({
          type: 'mux.video',
          name: 'video',
          title: 'Video (old, always full width)',
        }),
        // Two or three pieces of media side by side at one shared height.
        defineArrayMember({
          type: 'object',
          name: 'mediaRow',
          title: 'Media row (equal heights)',
          fields: [
            defineField({
              type: 'array',
              name: 'items',
              of: [
                defineArrayMember({
                  type: 'image',
                  name: 'image',
                  fields: [{ type: 'string', name: 'caption' }],
                  options: { hotspot: true },
                }),
                defineArrayMember({ type: 'mux.video', name: 'video' }),
              ],
              options: { layout: 'grid' },
              validation: (rule) => rule.min(2).max(3),
            }),
          ],
          preview: {
            select: { items: 'items', media: 'items.0', playbackId: 'items.0.asset.playbackId' },
            prepare: ({ items, media, playbackId }) => ({
              title: `Media row (${Object.keys(items || {}).length})`,
              media: muxThumb(playbackId) || media,
            }),
          },
        }),
        // Copy between the media.
        defineArrayMember({
          type: 'object',
          name: 'textBlock',
          title: 'Text',
          fields: [
            defineField({
              type: 'array',
              name: 'text',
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
            blockWidth,
          ],
          preview: {
            select: { text: 'text', width: 'width' },
            prepare: ({ text, width }) => ({
              title:
                (text || [])
                  .flatMap((block) => block.children || [])
                  .map((child) => child.text)
                  .join(' ')
                  .slice(0, 80) || 'Text',
              subtitle: `Text · ${WIDTH_LABEL[width] || 'Full'}`,
            }),
          },
        }),
      ],
    }),
    defineField({
      type: 'array',
      name: 'categories',
      description:
        'Shown as pills under the title, in this order. Add new ones in Categories, or create one from here.',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'category' }] })],
      validation: (rule) => rule.unique(),
    }),
    // Earlier single category. Still read by the site when "Categories" is
    // empty; hidden unless it has a value, so it can be cleared.
    defineField({
      type: 'reference',
      name: 'category',
      title: 'Category (old, single)',
      description: 'Replaced by Categories above. Add this one there, then remove it here.',
      to: [{ type: 'category' }],
      hidden: ({ value }) => !value,
    }),
  ],
})
