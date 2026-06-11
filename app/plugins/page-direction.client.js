// Drives the page transition name and the home component's X-translate timing
// based on where the user is navigating from/to.
//
// `page-transition-name` controls which CSS slide variant the NuxtPage uses:
//   - slide-page-back     : returning to '/'
//   - slide-page-deferred : entering a project from '/' (waits 600ms so the
//                           list scroll in HomeProjectIndex can complete first)
//   - slide-page          : every other forward navigation
//
// `home-x-delay` mirrors that decision for the home component's transform.
// HomeProjectIndex reads it and applies a matching 600ms transition-delay to
// its translateX so the home X and the page slide stay in lockstep.
export default defineNuxtPlugin(() => {
  const router = useRouter()
  const transitionName = useState('page-transition-name', () => 'slide-page')
  const homeXDelay = useState('home-x-delay', () => false)

  router.beforeEach((to, from) => {
    const goingToProjectFromHome =
      to.path.startsWith('/projects/') && from.path === '/'

    homeXDelay.value = goingToProjectFromHome

    if (to.path === '/') {
      transitionName.value = 'slide-page-back'
    } else if (goingToProjectFromHome) {
      transitionName.value = 'slide-page-deferred'
    } else {
      transitionName.value = 'slide-page'
    }
  })
})
