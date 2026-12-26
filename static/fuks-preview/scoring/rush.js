import { wallIntensity } from './eks.mjs'
import { clamp } from './map.mjs'

// A pair of soft, pitched thuds. Schedule both envelopes against the audio
// clock so an expensive frame can't turn the heartbeat into a single strike.
function pulse(ctx, bus, at, hz, level) {
  const osc = ctx.createOscillator(),
    gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(hz, at)
  osc.frequency.exponentialRampToValueAtTime(hz * 0.49, at + 0.13)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.linearRampToValueAtTime(level, at + 0.011)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18)
  osc.connect(gain).connect(bus)
  osc.start(at)
  osc.stop(at + 0.2)
}

const edge = document.createElement('div')
edge.id = 'rushEdges'
edge.hidden = true
document.getElementById('world').after(edge)
let bus,
  next = 0,
  last = -Infinity
export const rush = {
  reset() {
    edge.hidden = true
    if (bus) {
      bus.disconnect()
      bus = null
    }
    next = 0
    last = -Infinity
  },
  update(n, ctx, muted, reduced) {
    const force = n.eks ? wallIntensity(n.eks, n.t) : clamp((n.director.intensity - 0.44) / 0.56)
    if (!force || n.phase !== 'play' || (n.cantus && !n.eks)) {
      if (!edge.hidden || bus) this.reset()
      return
    }
    const interval = 60 / (77 + force * (n.eks ? 78 : 57))
    if (n.t >= next) {
      next = n.t + interval
      last = n.t
      if (!muted && ctx?.state === 'running') {
        if (!bus) {
          bus = ctx.createGain()
          bus.connect(ctx.destination)
        }
        const now = ctx.currentTime
        const level = n.eks ? 0.075 + force * 0.15 : force * (n.charge || n.pouring >= 0 ? 0.08 : 0.145)
        pulse(ctx, bus, now, 115, level)
        pulse(ctx, bus, now + 0.155, 141, level * 0.64)
      }
    }
    // Leave the central play area, timing meters and labels untouched.
    const age = n.t - last
    const beat = reduced ? 0 : Math.max(0, 1 - age * 8, 0.57 - Math.abs(age - 0.16) * 6)
    edge.hidden = false
    edge.style.opacity = (force * (0.36 + 0.6 * beat)).toFixed(2)
  },
}
