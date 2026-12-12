// Small synthesised UI sounds (Web Audio, no files): bubbles. Each sound is
// one or two "bloops", a sine whose pitch slides quickly while it fades,
// like a bubble popping at the surface. Rising pitch reads as opening,
// falling as closing.
//   - Projects: open is two rising bubbles (a big one, then a small one);
//     close is one bubble sliding down.
//   - Small toggles (the footer links): a single small bubble, up to open,
//     down to close, quieter than a project.
//
// Browsers only start audio after a user gesture; the first click or key
// press unlocks it, and later sounds (e.g. closing by scrolling out) play
// from the already-running context.

let ctx = null

function context() {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  ctx ||= new AudioCtx()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

const VOLUME = 0.12

// One bubble: pitch slides from `from` to `to` (Hz) over `slide` seconds,
// with a near-instant attack and a quick exponential fade over `decay`.
function bubble(audio, at, { from, to, slide = 0.06, decay = 0.09, level = 1 }) {
  const osc = audio.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + slide)

  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(VOLUME * level, at + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + decay)

  osc.connect(gain).connect(audio.destination)
  osc.start(at)
  osc.stop(at + decay + 0.01)
}

function play(fn) {
  const audio = context()
  if (!audio) return
  const run = () => fn(audio, audio.currentTime + 0.005)
  if (audio.state === 'running') run()
  else audio.resume().then(run).catch(() => {})
}

export function useUiSound() {
  return {
    // Call from a gesture handler so the context can start.
    unlock: () => context(),
    // Two rising bubbles: a fuller one, then a small, higher one.
    open: () =>
      play((audio, at) => {
        bubble(audio, at, { from: 280, to: 760, slide: 0.07, decay: 0.11 })
        bubble(audio, at + 0.075, { from: 520, to: 1250, slide: 0.05, decay: 0.08, level: 0.6 })
      }),
    // One bubble sliding back down.
    close: () =>
      play((audio, at) => {
        bubble(audio, at, { from: 820, to: 340, slide: 0.07, decay: 0.1, level: 0.8 })
      }),
    // Small toggles: one little bubble, up to open, down to close.
    toggleOpen: () =>
      play((audio, at) => {
        bubble(audio, at, { from: 480, to: 1150, slide: 0.045, decay: 0.07, level: 0.6 })
      }),
    toggleClose: () =>
      play((audio, at) => {
        bubble(audio, at, { from: 1000, to: 520, slide: 0.04, decay: 0.06, level: 0.45 })
      }),
  }
}
