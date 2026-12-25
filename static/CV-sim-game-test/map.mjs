// Positions in metres. North (negative Z) is the green room.
import { affiliation, isFilister } from './regalia.mjs'
import { canCarry, drinks, drinkHand, riskyHand, storageHand } from './service.mjs'
const PI = Math.PI
export const rows = [-4, 0, 4]
// Each pad has its own walk-up lane. Keep the two end positions inside
// the player's bounds, clear of the syrup bottle on the right.
export const counter = { x: -4.54, z: 10.14, width: 4.18, depth: 1.78, spacing: 1.04 }
export const coasters = Array.from({ length: 4 }, (_, i) => ({
  x: counter.x + (i - 1.5) * counter.spacing,
  z: counter.z,
  y: 1.2,
}))
// The syrup bottle has its own keyboard zone. A deliberate click from
// alongside it can still reach a specific drink on the counter.
export const canReachCounter = (p) => p.x >= -6.64 && p.x < -2.04 && p.z > 7.3 && p.z < 11.38
export const atCounter = (p) => p.x < -2.65 && canReachCounter(p)

export const stations = {
  tap: drinks[0],
  window: { x: -6.31, z: -4.65, y: 1.55, reach: 1.65 },
  mirror: { x: 6.28, z: -7.76, y: 1.48, reach: 1.75 },
  cupboard: { x: 6.11, z: 7.72, y: 1.1, reach: 1.58 },
  sink: { x: 3.86, z: 9.57, y: 1.24, reach: 2.25 },
  sofa: { x: -4.7, z: -10.51, y: 0.85, reach: 1.75 },
  guestbook: { x: -2.03, z: -10.23, y: 1.26, reach: 1.75 },
  piano: { x: 6.04, z: -3.24, y: 1.19, reach: 2.3 },
  camera: { x: 6.22, z: -1.82, y: 1.42, reach: 1.65 },
  garden: { x: 6.23, z: 4.65, y: 1.4, reach: 1.8 },
  rapier: { x: -6.29, z: -3.35, y: 2, reach: 2.15 },
}
export const guests = [
  { x: -1.61, z: -5.68, look: 0, model: 0, role: 'olderman' },
  { x: 0, z: -5.68, look: 0, model: 1, role: 'filister' },
  { x: 1.61, z: -5.68, look: 0, model: 2, role: 'barwiarz' },
]
// Seat the two old friends across the aisle, close enough to start an argument.
const faces = [3, 7, 10, 4, 11, 8, 6, 5, 12, 13, 14, 15, 16, 17]
for (const x of rows)
  for (const z of x === 0 ? [-1, 0.68, 2.4] : [-0.76, 2.15]) {
    for (const s of [-1, 1]) {
      const model = faces.shift()
      const role = isFilister(model) ? 'filister' : model === 5 ? 'thirsty' : 'barwiarz'
      guests.push({ x: x + s * 0.855, z, look: (-s * PI) / 2, model, role })
    }
  }
guests.push({ x: 5.07, z: -3.96, look: 1.02, model: 18, role: 'pianist' })

for (const g of guests) {
  g.corporation = affiliation(g.model)
  g.rank = isFilister(g.model) ? 'filister' : 'barwiarz'
}
// x, z, width, depth, top. The same surfaces support collision and placing mugs.
export const tables = [
  [0, -4.88, 5.4, 1.08, 0.88],
  ...rows.map((x) => [x, 0.7, 1.04, 5.2, 0.88]),
  [0, 9.89, 6, 1.28, 1.07],
  [2.12, -8.87, 1.47, 0.73, 0.52],
]
export const solids = [
  ...tables,
  [stations.cupboard.x + .21, stations.cupboard.z, .56, 1.24],
  [-1.72, -6.7, 9.82, 0.22],
  [6, -6.7, 1.3, 0.22],
  [-4.18, 6.7, 4.92, 0.22],
  [4.18, 6.7, 4.92, 0.22],
  [6.22, -3.24, 0.8, 2.09],
  [stations.camera.x, stations.camera.z, 0.44, 0.46],
  [-6.23, 0.7, 0.63, 4.6],
  [2.12, -10.51, 3.55, 1.16],
  [-4.7, -10.51, 2.95, 1.16],
  [stations.guestbook.x, stations.guestbook.z, 1.41, 0.8],
  [-0.26, -9.27, 1.16, 2.6],
  [5.49, -9.66, 1.17, 2.07],
  [counter.x, counter.z, counter.width, counter.depth],
  [4.84, 10.05, 3, 1.24],
]
export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
// The orange outline marks the debris itself. The player's feet stop at
// its rim, just like they stop at the edge of a table.
export const hazardRadius = 0.62
export const stopRadius = hazardRadius + 0.225
// One pool every 1.3 m at most. Even their bounding discs fit in a 14 × 24 m area.
export const poolCapacity = 256
export function aisleClear(n, x) {
  if (n.roamer?.roaming.lane === x) return false
  const blocks = (o) => {
    if (o.z < -3.9 || o.z > 7.4) return false
    // Include the bend from the table end through the kitchen doors.
    const lane = x * (1 - 0.77 * clamp((o.z - 3.75) / 2.95))
    return Math.abs(lane - o.x) < stopRadius + 0.28
  }
  return !n.shards.some(blocks) && !n.puddles.some(blocks)
}
// Nobody stands behind the bar, so a broom cannot reach the strip along the back wall.
const [, barZ, barWidth, barDepth] = tables[4]
const behindBar = [0, (barZ - barDepth / 2 + 11) / 2, barWidth, 11 - barZ + barDepth / 2]
// A dropped mug can land inside a chair, a wall or a table leg. Move the
// debris to exposed floor near the landing point, within broom reach.
export function floorMark(pos, at) {
  const x = clamp(pos.x, -6.03, 6.03)
  const z = clamp(pos.z, -10.87, 10.87)
  const clear = (x, z) =>
    Math.abs(x) <= 6.03 &&
    Math.abs(z) <= 10.87 &&
    ![...solids, behindBar].some(([a, b, w, h]) => Math.abs(x - a) < w / 2 + 0.32 && Math.abs(z - b) < h / 2 + 0.32) &&
    !guests.some((g) => (g.x - x) ** 2 + (g.z - z) ** 2 < 0.69 ** 2)
  if (clear(x, z)) return { x, z, y: 0.12, at }
  for (let r = 0.22; r <= 4; r += 0.22) {
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      const candidate = { x: x + r * Math.cos(a), z: z + r * Math.sin(a), y: 0.12, at }
      if (clear(candidate.x, candidate.z) && !acrossWall(pos, candidate)) return candidate
    }
  }
  return { x, z, y: 0.12, at }
}
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export const bearing = (p, g) => angle(Math.atan2(g.x - p.x, p.z - g.z) - p.yaw)
export function acrossWall(p, g) {
  for (const [z, x, w] of [
    [6.7, 0, 1.72],
    [-6.7, 4.27, 1.17],
  ]) {
    if ((p.z - z) * (g.z - z) < 0 && Math.abs(p.x + ((g.x - p.x) * (z - p.z)) / (g.z - p.z) - x) > w) return true
  }
  return false
}
// The same floor footprint for every aspect ratio and graphics budget.
// Nearby faces stay available behind the shoulder. The hall walls block
// sight even when the renderer has cut one away to reveal the fuks.
export function inServiceView(p, g) {
  const x = g.x - p.x,
    z = g.z - p.z
  const orbit = p.orbit || 0
  const along = x * Math.sin(orbit) + z * Math.cos(orbit)
  const across = x * Math.cos(orbit) - z * Math.sin(orbit)
  return along >= -6.1 && along <= 3.65 && Math.abs(across) < 5.85 && !acrossWall(p, g)
}

export function collide(p, people, helper) {
  let contact = null
  function push(x, z, r, person) {
    const dx = p.x - x,
      dz = p.z - z,
      d = Math.hypot(dx, dz)
    if (d >= r) return
    // A shoulder scrape removes little forward momentum. Keep the strongest
    // normal contact, even if a single step touches two people.
    const normal = d ? -(p.vx * dx + p.vz * dz) / d : 0
    if (normal > (contact?.normal || 0)) contact = { person, normal }
    if (!d) {
      p.x += r
      return
    }
    p.x += (dx * (r - d)) / d
    p.z += (dz * (r - d)) / d
  }
  for (const a of people) if (a.present) push(a.x, a.z, a.stand ? 0.75 : 0.65, a)
  push(helper.x, helper.z, 0.54, helper)
  for (const [x, z, w, d] of solids) {
    const west = p.x - x + w / 2,
      east = x + w / 2 - p.x,
      north = p.z - z + d / 2,
      south = z + d / 2 - p.z
    const depth = Math.min(west, east, north, south)
    // A shove can carry the centre inside. Leave through the nearest face,
    // never across the whole table or along a wall.
    if (depth < 0) push(clamp(p.x, x - w / 2, x + w / 2), clamp(p.z, z - d / 2, z + d / 2), 0.225)
    else if (depth === west) p.x -= west + 0.225
    else if (depth === east) p.x += east + 0.225
    else if (depth === north) p.z -= north + 0.225
    else p.z += south + 0.225
  }
  p.x = clamp(p.x, -6.14, 6.14)
  p.z = clamp(p.z, -11, 11)
  return contact
}

// Mouse, keyboard and touch share the same reach and line-of-sight rules.
export const passReach = 3.45
export function reachFor(p, g, level = 0) {
  if (g.roaming?.angry) return passReach
  const bonus = level === 2 ? 1.45 : 0
  // A clear line down a table lets the server skip a trip down the aisle.
  if (g.id < 3 && Math.abs(p.z + 4.4) < 1.32) return 5.85 + bonus
  if (g.id >= 3 && g.id < 17 && Math.abs(p.x - Math.round(g.x / 4) * 4) < 1.86 && p.z < 4.96 && p.z > -3.5) return 5.65 + bonus
  return passReach
}
// Curve long passes onto the centre line of the recipient's table.
// Both the preview dots and the animated mug follow this path.
export function slidePoint(from, guest, end, u, long) {
  let x = from.x + (end.x - from.x) * u
  let z = from.z + (end.z - from.z) * u
  if (long) {
    let weight = clamp(Math.min(u / 0.26, (1 - u) / 0.24))
    weight = weight * weight * (3 - 2 * weight)
    if (guest.id < 3) z += (tables[0][1] - z) * weight
    else x += (Math.round(guest.seatX / 4) * 4 - x) * weight
  }
  return { x, z }
}
export function canSign(n) {
  return (
    n.phase === 'play' &&
    !n.toasting &&
    !n.eks &&
    !n.pendingEks &&
    !n.cantus &&
    !n.singer &&
    !n.charge &&
    !n.prep &&
    n.pouring < 0 &&
    !n.recovery
  )
}
export function canPhotograph(n) {
  return canSign(n) && !n.hands.some(Boolean)
}
function counterSlot(n, pointed) {
  // A click names the exact pad. Never turn a blocked pickup into a
  // deposit somewhere else or take a different drink behind the pointer.
  if (pointed) return pointed
  const deposit = storageHand(n) >= 0
  const take = n.hands.includes(null)
  const nearest = (x, occupied) => {
    let best
    for (const slot of n.slots) {
      if (occupied !== undefined && !!slot.m !== occupied) continue
      if (occupied && !canCarry(n.hands, slot.m.kind)) continue
      if (!best || Math.abs(slot.x - x) < Math.abs(best.x - x)) best = slot
    }
    return best
  }
  const x = n.p.x
  const here = nearest(x)
  const last = n.storage
  // A second press without moving can park or collect a pair. Crossing
  // into a new lane immediately restores direct choice, even mid-pair.
  if (last?.until > n.t && Math.abs(last.x - x) < 0.22 && nearest(last.x) === here) {
    const next = (last.taking ? take : deposit) && nearest(x, last.taking)
    if (next) return next
  }
  if (here.m ? canCarry(n.hands, here.m.kind) : deposit) return here
  return (deposit && nearest(x, false)) || (take && nearest(x, true)) || here
}
export function offers(state, hover = state.hover) {
  const { p, people, helper, loose, hands } = state
  const carrying = hands.some(Boolean)
  const list = []
  function add(obj, type, reach, priority = 0) {
    const d = distance(p, obj)
    if (d > reach || acrossWall(p, obj)) return
    const facing = Math.cos(bearing(p, obj))
    list.push({ obj, type, d, rank: d - 0.43 * facing + priority })
  }
  if (state.eks?.active) return list
  for (const o of state.shards) add(o, 'sweep', 1.65, -0.55)
  for (const o of state.puddles) add(o, 'sweep', 1.65, -0.55)
  if (state.eks) return list
  if (state.cantus?.answer === null && p.z < -6.75) add(state.book, 'book', state.book.reach, -3)
  if (state.singer) add(state.singer.g, 'singer', passReach, -0.6)
  if (canReachCounter(p)) {
    const pointed = state.slots.includes(hover) ? hover : null
    if (pointed || atCounter(p)) {
      const obj = counterSlot(state, pointed)
      list.push({ type: 'slot', obj, d: distance(p, obj), rank: -1 })
    }
  }
  const taps = state.taps
  for (const tap of taps)
    add(tap, 'tap', tap.reach, state.leak?.tap === tap ? -1.6 : taps.length === 1 && p.x < 1.6 ? -1.3 : 0)
  if (state.freeReturns) for (const item of state.empties) if (!item.slide) add(item, 'empty', 2.5, carrying ? 0.72 : -1.35)
  for (const [name, item] of Object.entries(stations)) {
    if (name === 'tap') continue
    if (name === 'camera' && !canPhotograph(state)) continue
    if ((name === 'guestbook' || name === 'garden') && !canSign(state)) continue
    if ((name === 'piano' && state.pianoUsed) || (name === 'rapier' && state.rapierUsed)) continue
    add(item, name, item.reach, name === 'sink' && state.dirty && p.x > 3 ? -1 : 0)
  }
  for (const person of people) {
    if (!person.present || !person.order) continue
    // A mug of the right kind that is still settling or short makes him the
    // guest to serve. The press says what the mug still needs.
    const ready = drinkHand(hands, person.order, true) >= 0
    const warning = carrying && drinkHand(hands, person.order) < 0
    if (warning && riskyHand(hands, person.order) < 0) continue
    // A close neighbour stays eligible when the camera clips his head.
    if (distance(p, person) > 2.6 && !inServiceView(p, person)) continue
    if (warning) {
      if (distance(p, person) < 2.65 && !acrossWall(p, person))
        list.push({ obj: person, type: 'person', d: distance(p, person), rank: 6, warning: true })
    } else add(person, 'person', carrying ? reachFor(p, person, state.impairment) : 1.55, carrying ? 0 : 0.75)
    if (list.at(-1)?.obj === person) list.at(-1).ready = ready
  }
  if (state.waterOffered && state.drinks >= 3 && !helper.job && !helper.eks) add(helper, 'water', 1.95, -2)
  if ((carrying || state.dirty) && !helper.job && !helper.eks)
    add(helper, 'helper', 1.85, state.dirty && !carrying ? -0.5 : 0.78)
  for (const item of loose) if (canCarry(hands, item.m.kind)) add(item, 'loose', 1.94, -0.44)
  return list
}
// The guest to hand a mug to: a ready mug before a settling one, then the
// one he faces or stands nearest to. The last pick keeps a lead, so a small
// step or turn never swaps him. Near-equal guests go by patience left.
export function pickGuest(p, options, last) {
  const valid = options.filter((a) => a.type === 'person' && !a.warning)
  const ready = valid.filter((a) => a.ready)
  const scored = (ready.length ? ready : valid).map((a) => ({
    a,
    score: a.d - 0.6 * Math.cos(bearing(p, a.obj)) - (a.obj === last ? 0.2 : 0),
  }))
  if (!scored.length) return null
  const low = Math.min(...scored.map((s) => s.score))
  let best = null
  for (const s of scored) {
    if (s.score > low + 0.15) continue
    const sooner = best && s.a.obj.order.end - best.a.obj.order.end
    if (!best || sooner < 0 || (sooner === 0 && s.score < best.score)) best = s
  }
  return best.a
}
export function target(state, hover = state.hover) {
  if (state.charge) return state.charge
  if (state.pouring >= 0) return { type: 'tap', obj: state.spout }
  if (state.recovery) return state.recovery
  if (state.toasting) return null
  const options = offers(state, hover)
  const host = state.toastTarget
  // A waiting neighbour only takes the key when he is nearer and the host isn't pointed at.
  const nearer = (o) => o.type === 'person' && hover !== host && o.d < distance(state.p, host)
  if (host && (!hover || hover === host) && !options.some((o) => o.type === 'sweep' || nearer(o)))
    return { type: 'toast', obj: host }
  const hovered = hover && options.find((a) => a.obj === hover || (a.type === 'slot' && state.slots.includes(hover)))
  // An explicit click or walking right up to a barrier must work even
  // with two full hands. Farther away, preserve normal guest selection.
  if (hovered?.type === 'sweep') return hovered
  const blocked = options.find((a) => a.type === 'sweep' && a.d < stopRadius + 0.12)
  // A spill behind the server shouldn't steal a handoff. Walk into the
  // rim to clear it without pointing, even if a guest could take the mug.
  if (blocked && !hovered && Math.abs(bearing(state.p, blocked.obj)) < PI / 3) return blocked
  // A matching recipient in reach always wins the snap, never a bystander.
  // A deliberate point at another valid face chooses between matching orders.
  if (state.hands.some(Boolean)) {
    const guest = Math.abs(state.p.z) <= 6.7 && pickGuest(state.p, options, state.snapped)
    if (guest) {
      state.snapped = guest.obj
      return hovered?.type === 'person' && !hovered.warning ? hovered : guest
    }
  }
  if (hovered) return hovered
  if (blocked) return blocked
  let best = null
  for (const a of options) if (!best || a.rank < best.rank) best = a
  return best
}
const openFloor = (p, spot, pad, from = tables.length) =>
  !acrossWall(p, spot) &&
  !solids.slice(from).some(([a, b, w, d]) => Math.abs(spot.x - a) < w / 2 + pad && Math.abs(spot.z - b) < d / 2 + pad)
export function restingPlace(p) {
  const x = p.x + Math.sin(p.yaw) * 1.02,
    z = p.z - Math.cos(p.yaw) * 1.02
  const surface = tables.find(([cx, cz, w, d]) => Math.abs(x - cx) < w / 2 + 0.065 && Math.abs(z - cz) < d / 2 + 0.065)
  if (surface) {
    const [cx, cz, w, d, y] = surface
    return { x: clamp(x, cx - w / 2 + 0.14, cx + w / 2 - 0.14), z: clamp(z, cz - d / 2 + 0.14, cz + d / 2 - 0.14), y }
  }
  const spot = { x: clamp(x, -6.12, 6.12), z: clamp(z, -10.96, 10.96), y: 0.035 }
  if (distance(p, spot) >= 0.45 && openFloor(p, spot, 0)) return spot
  // A wall or furniture ahead: a shorter reach, then around him, front first.
  // Never under his feet, where his body hides the mug from the camera.
  const around = Array.from({ length: 15 }, (_, i) => (((i >> 1) + 1) / 8) * (i & 1 ? -1 : 1))
  for (const [r, turns] of [[0.7, [0]], [0.45, [0]], ...[0.6, 0.9, 1.2, 1.5, 1.8].map((r) => [r, around])])
    for (const t of turns) {
      const a = p.yaw + t * PI
      const near = { x: p.x + Math.sin(a) * r, z: p.z - Math.cos(a) * r, y: 0.035 }
      if (Math.abs(near.x) <= 6.12 && Math.abs(near.z) <= 10.96 && openFloor(p, near, 0.1, 0)) return near
    }
  const { x: fx, z: fz } = floorMark(p)
  return { x: fx, z: fz, y: 0.035 }
}
