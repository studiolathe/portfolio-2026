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

export function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
