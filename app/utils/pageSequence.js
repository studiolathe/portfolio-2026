// Sequenced page transitions. Elements marked `data-seq` fade and shift in
// row order (top of the viewport down); the CSS lives in tailwind.css.
//
// SEQ_ITEM_MS and SEQ_TOTAL_MS must match --seq-item-ms and --seq-total-ms.
export const SEQ_ITEM_MS = 400
export const SEQ_STEP_MS = 70
export const SEQ_MAX_STEPS = 6
export const SEQ_TOTAL_MS = SEQ_ITEM_MS + (SEQ_MAX_STEPS - 1) * SEQ_STEP_MS

// Sets `--seq-delay` on every `[data-seq]` inside root. Elements sharing a
// top edge form one step; off-screen elements get no stagger since they
// can't be seen, and steps past SEQ_MAX_STEPS share the last slot so the
// sequence always fits in SEQ_TOTAL_MS.
export function assignSequence(root, baseDelayMs = 0) {
  if (!root) return
  const viewportHeight = window.innerHeight
  const items = [...root.querySelectorAll('[data-seq]')].map((el) => {
    const rect = el.getBoundingClientRect()
    const onScreen = rect.bottom > 0 && rect.top < viewportHeight
    return { el, top: onScreen ? Math.round(rect.top) : null }
  })

  const tops = [...new Set(items.map((item) => item.top).filter((top) => top !== null))].sort(
    (a, b) => a - b
  )

  for (const { el, top } of items) {
    const step = top === null ? 0 : Math.min(tops.indexOf(top), SEQ_MAX_STEPS - 1)
    el.style.setProperty('--seq-delay', `${baseDelayMs + step * SEQ_STEP_MS}ms`)
  }
}
