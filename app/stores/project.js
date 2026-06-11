import { defineStore } from 'pinia'

export const useProjectStore = defineStore('project', {
  state: () => ({
    currentProjectTitle: '©2012-2026',
    currentProjectSlug: '',
    previewTitle: '',
    previewSlug: '',
    // { url, width, height, alt, slug } for the pinned ActiveProjectImage
    // overlay. Unlike currentProject*, this is never eagerly cleared on
    // route change (Header/Footer clear currentProject* before the leave
    // transition finishes) — it is only overwritten by the next project.
    activeImage: null,
    // Viewport rect of the clicked row's image, captured by HomeProjectIndex
    // so the overlay can FLIP from it. Consumed once, then reset to null.
    flipFromRect: null,
    // Slug whose row image is hidden while the overlay owns the visual.
    // Set on click / deep link; cleared by the overlay once its reverse
    // FLIP back to the row has finished, so the swap is invisible.
    hiddenRowSlug: '',
  }),
  actions: {
    setActiveImage(image) {
      this.activeImage = image
    },
    setFlipFromRect(rect) {
      this.flipFromRect = rect
    },
    setHiddenRowSlug(slug) {
      this.hiddenRowSlug = slug || ''
    },
    setCurrentProject(project) {
      if (typeof project === 'string') {
        this.currentProjectTitle = project
        return
      }

      this.currentProjectTitle = project?.title || ''
      this.currentProjectSlug = project?.slug?.current || ''
    },
    clearCurrentProject() {
      this.currentProjectTitle = ''
      this.currentProjectSlug = ''
    },
    setPreviewProject(project) {
      if (typeof project === 'string') {
        this.previewTitle = project
        this.previewSlug = ''
        return
      }
      this.previewTitle = project?.title || ''
      this.previewSlug = project?.slug?.current || ''
    },
    clearPreviewProject() {
      this.previewTitle = ''
      this.previewSlug = ''
    },
  },
})
