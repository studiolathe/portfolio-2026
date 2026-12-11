// Small synthesised UI sounds (Web Audio, no files), modelled on a
// mechanical keyboard switch. A keystroke is two parts:
//   - click: a very short burst of noise through a band-pass filter (the
//     switch's contact), decaying in ~25ms
//   - thock: a low, fast-decaying sine (the keycap bottoming out)
// Opening a project is a full keystroke (press, then release ~70ms later);
// closing is a lighter, higher single release.
//
// Browsers only start audio after a user gesture; the first click or key
// press unlocks it, and later sounds (e.g. closing by scrolling out) play
// from the already-running context.

let ctx = null
let noise = null

function context() {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  ctx ||= new AudioCtx()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

// 100ms of white noise, made once and reused by every click.
function noiseBuffer(audio) {
  if (noise) return noise
  noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.1), audio.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return noise
}

const VOLUME = 0.07

function envelope(audio, at, peak, decay) {
  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + decay)
  return gain
}

function click(audio, at, { tone = 3200, level = 1, decay = 0.025 } = {}) {
  const src = audio.createBufferSource()
  src.buffer = noiseBuffer(audio)
  const band = audio.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = tone
  band.Q.value = 1.2
  src.connect(band).connect(envelope(audio, at, VOLUME * level, decay)).connect(audio.destination)
  src.start(at)
  src.stop(at + decay + 0.01)
}

function thock(audio, at, { pitch = 140, level = 1, decay = 0.05 } = {}) {
  const osc = audio.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(pitch * 1.6, at)
  osc.frequency.exponentialRampToValueAtTime(pitch, at + 0.02)
  osc.connect(envelope(audio, at, VOLUME * 0.8 * level, decay)).connect(audio.destination)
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
    // Press (click + thock), then a quieter release.
    open: () =>
      play((audio, at) => {
        click(audio, at, { tone: 2800 })
        thock(audio, at)
        click(audio, at + 0.07, { tone: 3800, level: 0.45, decay: 0.018 })
      }),
    // A single light release: higher, shorter, no thock.
    close: () =>
      play((audio, at) => {
        click(audio, at, { tone: 4200, level: 0.6, decay: 0.02 })
        thock(audio, at, { pitch: 180, level: 0.4, decay: 0.035 })
      }),
  }
}
