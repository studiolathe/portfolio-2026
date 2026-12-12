// Normalises a project's media for the home layouts (grid tiles and the
// centered carousels): a Mux video (playbackId) or an image (url). Sanity
// images and Mux assets both resolve through `asset->`, so queries should
// select `asset->{url, playbackId, data{aspect_ratio}, metadata{dimensions}}`.
export function toMedia(media) {
  const asset = media?.asset
  const dimensions = asset?.metadata?.dimensions
  return {
    url: asset?.url,
    playbackId: asset?.playbackId,
    aspectRatio: asset?.data?.aspect_ratio,
    width: dimensions?.width,
    height: dimensions?.height,
  }
}

const hasSource = (media) => Boolean(media.url || media.playbackId)

// A project's assets in order, each with a stable key. Without assets it
// falls back to the hero, video first.
export function projectMedia(project) {
  const assets = (project?.assets || [])
    .map((asset, index) => {
      const media = toMedia(asset)
      return { key: `${project._id}:${media.url || media.playbackId || index}`, ...media }
    })
    .filter(hasSource)
  if (assets.length) return assets

  const hero = [project?.heroVideo, project?.heroImage].map(toMedia).find(hasSource)
  return hero ? [{ key: `${project._id}:hero`, ...hero }] : []
}

// The one piece of media that represents a project (story cards): its hero
// video, then hero image, then its first asset.
export function projectHero(project) {
  return (
    [project?.heroVideo, project?.heroImage, ...(project?.assets || [])]
      .map(toMedia)
      .find(hasSource) || null
  )
}

// Sanity images at a requested width instead of the full-resolution original
// (other URLs pass through). Use with a `sizes` attribute that matches where
// the image sits.
const isSanityImage = (url) => Boolean(url?.includes('cdn.sanity.io'))

export function sanitySrc(url, width = 1200) {
  return isSanityImage(url) ? `${url}?w=${width}&fit=max&auto=format` : url
}

export function sanitySrcset(url, widths = [600, 900, 1200, 1800]) {
  if (!isSanityImage(url)) return undefined
  return widths.map((w) => `${sanitySrc(url, w)} ${w}w`).join(', ')
}

export function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
