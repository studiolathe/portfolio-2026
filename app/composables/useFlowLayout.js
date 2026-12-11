// Routes rendered as regular pages: they sit in document flow and scroll the
// window, with the persistent home taken out of layout. Project pages stay
// in the fixed .page-stage, over the home.
export const isFlowRoute = (path) => path === '/info' || path === '/artifacts'

// Whether the flow layout is active. It follows the page transition rather
// than the route (see pageTransition in app.vue), so the layout only swaps
// once the leaving page has finished animating out.
export function useFlowLayout() {
  const route = useRoute()
  return useState('flow-layout', () => isFlowRoute(route.path))
}
