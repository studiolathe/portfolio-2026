// On the holding site there's only the home: any other path goes to it.
export default defineNuxtRouteMiddleware((to) => {
  if (to.path !== '/' && useSiteMode().holding) {
    return navigateTo('/', { redirectCode: 302 })
  }
})
