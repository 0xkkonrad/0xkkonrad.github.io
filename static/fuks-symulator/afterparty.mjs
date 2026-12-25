import { angle, collide, guests } from './map.mjs'
import { gardenBounds } from './garden.mjs'

// A few guests have gone out for air by the time the scorecard closes.
// They take their own portraits and regalia with them.
const outdoors = [4, 6, 9, 13, 16]
const north = -3.09, south = 4.65
const west = [[-5.31, north], [-2, north], [-2, south], [-5.31, south]]
const centre = [[-2, north], [2, north], [2, south], [-2, south]]
const east = [[2, north], [5.24, north], [5.24, south], [2, south]]

// Join a circuit of the tables from the guest's seat. The presidium has
// to go around the ends of the high table before joining either aisle.
function circuit(g) {
  const x = g.seatX
  const side = g.id < 3 ? (g.id === 0 ? -1 : 1) : Math.sign(x)
  const outer = Math.abs(x) > 4
  const path = outer || g.id < 3 || g.id % 3 === 0 ? (side < 0 ? west : east) : centre
  const lane = side * (outer ? 5 : 2)
  const end = g.seatZ < 1 ? north : south
  const at = path.findIndex(([a, b]) => Math.round(a) === lane && b === end)
  const way = path.map((_, i) => path[(at + (g.id % 2 ? i : -i) + 4) % 4])
  if (g.id < 3) way.unshift([side * 3.42, -5.86], [side * 3.42, north])
  else if (!outer) way.unshift([lane, g.seatZ])
  return way
}

function join(g, path, pause) {
  g.stand = true
  g.roaming = { party: true, path, next: 0, loop: path.length - 4, pause, visits: 0 }
  g.walkSpeed = g.walkPhase = 0
  g.walkYaw = g.look
}

export function openParty(n) {
  n.afterparty = true
  n.closing = undefined
  n.block = n.roamer = n.story = n.windowWalk = null
  for (const g of n.people) {
    Object.assign(g, {
      x: g.seatX, z: g.seatZ, present: !outdoors.includes(g.id), stand: true,
      order: null, dropped: null, roaming: null, blocking: false, closingWindow: false,
      glass: 0, buzz: 0, until: 0, sleepUntil: 0, slideAt: -Infinity, applaudUntil: 0,
    })
    if (g.present) join(g, circuit(g), g.id === 1 ? 2 : (g.id * 0.79) % 2.8)
  }
}

function visitors() {
  const front = [[-2, 5], [-4.1, 9], [-1.9, 13], [0, 14.6], [1.9, 13], [4.1, 9], [2.4, 5.8], [0, 4.65]]
  const rear = [[-3.63, -17.5], [0, -21.2], [3.63, -17.5], [0, -13.8]]
  return outdoors.map((id, i) => {
    const path = i < 3 ? front : rear
    const at = [0, 3, 6, 0, 2][i]
    const [x, z] = path[at]
    const g = { ...guests[id], x, z, id, present: true, toastAt: -Infinity, wetAt: -Infinity }
    join(g, path, 0.3 * i)
    g.roaming.loop = 0
    g.roaming.next = (at + 1) % path.length
    return g
  })
}

// Give the fuks right of way. A slight sidestep lets two walkers meet
// head-on without freezing in an aisle or pushing an idle player along.
function yieldTo(g, other, radius) {
  const dx = g.x - other.x, dz = g.z - other.z
  const d = Math.hypot(dx, dz)
  if (d >= radius) return
  const amount = (radius - d) / (d || 1)
  g.x += d ? (dx - dz * .32) * amount : radius
  g.z += (dz + dx * .32) * amount
}

export function stepParty(state, dt) {
  if (!state.afterparty || !(dt > 0)) return
  const people = state.outside ? (state.visitors ??= visitors()) : state.people
  for (const g of people) {
    if (!g.present) continue
    const trip = g.roaming
    const [x, z] = trip.path[trip.next]
    const dx = x - g.x, dz = z - g.z
    const gap = Math.hypot(dx, dz)
    const fromX = g.x, fromZ = g.z
    const hit = state.t - (g.snowHitAt ?? -Infinity) < 1.2
    let look = Math.atan2(dx, dz)
    if (trip.pause > 0 || hit) {
      trip.pause -= dt
      look = hit ? Math.atan2(state.p.x - g.x, state.p.z - g.z) : trip.facing ?? g.look
    } else if (gap < .4 || (gap < 1.05 && Math.hypot(x - state.p.x, z - state.p.z) < .91)) {
      if (trip.next >= trip.loop && (trip.visits++ + g.id) % 3 === 0) {
        trip.pause = 1.3 + ((g.id + trip.visits) % 5) * 0.55
        trip.facing = Math.atan2(-g.x, (state.outside ? (g.z < 0 ? -17.5 : 9) : 0) - g.z)
      }
      if (++trip.next === trip.path.length) trip.next = trip.loop
    } else {
      const rate = (g.rank === 'filister' ? .69 : .91) + (g.id % 4) * .057
      const step = Math.min(1, dt * rate / gap)
      g.x += dx * step
      g.z += dz * step
    }
    for (const other of people) if (other !== g && other.present) yieldTo(g, other, .76)
    yieldTo(g, state.p, .84)
    if (state.outside) gardenBounds(g, state.winter)
    else collide(g, [], state.helper)
    const travelled = Math.min(Math.hypot(g.x - fromX, g.z - fromZ), dt * 1.6)
    g.walkSpeed += (travelled / dt - g.walkSpeed) * (1 - Math.exp(-11 * dt))
    g.walkPhase += travelled * 5.2
    g.walkYaw += angle(look - g.walkYaw) * (1 - Math.exp(-6 * dt))
  }
}
