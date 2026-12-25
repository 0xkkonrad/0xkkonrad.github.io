import { open } from './curve.mjs'
import { angle, aisleClear, clamp, distance, stopRadius } from './map.mjs'
import { choose, nextOpportunity } from './rules.mjs'

const homeWait = 4

// An impatient guest walks to the near side of the kitchen doorway. Keep
// the opposite lane open, including its bend around the end of the tables.
function complain(n) {
  if (n.served < 2 || n.t < n.nextComplaint || n.t < n.director.recoverUntil || n.story || n.charge) return
  const spill = n.puddles.find((o) => o.leak)
  for (const g of n.waiting) {
    const o = g.order
    if (o.walked || o.soberOnly || o.end - n.t < 2.4 || !g.present || g.glass || g.blocking || g.closingWindow) continue
    if (o.level !== 2 && !(spill && o.draining)) continue
    if (g.id < 3 || Math.abs(Math.abs(g.seatX) - 2) > 1.2 || g.sleepUntil > n.t || distance(n.p, g) < 1.35) continue
    const lane = 2 * Math.sign(g.seatX)
    if ((spill && Math.sign(spill.x) !== Math.sign(lane)) || !aisleClear(n, lane) || !aisleClear(n, -lane)) continue
    o.walked = true
    g.walkYaw = g.look
    g.walkSpeed = g.walkPhase = 0
    g.blocking = g.stand = true
    g.roaming = { angry: true, lane, endZ: 6.78, progress: 0, start: n.t + 0.45, speed: 1.6 }
    n.roamer = g
    n.nextComplaint = n.t + 24
    n.director.strollAt = n.t
    n.say(g, 'Sam pójdę do kuchni!', 2)
    n.director.mark(n, 'Młyn', 'Gość idzie do kuchni')
    return
  }
}

// A guest leaves a long table to visit a neighbour. Choose the aisle while the
// fuks can still change course at one of its ends. The other route stays clear.
function invite(n) {
  const d = n.director
  if (
    n.served < 3 ||
    n.t < n.nextStroll ||
    n.t < d.recoverUntil ||
    n.t - d.blockAt < 8 ||
    n.patience < 32 ||
    d.heat > 0.96 ||
    n.story ||
    d.invitation ||
    n.charge ||
    n.recovery ||
    n.prep ||
    n.pouring >= 0
  )
    return
  const outbound = n.p.z > 4.25 && n.p.vz < -0.3 && n.hands.some(Boolean)
  const returning = n.p.z < 0.8 && n.p.vz > 0.5 && n.t - d.deliveredAt < 9
  if (!outbound && !returning) return
  if (n.people.some((g) => g.order && g.order.end - n.t < 11) || !aisleClear(n, -2) || !aisleClear(n, 2)) return

  const preferred = Math.abs(n.p.x) > 0.5 ? Math.sign(n.p.x) * 2 : n.helper.x > 0 ? -2 : 2
  const nearby = n.people.filter(
    (g) =>
      g.present &&
      g.id >= 3 &&
      Math.abs(Math.abs(g.seatX) - 2) < 1.2 &&
      !g.stand &&
      !g.order &&
      !g.blocking &&
      !g.glass &&
      !g.dropped &&
      g.sleepUntil <= n.t &&
      !n.empties.some((e) => e.guest === g) &&
      g.buzz < 2 &&
      g.cool <= n.t &&
      Math.abs(n.p.z - g.z) > 3,
  )
  if (!nearby.length) return
  const lane = nearby.some((g) => Math.sign(g.seatX) === Math.sign(preferred)) ? preferred : -preferred
  const candidates = nearby.filter((g) => Math.sign(g.seatX) === Math.sign(lane))
  const g = choose(n, 'visit', nextOpportunity(n, 'visit'), candidates)
  const tempo = d.tempo(n)
  d.strollAt = n.t
  n.nextStroll = n.t + 16 - 6 * tempo
  g.walkYaw = g.look
  g.walkSpeed = g.walkPhase = 0
  g.blocking = g.stand = true
  g.roaming = { lane, endZ: g.z < 0 ? 2.15 : -1, progress: 0, start: n.t + 0.65, speed: 1.24 + 0.42 * tempo }
  n.roamer = g
  n.say(g, g.rank === 'filister' ? 'Dawniej było tu więcej miejsca!' : 'Przepuść mnie, fuksie! Idę wznieść toast!', 2.1)
  d.mark(n, 'Młyn', 'Gość w przejściu')
}

export function updateRoaming(n, dt) {
  // Only run invitation checks at the cadence of the director.
  if (!n.roamer) {
    if (n.t < n.strollCheck) return
    n.strollCheck = n.t + 0.1
  }
  const teaching = n.people.some(
    ({ order }) =>
      order?.lesson && (n.served < 5 || order.soberOnly || !n.hands.some((m) => m && m.kind === order.kind && m.fill >= 0.66)),
  )
  const busy = n.block || n.eks || n.cantus || n.singer || n.toasting || teaching || n.empties.some((e) => e.slide)
  if (!n.roamer) {
    if (!busy && (open(n, 'stroll') || n.puddles.some((o) => o.leak))) {
      complain(n)
      if (!n.roamer && open(n, 'stroll')) invite(n)
    }
    return
  }
  const g = n.roamer,
    trip = g.roaming
  // Turn back rather than teleporting into the chair if another event begins.
  // Finishing a delivery ends the outgoing detour. A guest who only
  // started walking on the return trip should still take his full walk.
  const delivered = trip.angry
    ? !g.order
    : n.director.deliveredAt > n.director.strollAt && !n.hands.some(Boolean) && Math.abs(n.p.z) < 6.35
  const across = Math.abs(trip.lane - g.seatX)
  const total = across + Math.abs(trip.endZ - g.seatZ)
  const at = (u) => {
    const z = g.seatZ + Math.sign(trip.endZ - g.seatZ) * Math.max(0, u - across)
    const bend = trip.angry ? Math.sign(trip.lane) * clamp((z - 3.75) / 2.6) : 0
    return { x: g.seatX + Math.sign(trip.lane - g.seatX) * Math.min(u, across) - bend, z }
  }
  // He stops at the rim of glass or beer in his own lane, as the fuks does.
  const blocked = (u) => {
    const ahead = at(clamp(u, 0, total))
    const debris = (o) => distance(ahead, o) < stopRadius && distance(ahead, o) < distance(g, o)
    return n.shards.some(debris) || n.puddles.some(debris)
  }
  const debrisAhead = !trip.returning && blocked(trip.progress + trip.speed * dt)
  if (busy || !aisleClear(n, -trip.lane) || delivered || debrisAhead) {
    trip.yielding = trip.returning = true
    trip.start = n.t
  }
  const speed = trip.yielding ? 2.1 : trip.speed
  if (trip.angry && !trip.returning && (n.charge?.obj === g || trip.arrived)) {
    g.walkSpeed = 0
    return
  }
  // On the way home he waits there for a cleanup, then steps over it to reach his chair.
  if (trip.returning && n.t >= trip.start && blocked(trip.progress - speed * dt)) {
    trip.waitFrom ??= n.t
    if (n.t - trip.waitFrom < homeWait) {
      g.walkSpeed = 0
      return
    }
  }
  const step = n.t < trip.start ? 0 : (trip.returning ? -1 : 1) * speed * dt
  const next = clamp(trip.progress + step, 0, total)
  const { x, z } = at(next)
  const near = Math.hypot(n.p.x - x, n.p.z - z)
  if (!trip.returning && near < 0.9 && near < distance(n.p, g)) {
    if (!trip.angry) trip.returning = true
    g.walkSpeed = 0
    return
  }
  g.walkSpeed = Math.abs(next - trip.progress) / dt
  g.walkPhase += Math.PI * Math.abs(next - trip.progress)
  const yaw = g.walkSpeed ? Math.atan2(x - g.x, z - g.z) : (Math.sign(trip.lane - g.seatX) * Math.PI) / 2
  g.walkYaw += clamp(angle(yaw - g.walkYaw), -7 * dt, 7 * dt)
  g.x = x
  g.z = z
  trip.progress = next
  if (next === total && !trip.returning) {
    if (trip.angry) {
      trip.arrived = true
      return
    }
    trip.returning = true
    trip.start = n.t + 0.45
  } else if (!next && trip.returning) {
    n.roamer = g.roaming = null
    g.blocking = g.stand = false
    g.walkSpeed = 0
    g.cool = Math.max(g.cool, n.t + 1)
  }
}
