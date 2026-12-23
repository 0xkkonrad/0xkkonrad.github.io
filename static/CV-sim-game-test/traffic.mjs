import { angle, aisleClear, clamp, distance } from './map.mjs'
import { choose, nextOpportunity } from './rules.mjs'

// A guest leaves a long table to visit a neighbour. Choose the aisle while the
// fuks can still change course at one of its ends. The other route stays clear.
function invite(n) {
  const d = n.director
  if (
    n.served < 4 ||
    n.t < n.nextStroll ||
    n.t < d.recoverUntil ||
    n.t - d.blockAt < 12 ||
    n.patience < 45 ||
    d.heat > 0.73 ||
    n.story ||
    d.invitation ||
    n.charge ||
    n.recovery ||
    n.prep ||
    n.pouring >= 0
  )
    return
  const outbound = n.p.z > 5.2 && n.p.vz < -0.5 && n.hands.some(Boolean)
  const returning = n.p.z < -2.35 && n.p.vz > 0.5 && n.t - d.deliveredAt < 9
  if (!outbound && !returning) return
  if (n.people.some((g) => g.order && (g.order.round || g.order.end - n.t < 14)) || !aisleClear(n, -2) || !aisleClear(n, 2))
    return

  const lane = n.helper.x > 0 ? -2 : 2
  const candidates = n.people.filter(
    (g) =>
      g.present &&
      g.id >= 3 &&
      Math.abs(g.seatX - lane) < 1.2 &&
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
  if (!candidates.length) return
  const g = choose(n, 'visit', nextOpportunity(n, 'visit'), candidates)
  const tempo = d.tempo(n)
  n.nextStroll = n.t + 33 - 17 * tempo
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
  const busy = n.block || n.eks || n.cantus || n.people.some((g) => g.order?.lesson) || n.empties.some((e) => e.slide)
  if (!n.roamer) {
    if (!busy) invite(n)
    return
  }
  const g = n.roamer,
    trip = g.roaming
  // Turn back rather than teleporting into the chair if another event begins.
  if (busy || !aisleClear(n, -trip.lane)) {
    trip.yielding = trip.returning = true
    trip.start = n.t
  }
  const across = Math.abs(trip.lane - g.seatX)
  const total = across + Math.abs(trip.endZ - g.seatZ)
  const speed = trip.yielding ? 2.1 : trip.speed
  const step = n.t < trip.start ? 0 : (trip.returning ? -1 : 1) * speed * dt
  const next = clamp(trip.progress + step, 0, total)
  const x = g.seatX + Math.sign(trip.lane - g.seatX) * Math.min(next, across)
  const z = g.seatZ + Math.sign(trip.endZ - g.seatZ) * Math.max(0, next - across)
  const near = Math.hypot(n.p.x - x, n.p.z - z)
  if (!trip.returning && near < 0.9 && near < distance(n.p, g)) {
    trip.returning = true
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
    trip.returning = true
    trip.start = n.t + 0.45
  } else if (!next && trip.returning) {
    n.roamer = g.roaming = null
    g.blocking = g.stand = false
    g.walkSpeed = 0
    g.cool = n.t + 1
  }
}
