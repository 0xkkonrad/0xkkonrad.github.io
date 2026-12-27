import { angle, clamp, distance } from './map.mjs'
import { dashCooldown, dashDuration, walkSpeed } from './physics.mjs'
import { lowerDrink } from './sobriety.mjs'

export const door = { x: 0, z: 1.65, y: 1.2, reach: 1.48, verb: 'Do sali' }
export const bench = { x: -0.5, z: 16.4, y: 1, reach: 2, verb: 'Odpocznij' }
export const tripod = { x: 3.65, z: 12.6, y: 1.42, reach: 2.1, verb: 'Aparat' }
export const fountain = { x: 0, z: -17.5, y: 1.65, reach: 3.45, verb: 'Wrzuć grosz' }
export const bell = { x: 0, z: -25.4, y: 1.5, reach: 2.05, verb: 'Zadzwoń' }
export const concertBeat = .21
export const concertSeconds = 40 * concertBeat
export const bust = { x: 7.52, z: -12.65 }
export const snowdrift = { x: 1.39, z: 4.35, y: 0.35, reach: 2.01, verb: 'Ulep śnieżkę', winter: true }
export const snowmen = [[-2.75, 1.66], [-7.5, -15.3]].map(([x, z]) => ({
  x, z, y: 1.36, reach: 1.95, verb: 'Ukłon', winter: true,
}))
export const fixtures = [door, bench, tripod, fountain, bell, snowdrift, ...snowmen]
export const basins = [fountain, { x: -12, z: -15 }, { x: 12, z: -15 }]
// On the outer lip of the little lily bowl, out of sight of the main path.
const rim = Math.PI / 5
export const goldenOpener = {
  x: basins[1].x + 1.38 * Math.sin(rim), z: basins[1].z + 1.38 * Math.cos(rim),
  y: 0.53, yaw: rim, reach: 1.15,
}
export const trees = [
  [-2.85, 16.65, 1.28],
  [-7.8, 10.1, 1],
  [6.25, 5.55, 0.81],
  [6.8, 15, 1.1],
  [-12.9, 12.2, 1.37],
  [12.5, 9.8, 1.06],
  [14.3, 1, 1.25],
  [-13.6, -2.4, 1.23],
  [-12.9, -9, 0.9],
  [13.1, -8.7, 1.2],
  [-14.45, -21.2, 1.16],
  [14.56, -22.2, 1.2],
  [-9.1, -26.68, 0.95],
  [10.4, -26.3, 1.23],
]
export const ground = (z) => -0.067 * z
const firstStep = 2.47
// The eight treads rise 19.5 cm for every 19.4 cm toward the house.
export const footHeight = ({ p, onSteps }) => onSteps ? Math.max(ground(p.z), 2.2 - p.z) : ground(p.z)
export const path = (z) => (z < 3 || z > 15 ? 0 : 4.1 * Math.sin((Math.PI * (z - 3)) / 12))

const obstacles = [
  [bust.x, bust.z, 0.92],
  ...trees.map(([x, z, size]) => [x, z, size * 0.68]),
  ...basins.map((b) => [b.x, b.z, b === fountain ? 2.58 : 1.69]),
  ...Array.from({ length: 8 }, (_, i) => {
    const a = (i + 0.5) * Math.PI / 4
    return [bell.x + Math.sin(a) * 3.1, bell.z + Math.cos(a) * 3.1, 0.38]
  }),
  [bell.x, bell.z, 0.62],
  [tripod.x, tripod.z, 0.62],
]
const winterObstacles = [...obstacles, ...snowmen.map(({ x, z }) => [x, z, 0.86])]
// One continuous plot. The rear elevation and both side walls are solid
// for the fuks, the free camera and routes picked on the touchscreen.
export function gardenBounds(p, winter = p.winter) {
  p.x = clamp(p.x, -16.45, 16.45)
  p.z = clamp(p.z, -29.42, 17.45)
  if (Math.abs(p.x) < 7.08 && p.z > -8.18 && p.z < 0.82) {
    const side = 7.08 - Math.abs(p.x)
    if (side < Math.min(p.z + 8.18, 0.82 - p.z)) p.x = Math.sign(p.x) * 7.08
    else p.z = p.z < -3.68 ? -8.18 : 0.82
  }
  if (Math.abs(p.x) < 1.9 && p.z >= 0.82 && p.z < firstStep) p.z = firstStep
  for (const [x, z, radius] of winter ? winterObstacles : obstacles) {
    if (p.zoom && x === tripod.x) continue
    if (Math.abs(p.x - x) > radius || Math.abs(p.z - z) > radius) continue
    const d = Math.hypot(p.x - x, p.z - z)
    if (d >= radius) continue
    const a = Math.atan2(p.z - z, p.x - x)
    p.x = x + radius * Math.cos(a)
    p.z = z + radius * Math.sin(a)
  }
  if (Math.abs(p.x - bench.x) < 1.62 && Math.abs(p.z - bench.z) < 0.66) p.z = bench.z + (p.z > bench.z ? 0.66 : -0.66)
}

// Keep the follow camera on the same side of the house as the player
// without turning the stick when the path rounds a corner.
export function cameraDistance(p, offset) {
  let near = 0, far = offset
  for (const [pos, velocity, min, max] of [
    [p.x, Math.sin(p.orbit), -7.04, 7.04],
    [p.z, Math.cos(p.orbit), -8.08, 0.78],
  ]) {
    if (Math.abs(velocity) < 1e-8) {
      if (pos < min || pos > max) return offset
      continue
    }
    const a = (min - pos) / velocity, b = (max - pos) / velocity
    near = Math.max(near, Math.min(a, b))
    far = Math.min(far, Math.max(a, b))
  }
  return far > near ? near : offset
}
export function visibleFixture(p, obj) {
  if (obj.winter && !p.winter) return false
  const gap = distance(p, obj)
  const orbit = Math.atan2(obj.x - p.x, obj.z - p.z)
  return gap < 14 && cameraDistance({ x: p.x, z: p.z, orbit }, gap) === gap
}

export function discover(walk, obj) {
  if (obj !== bell && obj !== fountain && !(walk.winter && obj?.winter)) return
  if (distance(walk.p, obj) > obj.reach) return
  const { p } = walk
  p.yaw = Math.atan2(obj.x - p.x, p.z - obj.z)
  if (obj === snowdrift) {
    if (walk.snowball) return
    walk.snowball = true
    walk.aim = null
    walk.effect?.('ready', 1)
    return
  }
  if (snowmen.includes(obj)) {
    walk.snowSalute = { obj, at: walk.t }
    walk.effect?.('flourish', 3)
    return
  }
  if (obj === fountain) {
    walk.coin = { at: walk.t, x: p.x, z: p.z, toss: (walk.coin?.toss || 0) + 1 }
    walk.effect?.('ready', 1)
    return
  }
  walk.concertAt = walk.t
  walk.rings = (walk.rings || 0) + 1
  if (walk.rings === 3) {
    walk.rings = 0
    walk.conductAt = walk.t
    walk.windowShot = true
  }
  if (!walk.afterparty) return
  // Only walkers on this side of the house can hear the pavilion.
  const singers = (walk.visitors || []).filter(g => g.present && distance(g, bell) <= 14).sort((a, b) => a.x - b.x)
  for (const [i, guest] of singers.entries()) {
    walk.choirUntil = guest.chorusUntil = walk.t + concertSeconds
    if (guest.roaming.approach) continue
    const side = i ? 1 : -1
    // Enter through the side bays, leaving the central path for the fuks.
    const spot = { x: side * 1.55, z: bell.z - .48 }
    if (guest.z < -23) guest.roaming.approach = spot
    else {
      const post = { x: side * 2.04, z: -22.86, next: spot }
      guest.roaming.approach = guest.z > -17.5 ? { x: side * 3.65, z: -17.5, next: post } : post
    }
  }
}

// Floor taps can land across a basin or beyond the corner of the house.
// Find a walkable approach only on a tap, then skip intermediate points
// whenever the next straight segment is clear.
function clear(x, z, winter) {
  const p = { x, z }
  gardenBounds(p, winter)
  return Math.abs(x - p.x) + Math.abs(z - p.z) < 0.001
}
function clearLine(a, b, winter) {
  const steps = Math.ceil(distance(a, b) / 0.18)
  for (let i = 1; i <= steps; i++) {
    if (!clear(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps, winter)) return false
  }
  return true
}
export function gardenRoute(p, goal) {
  if (!goal) return null
  if (!goal.reach) gardenBounds(goal, p.winter)
  if (clearLine(p, goal, p.winter)) return goal
  const frontier = [{ x: Math.round(p.x * 2) / 2, z: Math.round(p.z * 2) / 2 }]
  const visited = new Set()
  for (const here of frontier) {
    if (distance(here, goal) <= (goal.reach || 0.5)) {
      let next = goal
      for (let step = here; step; step = step.previous) {
        if (step === here || !clearLine(step.previous || p, next, p.winter)) next = { x: step.x, z: step.z, next }
        if (clearLine(p, next, p.winter)) return next
      }
      return next
    }
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
      const x = here.x + dx, z = here.z + dz, key = x * 256 + z * 2
      if (visited.has(key) || !clear(x, z, p.winter)) continue
      visited.add(key)
      frontier.push({ x, z, previous: here })
    }
  }
  return null
}

// This clock belongs to the walk. No orders, traffic, guests or service timers
// are advanced here. Finds and a completed rest carry back into the hall.
export function stroll(winter = false, arrival = false, hasOpener = false) {
  // Start near the lower bend, looking straight at the steps. Forward on the
  // stick follows the camera, so the first push takes you towards the door.
  const z = arrival ? 13.5 : 3.25
  const x = arrival ? path(z) : 0
  const orbit = Math.atan2(x - door.x, z - door.z)
  return {
    outside: true,
    arrival,
    winter,
    hasOpener,
    snowball: false,
    p: { winter, x, z, vx: 0, vz: 0, spin: 0, speed: 0, yaw: arrival ? -orbit : Math.PI, orbit, nextDash: 0, dashUntil: 0 },
    t: 0,
    concertAt: -Infinity,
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
    // Enter between the handrails from the path. Backing down lets the
    // player keep exploring, and walking past the stairs never starts play.
    if (walk.onSteps || (oz >= firstStep && p.z < firstStep && Math.abs(p.x) < 1.16)) {
      p.x = clamp(p.x, -1.16, 1.16)
      walk.onSteps = p.z < firstStep
      if (p.z <= 1.05) {
        walk.entered = true
        return
      }
    } else gardenBounds(p)
    if (!walk.hasOpener && distance(p, goldenOpener) <= goldenOpener.reach) {
      walk.hasOpener = n.hasOpener = true
      walk.openerAt = walk.t
      walk.effect?.('ready', 1)
    }
    p.vx = (p.x - ox) / h
    p.vz = (p.z - oz) / h
    p.speed = Math.hypot(p.vx, p.vz)
    walk.t += h
  }
  if (walk.recovery && walk.t - walk.recovery.at >= walk.recovery.total) {
    lowerDrink(n)
    walk.recovery = null
  }
  if (walk.rings && distance(p, bell) > 5.5) walk.rings = 0
  if (walk.windowShot && (walk.t - walk.conductAt >= 3.2 || input.x || input.forward || burst)) walk.windowShot = false
  // The character rig expects a blend weight for his answering wave.
  if (walk.snowSalute) {
    const age = walk.t - walk.snowSalute.at
    walk.salute = walk.winter ? clamp(Math.min(age / 0.2, (1.3 - age) / 0.39)) : 0
    if (!walk.winter || age >= 2.6) walk.snowSalute = null
  }
  const obj = fixtures.find((item) =>
    (!item.winter || walk.winter) && !(item === snowdrift && walk.snowball) && distance(p, item) <= item.reach)
  walk.aim = obj && { obj, type: 'outside', verb: walk.recovery ? 'Wstań' : obj.verb }
}

export function gardenLens() {
  // A three-quarter view from the tripod, taking in both eaves and path.
  return { x: tripod.x, z: tripod.z, y: 1.46, yaw: Math.atan2(tripod.x, tripod.z), pitch: 0.265, zoom: 1 }
}
