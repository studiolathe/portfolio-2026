import { defineStore } from 'pinia'

export const useProjectStore = defineStore('project', {
  state: () => ({
    currentProjectTitle: '©2012-2026',
    currentProjectSlug: '',
    previewTitle: '',
    previewSlug: '',
  }),
  actions: {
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
