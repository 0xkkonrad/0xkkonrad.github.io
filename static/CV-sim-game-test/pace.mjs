import { clamp } from './map.mjs'

// A good rush should change the next invitation, never a ticket already in play.
// Measure outcomes over the last 42 seconds of service. Songs and the wall
// ritual are breaks in service, so they don't age out a run of good deliveries.
export class ServicePace {
  constructor() {
    this.samples = []
    this.form = 0
    this.time = 0
    this.previous = 0
    this.last = -Infinity
  }

  record(value, handoff = false) {
    this.samples.push({ time: this.time, value, handoff })
  }

  // Three personal handoffs span at least one refill or a trip to the counter.
  // A single fast pair is a weak predictor of a player's next round trip.
  get tripSeconds() {
    const s = this.samples
    if (s.length < 3 || !s.at(-1).handoff || !s.at(-2).handoff || !s.at(-3).handoff) return Infinity
    return s.at(-1).time - s.at(-3).time
  }

  delivery(n, order, perfect, mug) {
    const spare = clamp((order.end - n.t) / order.limit)
    const timing = (perfect ? 0.12 : 0) + (mug.perfect ? 0.08 : 0)
    const quickPair = this.time - this.last <= 5.5
    this.last = this.time
    const efficiency = (quickPair ? 0.15 : 0) + (n.clean >= 2 || n.slots.some((s) => s.m) ? 0.06 : 0)
    // Judge a solid delivery against the new, shorter clock. A pass at
    // half time is still good service, even without a perfect timing bonus.
    this.record(clamp((spare - 0.44) * 2.25 + timing + efficiency, -1, 1), true)
  }

  update(n) {
    const elapsed = clamp(n.t - this.previous, 0, 0.35)
    this.previous = n.t
    if (n.eks || n.cantus || n.toasting || n.phase !== 'play') return
    this.time += elapsed
    while (this.samples.length && this.samples[0].time < this.time - 42) this.samples.shift()
    // One lucky delivery is weak evidence. Losses bring relief faster than
    // successes bring pressure. Smooth the signal as old observations expire.
    let total = 0,
      weight = 0
    for (const sample of this.samples) {
      const w = 1 - (0.6 * (this.time - sample.time)) / 42
      total += w * sample.value
      weight += w
    }
    const target = clamp(total / Math.max(2, weight), -1, 1)
    this.form += (target - this.form) * (1 - Math.exp(-elapsed / (target < this.form ? 1.45 : 3.2)))
  }

  tempo(n) {
    // Early success, even at ordinary timing, earns a busier room. A
    // negative streak can still take that pressure back off immediately.
    const base = n.pace
    const experience = (1 - base) * 0.32 * Math.min(1, n.served / 10)
    const bold = n.impairment === 2 ? 0.18 * clamp(this.form * 3) : 0
    const boost = this.form > 0 ? this.form * 0.61 * Math.min(1, n.served / 4) : this.form * 0.48
    return clamp(base + experience + bold + boost, base * 0.55, 1)
  }
}

// Drives the room mix, edge colour and heartbeat. A nearly expired order
// can be tense even when it is the only one left.
export function excitement(n, queue, pressure) {
  if (n.eks || n.cantus || n.phase !== 'play') return 0
  const deadline = queue.length ? clamp(1 - (queue[0].order.end - n.t) / 11) : 0
  const fastCarry = n.p.speed > 5 && n.hands.some(Boolean)
  const urgency = queue.length ? clamp((42 - n.patience) / 42) : 0
  return clamp(
    Math.max(pressure + (fastCarry ? 0.08 : 0), deadline * 0.86 + 0.14, urgency * 0.82) +
      (n.block ? 0.07 : 0) +
      (queue.some((g) => g.order.round) ? 0.12 : 0) +
      (n.empties.some((e) => e.slide) ? 0.09 : 0),
  )
}
