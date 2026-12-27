import { acrossWall, clamp } from './map.mjs'

// Two short performances per prop, rendered lazily into reusable mono buffers.
// A voice costs one buffer source, a gain and only occasionally a pan or wall filter.
const rate = 24000
const vary = (amount) => 1 + (Math.random() * 2 - 1) * amount

// Duration, minimum interval between repeats, peak at arm's length.
const cues = {
  setdown: [0.34, 0.075, 0.31],
  pickup: [0.31, 0.08, 0.23],
  wash: [0.76, 0.35, 0.26],
  slide: [0.55, 0.24, 0.24],
  catch: [0.27, 0.15, 0.31],
  crash: [0.88, 0.18, 0.39],
  splash: [0.52, 0.22, 0.32],
  plop: [.42, .12, .37],
  wipe: [0.53, 0.29, 0.2],
  sweep: [0.66, 0.31, 0.23],
  whistle: [.85, 1, .32],
  cap: [0.47, 0.19, 0.28],
  shake: [0.65, 0.33, 0.22],
  tap: [0.36, 0.15, 0.23],
  urgent: [0.41, 1.15, 0.27],
  serviceBell: [1.35, 1, 0.39],
  expired: [0.52, 0.54, 0.31],
  fall: [0.83, 0.72, 0.39],
  page: [0.31, 0.09, 0.19],
}

function render(ctx, key, duration) {
  const buffer = ctx.createBuffer(1, Math.ceil(duration * rate), rate)
  const out = buffer.getChannelData(0)

  // A struck object rings in several inharmonic modes. The recurrence
  // decays from a single impulse without allocating oscillators per impact.
  function ring(at, hz, tail, weight) {
    const w = (Math.PI * 2 * hz) / rate
    const decay = Math.exp(-7 / (tail * rate))
    const a = 2 * decay * Math.cos(w),
      b = decay * decay
    const start = Math.floor(at * rate),
      end = Math.min(out.length, start + tail * rate)
    let before = 0,
      current = weight * Math.sin(w)
    for (let i = start; i < end; i++) {
      out[i] += current
      const next = a * current - b * before
      before = current
      current = next
    }
  }

  // Difference of two low passes, with a soft attack for dragging fabric
  // and a sharper one for the first contact with a hard surface.
  function rub(at, length, low, high, weight, attack = 0.04) {
    const bass = 1 - Math.exp((-2 * Math.PI * low) / rate)
    const treble = 1 - Math.exp((-2 * Math.PI * high) / rate)
    const start = Math.floor(at * rate),
      count = Math.ceil(length * rate)
    let fast = 0,
      slow = 0
    for (let i = 0; i < count && start + i < out.length; i++) {
      const noise = Math.random() * 2 - 1
      fast += treble * (noise - fast)
      slow += bass * (noise - slow)
      const u = i / count
      const envelope = u < attack ? u / attack : (1 - u) / (1 - attack)
      out[start + i] += weight * (fast - slow) * envelope * envelope
    }
  }

  function wood(at, weight, pitch = 1) {
    const f = pitch * vary(0.08)
    rub(at, 0.046, 105, 2350, weight)
    ring(at, 147 * f, 0.16, weight * 0.53)
    ring(at, 318 * f, 0.095, weight * 0.39)
    ring(at, 669 * f, 0.061, weight * 0.21)
  }

  function glass(at, weight, pitch = 1, tail = 0.26) {
    const f = pitch * vary(0.054)
    rub(at, 0.021, 1500, 7700, weight * 0.83)
    ring(at, 1143 * f, tail, weight * 0.61)
    ring(at, 1196 * f, tail * 0.76, weight * 0.35)
    ring(at, 2692 * f, tail * 0.63, weight * 0.41)
    ring(at, 4441 * f, tail * 0.36, weight * 0.26)
  }

  function drops(at, length, count, weight, pitch = 1) {
    for (let i = 0; i < count; i++) {
      const u = (i + Math.random()) / count
      const t = at + length * u
      const hz = (270 + 690 * Math.random()) * pitch
      const amp = weight * vary(0.39) * (1 - u * 0.7)
      rub(t, 0.033, 450, 4800, amp)
      // Smaller cavities close faster. The tiny upward inflection is
      // audible in the gaps between splashes and the second slosh.
      ring(t, hz, 0.046, amp * 0.51)
      ring(t + 0.007, hz * 1.34, 0.032, amp * 0.34)
    }
  }

  switch (key) {
    case 'setdown':
      wood(0, 1)
      glass(0.005, 0.37, 0.75)
      wood(0.035 * vary(0.22), 0.21, 1.35)
      break
    case 'pickup':
      rub(0, 0.128, 340, 3100, 0.75, 0.43)
      glass(0.048, 0.45, 1.14)
      glass(0.093 * vary(0.19), 0.22, 1.24, 0.13)
      break
    case 'wash':
      rub(0, 0.51, 160, 3600, 0.46, 0.17)
      drops(0, 0.57, 22, 0.22)
      for (const t of [0.035, 0.192, 0.255, 0.48]) glass(t * vary(0.1), 0.43 * vary(0.36), vary(0.32))
      break
    case 'slide':
      wood(0, 0.44, 1.7)
      rub(0.018, 0.49, 230, 1600, 0.79, 0.27)
      for (let i = 1; i < 10; i++) {
        const t = 0.02 + i * (0.025 + i * 0.0026)
        rub(t, 0.056, 120, 970, 0.69 * (1 - i / 13))
      }
      break
    case 'catch':
      rub(0, 0.099, 65, 1210, 1.55)
      glass(0, 0.54, 0.97, 0.112)
      glass(0.038, 0.29, 1.32, 0.17)
      break
    case 'crash':
      wood(0, 0.92, 0.76)
      rub(0.005, 0.22, 650, 8600, 1.48)
      for (let i = 0; i < 24; i++) {
        const u = (i + Math.random()) / 24
        glass(0.009 + 0.62 * u * u, (1 - 0.86 * u) * 0.46, 1.47 * vary(0.36), 0.15 * vary(0.51))
      }
      break
    case 'splash':
      rub(0, 0.19, 45, 690, 2.45)
      rub(0.026, 0.31, 510, 4400, 0.82, 0.17)
      drops(0, 0.45, 23, 0.44)
      break
    case 'plop':
      // Jacket, floorboards, then the two heels a beat apart.
      rub(0, .13, 60, 1380, 1.24)
      wood(.006, 1, .72)
      ring(.007, 94, .29, .91)
      wood(.143, .46, 1.08)
      wood(.208, .32, 1.27)
      break
    case 'wipe':
    case 'sweep': {
      const dry = key === 'sweep'
      for (const t of [0, dry ? 0.29 : 0.22]) {
        rub(t, 0.28, dry ? 840 : 80, dry ? 6100 : 930, 0.72, 0.39)
        rub(t + 0.07, 0.14, 460, 2540, 0.45, 0.57)
        if (dry) for (let i = 0; i < 5; i++) glass(t + 0.19 * Math.random(), 0.088, 1.87, 0.077)
        else drops(t + 0.11, 0.117, 3, 0.13, 0.64)
      }
      break
    }
    case 'serviceBell':
      for (const at of [0, 0.23]) {
        ring(at, 492, 0.85, 0.56)
        ring(at, 492 * 2.42, 0.68, 0.27)
        ring(at, 492 * 3.73, 0.44, 0.13)
      }
      break
    case 'whistle':
      rub(0, .82, 1100, 6500, .32)
      for (let i = 0, phase = 0; i < out.length; i++) {
        const t = i / rate
        phase += 2 * Math.PI * (1280 + 420 * Math.min(1, t * 5) + 22 * Math.sin(t * 27)) / rate
        out[i] += Math.min(1, t * 7) * Math.min(1, (.85 - t) * 6) * (.65 * Math.sin(phase) + .1 * Math.sin(2 * phase))
      }
      break
    case 'cap':
      ring(0, 407, 0.059, 0.63)
      rub(0, 0.043, 370, 3800, 1.2)
      rub(0.011, 0.41, 2600, 9500, 0.6)
      glass(0.192 * vary(0.16), 0.27, 1.84, 0.177)
      glass(0.319, 0.12, 1.77, 0.087)
      break
    case 'shake':
      for (const t of [0, 0.144, 0.29, 0.44]) {
        rub(t, 0.168, 60, 740, 0.82, 0.38)
        drops(t + 0.036, 0.105, 7, 0.21, 0.51)
      }
      break
    case 'tap':
      wood(0, 0.54, 1.37)
      ring(0.006, 2223, 0.084, 0.14)
      rub(0.018, 0.33, 215, 2050, 0.42, 0.22)
      drops(0.03, 0.24, 13, 0.165)
      break
    case 'urgent':
      // An impatient signet ring on the table.
      for (const t of [0, 0.092, 0.235]) {
        wood(t, 0.63, 1.73)
        ring(t, 2364 * vary(0.05), 0.058, 0.18)
      }
      break
    case 'expired':
      // A chair pushed back, followed by its feet landing on the floor.
      rub(0, 0.33, 140, 1800, 0.7, 0.46)
      for (let i = 0; i < 10; i++) wood(0.026 * i, 0.21 * vary(0.43), 1.52 - 0.077 * i)
      wood(0.292, 0.82, 0.76)
      wood(0.363, 0.59, 0.71)
      break
    case 'fall':
      rub(0, 0.38, 48, 1200, 0.81, 0.2)
      wood(0.068, 1, 0.57)
      ring(0.072, 73, 0.37, 1.04)
      wood(0.196, 0.49, 0.63)
      glass(0.32, 0.39, 0.88)
      glass(0.53, 0.24, 0.91)
      break
    case 'page':
      rub(0, 0.136, 1260, 8100, 0.47, 0.53)
      rub(0.044, 0.211, 260, 3800, 0.71, 0.26)
      rub(0.136, 0.148, 97, 1770, 0.92, 0.1)
      break
  }
  let peak = 0
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]))
  // Fade the last 8 ms even if the longest randomized decay hits the buffer edge.
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, (out.length - 1 - i) / 192) / peak
  return buffer
}

const voices = new Set()
const props = new Map()
let owner
export function quietFoley() {
  for (const voice of voices) {
    voice.stop()
    // Disconnect immediately even if the context is suspended on tab hide.
    voice.onended()
  }
  for (const prop of props.values()) prop.next = 0
}

// True means this cue belongs here, even if audio is unavailable or gated.
// Unrelated music, speech, real recordings and timing cues stay with the mixer.
export function foley(ctx, key, volume = 1, who, listener) {
  if (!Object.hasOwn(cues, key)) return false
  if (ctx?.state !== 'running' || !(volume > 0)) return true
  if (owner !== ctx) {
    quietFoley()
    props.clear()
    owner = ctx
  }
  const [duration, interval, peak] = cues[key]
  let prop = props.get(key)
  if (prop && prop.next > ctx.currentTime) return true
  let pan = 0,
    muffled = false
  if (who && listener && Number.isFinite(who.x) && Number.isFinite(who.z)) {
    const x = who.x - listener.x,
      z = who.z - listener.z
    const angle = listener.orbit || 0
    pan = clamp((x * Math.cos(angle) - z * Math.sin(angle)) * 0.28, -0.78, 0.78)
    muffled = acrossWall(listener, who)
    volume *= Math.max(0.42, 1 - Math.hypot(x, z) * 0.046) * (muffled ? 0.54 : 1)
  }
  if (volume < 0.02 || voices.size >= 6) return true
  if (!prop) {
    prop = { samples: [], index: 0 }
    props.set(key, prop)
  }
  prop.next = ctx.currentTime + interval
  const voice = ctx.createBufferSource()
  voice.buffer = prop.samples[prop.index] ??= render(ctx, key, duration)
  prop.index = 1 - prop.index
  voice.playbackRate.value = vary(0.064)
  let output = ctx.createGain()
  output.gain.value = Math.min(volume, 1) * peak * vary(0.072)
  voice.connect(output)
  if (muffled) {
    const wall = ctx.createBiquadFilter()
    wall.type = 'lowpass'
    wall.frequency.value = 1270
    output = output.connect(wall)
  }
  if (pan && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    output = output.connect(stereo)
  }
  output.connect(ctx.destination)
  voices.add(voice)
  voice.onended = () => {
    voice.onended = null
    voice.disconnect()
    output.disconnect()
    voices.delete(voice)
  }
  voice.start()
  return true
}
