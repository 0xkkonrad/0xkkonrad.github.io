import { angle, clamp, distance } from './map.mjs'
import { dashCooldown, dashDuration, walkSpeed } from './physics.mjs'
import { lowerDrink } from './sobriety.mjs'

export const door = { x: 0, z: 1.65, y: 1.2, reach: 1.48, verb: 'Do sali' }
export const bench = { x: -0.5, z: 16.4, y: 1, reach: 2, verb: 'Odpocznij' }
export const tripod = { x: 3.65, z: 12.6, y: 1.42, reach: 2.1, verb: 'Aparat' }
export const trees = [
  [-2.85, 16.65, 1.28],
  [-6.6, 6.8, 1],
  [6.9, 3.5, 0.81],
  [6.8, 15, 1.1],
]
export const ground = (z) => -0.067 * z
export const path = (z) => (z < 3 || z > 15 ? 0 : 4.1 * Math.sin((Math.PI * (z - 3)) / 12))

const trunks = [...trees, [tripod.x, tripod.z, 0.92]]
export function gardenBounds(p) {
  p.x = clamp(p.x, -7.5, 7.5)
  p.z = clamp(p.z, Math.abs(p.x) < 1.9 ? 1.75 : 0.82, 17.45)
  for (const [x, z, size] of p.zoom ? trees : trunks) {
    const d = Math.hypot(p.x - x, p.z - z)
    if (d >= size * 0.68) continue
    const a = Math.atan2(p.z - z, p.x - x)
    p.x = x + size * 0.68 * Math.cos(a)
    p.z = z + size * 0.68 * Math.sin(a)
  }
  if (Math.abs(p.x - bench.x) < 1.62 && Math.abs(p.z - bench.z) < 0.66) p.z = bench.z + (p.z > bench.z ? 0.66 : -0.66)
}

// This clock belongs to the walk. No orders, traffic, guests or service timers
// are advanced here. Only a completed rest can affect the waiting night.
export function stroll() {
  return {
    outside: true,
    p: { x: 0, z: 3.25, vx: 0, vz: 0, spin: 0, speed: 0, yaw: Math.PI, orbit: 0, nextDash: 0, dashUntil: 0 },
    t: 0,
    phase: 'play',
    hands: [null, null],
    gestures: [null, null],
    pouring: -1,
    impairment: 0,
    lostAt: Infinity,
  }
}
export function rest(walk) {
  if (walk.recovery || distance(walk.p, bench) > bench.reach) return
  walk.recovery = { type: 'sofa', at: walk.t, total: 4 }
  Object.assign(walk.p, {
    x: bench.x,
    z: bench.z - 0.66,
    yaw: 0,
    orbit: 0,
    spin: 0,
    speed: 0,
    vx: 0,
    vz: 0,
    dashUntil: 0,
  })
}
export function stepGarden(walk, n, dt, input) {
  const { p } = walk
  const burst = input.dash
  if (walk.recovery && (burst || input.x || input.forward)) walk.recovery = null
  // Subdivide long frames for the narrow tripod legs and the end of a dash.
  const steps = Math.ceil(dt * 60)
  for (let i = 0; i < steps; i++) {
    const h = dt / steps
    const request = i === 0 && burst ? burst : input.held && input
    if (request && (request.x || request.forward) && p.nextDash <= walk.t) {
      const length = Math.hypot(request.x, request.forward)
      p.dashX = request.x / length
      p.dashZ = -request.forward / length
      p.dashUntil = walk.t + dashDuration
      p.nextDash = walk.t + dashCooldown
    }
    const dash = p.dashUntil > walk.t
    const x = dash ? p.dashX : input.x,
      z = dash ? p.dashZ : -input.forward
    const scale = (dash ? 9.8 : walkSpeed(0)) / Math.max(1, Math.hypot(x, z))
    p.spin = x || z ? angle(Math.atan2(x, -z) - p.yaw) * 15 : 0
    p.yaw += p.spin * h
    const ox = p.x,
      oz = p.z
    p.x += x * scale * h
    p.z += z * scale * h
    gardenBounds(p)
    p.vx = (p.x - ox) / h
    p.vz = (p.z - oz) / h
    p.speed = Math.hypot(p.vx, p.vz)
    walk.t += h
  }
  if (walk.recovery && walk.t - walk.recovery.at >= walk.recovery.total) {
    lowerDrink(n)
    walk.recovery = null
  }
  const obj = [door, bench, tripod].find((item) => distance(p, item) <= item.reach)
  walk.aim = obj && { obj, type: 'outside', verb: walk.recovery ? 'Wstań' : obj.verb }
}

export function gardenLens() {
  // A three-quarter view from the tripod, taking in both eaves and path.
  return { x: tripod.x, z: tripod.z, y: 1.46, yaw: Math.atan2(tripod.x, tripod.z), pitch: 0.265, zoom: 1 }
}
