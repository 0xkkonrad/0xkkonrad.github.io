// Tap or click to go: the room as a lattice of places to stand, the way
// between two of them, and steering that runs it without spilling.
import { walkSpeed } from './physics.mjs'
import { acrossWall, clamp, handOffReach, solids, stopRadius, target, walkerClearance } from './map.mjs'

// A 20 cm lattice with a line down the middle of both central aisles.
const cell = 0.2
const cols = 61
const rows = 111
const size = cols * rows
const west = -6
const north = -11
const body = 0.225
// Clearance the route likes to keep, the least a place to stand or a
// straightened leg should have, and the least that counts as floor at all.
const roomy = 0.45
const snug = 0.25
const bare = 0.03
// Slow down near other people and at the end of a route.
export const calm = 3.3
const tiny = 1e-9

const boxGap = (x, z, [cx, cz, w, d], pad = body) =>
  Math.hypot(Math.max(Math.abs(x - cx) - w / 2, 0), Math.max(Math.abs(z - cz) - d / 2, 0)) - pad
const nodeX = (k) => west + (k % cols) * cell
const nodeZ = (k) => north + Math.floor(k / cols) * cell

let fixed
function furniture() {
  if (fixed) return fixed
  fixed = new Float32Array(size)
  for (let k = 0; k < size; k++) {
    const x = nodeX(k),
      z = nodeZ(k)
    let gap = Math.min(6.14 - Math.abs(x), 11 - Math.abs(z))
    for (const s of solids) gap = Math.min(gap, boxGap(x, z, s))
    fixed[k] = gap
  }
  return fixed
}
function lower(gaps, x, z, reach, gapOf) {
  const i0 = Math.max(0, Math.ceil((x - reach - west) / cell)),
    i1 = Math.min(cols - 1, Math.floor((x + reach - west) / cell))
  const j0 = Math.max(0, Math.ceil((z - reach - north) / cell)),
    j1 = Math.min(rows - 1, Math.floor((z + reach - north) / cell))
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * cols + i
      const gap = gapOf(west + i * cell, north + j * cell)
      if (gap < gaps[k]) gaps[k] = gap
    }
}
// The pair that closes an aisle is a wall from table to table. A guest on
// a stroll keeps his aisle passable, but the other one is the better way.
const closedAisle = (state) => {
  const b = state.block
  return b && state.t < b.until - 0.6 ? [b.x, (b.pair[0].seatZ + b.pair[1].seatZ) / 2, 3.72, 0.74] : null
}
// The AI runner keeps moving, but a human may stay at the same tap all
// night. Route around their collision circle, including on the way out.
function survey(state) {
  const gaps = furniture().slice()
  if (state.partner) {
    const other = state.partner.p
    lower(gaps, other.x, other.z, 1.2, (x, z) => Math.hypot(x - other.x, z - other.z) - 0.54)
  }
  for (const g of state.people) {
    if (!g.present) continue
    const r = state.p === state.helper && g === state.roamer ? walkerClearance : g.stand ? 0.75 : 0.65
    lower(gaps, g.x, g.z, r + roomy + cell, (x, z) => Math.hypot(x - g.x, z - g.z) - r)
  }
  for (const o of [...state.shards, ...state.puddles])
    lower(gaps, o.x, o.z, stopRadius + roomy + cell, (x, z) => Math.hypot(x - o.x, z - o.z) - stopRadius)
  const bar = closedAisle(state)
  if (bar) lower(gaps, bar[0], bar[1], 2.6, (x, z) => boxGap(x, z, bar, 0))
  const stroll = state.roamer?.roaming
  const lane = stroll && {
    x: stroll.lane,
    from: Math.min(state.roamer.seatZ, stroll.endZ) - 0.9,
    to: Math.max(state.roamer.seatZ, stroll.endZ) + 0.9,
  }
  return { gaps, lane }
}
function gapAt(gaps, x, z) {
  const u = clamp((x - west) / cell, 0, cols - 1),
    v = clamp((z - north) / cell, 0, rows - 1)
  const i = Math.min(cols - 2, Math.floor(u)),
    j = Math.min(rows - 2, Math.floor(v))
  const a = u - i,
    b = v - j,
    k = j * cols + i
  return (gaps[k] * (1 - a) + gaps[k + 1] * a) * (1 - b) + (gaps[k + cols] * (1 - a) + gaps[k + cols + 1] * a) * b
}

// What a press on this thing would act on from where the fuks stands, or
// null while he still has to walk up to it.
export function within(state, obj) {
  const chosen = target(state, obj)
  return chosen?.obj === obj ? chosen : null
}
// Ask the game's own targeting where the thing can be used from, so that
// a new kind of target needs nothing here. Closer is better, but not a
// squeeze between two chairs when there is open floor, and not the very
// edge of reach, where one step back would lose it.
function stands(state, gaps, obj) {
  const reach = 3.4
  const probe = Object.create(state)
  probe.p = { ...state.p }
  const from = (x, z) => {
    probe.p.x = x
    probe.p.z = z
    return within(probe, obj)
  }
  let type
  for (const stride of [2, 1]) {
    const found = []
    let airy = false,
      safe = false
    const i0 = Math.max(0, Math.ceil((obj.x - reach - west) / cell / stride) * stride),
      i1 = Math.min(cols - 1, Math.floor((obj.x + reach - west) / cell))
    const j0 = Math.max(0, Math.ceil((obj.z - reach - north) / cell / stride) * stride),
      j1 = Math.min(rows - 1, Math.floor((obj.z + reach - north) / cell))
    for (let j = j0; j <= j1; j += stride)
      for (let i = i0; i <= i1; i += stride) {
        const k = j * cols + i
        if (gaps[k] < 0.06) continue
        const x = west + i * cell,
          z = north + j * cell
        const d = Math.hypot(x - obj.x, z - obj.z)
        if (d > reach) continue
        const chosen = from(x, z)
        if (!chosen) continue
        type = chosen.type
        const firm = d < 0.3 || !!from(x + ((x - obj.x) / d) * 0.3, z + ((z - obj.z) / d) * 0.3)
        const open = gaps[k] >= snug
        airy ||= open
        safe ||= firm && open
        found.push(k, d, firm && open ? 2 : open ? 1 : 0)
      }
    if (!found.length) continue
    const goals = new Map()
    let spread = 0
    for (let n = 0; n < found.length; n += 3) {
      if (found[n + 2] < (safe ? 2 : airy ? 1 : 0)) continue
      goals.set(found[n], 3 * found[n + 1])
      spread = Math.max(spread, found[n + 1])
    }
    return { goals, spread, type, centre: obj }
  }
  return null
}
// The Sala Klubowa lies north of this line, through one doorway: its
// centre, the half width between the jambs and the underside of the lintel.
const sill = -6.7
const doorway = { x: 4.27, half: 1.04, top: 2.7 }
// From the hall a tap is meant for the Sala Klubowa only when the ray from
// the eye passes clear of the frame, and the floor it reaches lies well past
// the threshold: by a metre close to the door, more from farther away, where
// a metre of that floor is fewer pixels. Anything short of that, the sign
// and the wall around the door included, means the hall floor in front.
const frame = 0.3
const margin = (p) => Math.min(2, 1 + 0.1 * (p.z - sill))
function threshold(p, { x, z, eye = null }) {
  if (p.z < sill) return { x, z, hall: false }
  if (z >= sill) return { x, z, hall: true }
  let at = x,
    through = true
  if (eye && eye.z > sill) {
    // Where the ray crosses the line of the wall, and how high.
    const u = (eye.z - sill) / (eye.z - z)
    at = eye.x + (x - eye.x) * u
    through = Math.abs(at - doorway.x) < doorway.half - frame && eye.y * (1 - u) < doorway.top - frame
  }
  return through && z < sill - margin(p) ? { x, z, hall: false } : { x: at, z: sill, hall: true }
}
// A walk that starts and ends in the hall keeps out of the Sala Klubowa.
function fence(gaps) {
  for (let k = 0; k < size && nodeZ(k) < sill; k++) gaps[k] = -1
}
// A tap on a table, a wall or a chair means the nearest floor beside it.
// From the hall side of the doorway the nearest floor is on that side, a
// step back from the threshold.
function floor(gaps, { x, z, hall, handoff }) {
  if (!handoff) {
    x = clamp(x, -6, 6)
    z = clamp(z, -10.8, 10.8)
  }
  // A player can squeeze behind a chair where no path fits on the grid.
  // Let the runner choose any reachable spot close enough to take a mug.
  const meeting = handoff && new Map()
  const reach = handoff ? handOffReach : 2.4
  let best = -1,
    least = Infinity
  const i0 = Math.max(0, Math.ceil((x - reach - west) / cell)),
    i1 = Math.min(cols - 1, Math.floor((x + reach - west) / cell))
  const j0 = Math.max(0, Math.ceil((z - reach - north) / cell)),
    j1 = Math.min(rows - 1, Math.floor((z + reach - north) / cell))
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * cols + i
      if (gaps[k] < 0.06 || (hall && nodeZ(k) < sill + 0.2)) continue
      const gap = Math.hypot(nodeX(k) - x, nodeZ(k) - z)
      const d = gap + (gaps[k] < snug ? 0.5 : 0)
      if (meeting) {
        if (gap <= reach && !acrossWall({ x: nodeX(k), z: nodeZ(k) }, handoff)) meeting.set(k, 3 * d)
        continue
      }
      if (d < least) {
        least = d
        best = k
      }
    }
  if (meeting) return meeting.size ? { goals: meeting, spread: reach, centre: handoff } : null
  if (best < 0) return null
  const centre = { x: nodeX(best), z: nodeZ(best) }
  const exact = gapAt(gaps, x, z) >= 0.12 && least < cell ? { x, z } : null
  return { goals: new Map([[best, 0]]), spread: 0, centre, exact }
}

const steps = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]
// A* over the lattice. Floor close to a chair or a table costs more, so the
// way runs down the middle of an aisle. A goal adds its own price on arrival.
function search({ gaps, lane }, starts, { goals, spread, centre }) {
  const cost = new Float32Array(size + 1).fill(Infinity)
  const from = new Int32Array(size + 1).fill(-1)
  const shut = new Uint8Array(size + 1)
  const queue = [],
    ids = []
  const push = (f, k) => {
    let i = queue.length
    queue.push(f)
    ids.push(k)
    while (i) {
      const up = (i - 1) >> 1
      if (queue[up] <= f) break
      queue[i] = queue[up]
      ids[i] = ids[up]
      i = up
    }
    queue[i] = f
    ids[i] = k
  }
  const pop = () => {
    const top = ids[0]
    const f = queue.pop(),
      k = ids.pop()
    const length = queue.length
    if (length) {
      let i = 0
      for (;;) {
        let down = 2 * i + 1
        if (down >= length) break
        if (down + 1 < length && queue[down + 1] < queue[down]) down++
        if (queue[down] >= f) break
        queue[i] = queue[down]
        ids[i] = ids[down]
        i = down
      }
      queue[i] = f
      ids[i] = k
    }
    return top
  }
  const ahead = (k) => Math.max(0, Math.hypot(nodeX(k) - centre.x, nodeZ(k) - centre.z) - spread)
  const weight = (k) => {
    const gap = gaps[k]
    let w = gap >= roomy ? 1 : 1 + 4 * (1 - gap / roomy) ** 2
    if (lane && Math.abs(nodeX(k) - lane.x) < 0.75) {
      const z = nodeZ(k)
      if (z > lane.from && z < lane.to) w += 6
    }
    return w
  }
  for (const [k, g] of starts) {
    if (g >= cost[k]) continue
    cost[k] = g
    push(g + ahead(k), k)
  }
  while (queue.length) {
    const k = pop()
    if (shut[k]) continue
    shut[k] = 1
    if (k === size) {
      const path = []
      for (let at = from[size]; at >= 0; at = from[at]) path.push(at)
      return path.reverse()
    }
    if (goals.has(k)) {
      const total = cost[k] + goals.get(k)
      if (total < cost[size]) {
        cost[size] = total
        from[size] = k
        push(total, size)
      }
    }
    const i = k % cols,
      j = (k - i) / cols
    for (const [di, dj] of steps) {
      const ni = i + di,
        nj = j + dj
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue
      const next = nj * cols + ni
      if (shut[next] || gaps[next] < bare) continue
      // No squeezing diagonally past the corner of a table.
      if (di && dj && (gaps[k + di] < bare || gaps[k + dj * cols] < bare)) continue
      const total = cost[k] + (di && dj ? Math.SQRT2 : 1) * cell * weight(next)
      if (total >= cost[next]) continue
      cost[next] = total
      from[next] = k
      push(total + ahead(next), next)
    }
  }
  return null
}
// The lattice points around the fuks that he can step to in a straight line.
function footing(gaps, p) {
  const starts = []
  const i = Math.floor((p.x - west) / cell),
    j = Math.floor((p.z - north) / cell)
  for (let ring = 0; ring < 4 && !starts.length; ring++)
    for (let nj = j - ring; nj <= j + 1 + ring; nj++)
      for (let ni = i - ring; ni <= i + 1 + ring; ni++) {
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue
        const k = nj * cols + ni
        if (gaps[k] >= bare) starts.push([k, Math.hypot(nodeX(k) - p.x, nodeZ(k) - p.z)])
      }
  return starts
}
// Replace the staircase of lattice steps with straight legs. A leg may pass
// as close to the furniture as the steps it replaces did, and no closer
// than snug anywhere else. Leaving or reaching a tight spot is allowed.
function straighten(gaps, points) {
  const room = points.map((q) => gapAt(gaps, q.x, q.z))
  const clear = (a, b, least) => {
    const A = points[a],
      B = points[b]
    const length = Math.hypot(B.x - A.x, B.z - A.z)
    const count = Math.ceil(length / 0.1)
    for (let n = 1; n < count; n++) {
      const u = n / count
      const need = Math.min(snug, least, room[a] + u * length, room[b] + (1 - u) * length) - 0.02
      if (gapAt(gaps, A.x + (B.x - A.x) * u, A.z + (B.z - A.z) * u) < need) return false
    }
    return true
  }
  const out = [points[0]]
  let a = 0
  while (a < points.length - 1) {
    const least = []
    least[a + 1] = Infinity
    for (let b = a + 2; b < points.length; b++) least[b] = Math.min(least[b - 1], room[b - 1])
    let b = points.length - 1
    while (b > a + 1 && !clear(a, b, least[b])) b--
    out.push(points[b])
    a = b
  }
  return out
}

// What the route depends on. When it changes, the way is planned again.
function stamp(state, trip) {
  const o = trip.obj
  const b = state.block
  let standing = 0
  for (const g of state.people) if (g.present && g.stand) standing += 1 << g.id
  return [
    state.shards.length,
    state.puddles.length,
    state.shards.at(-1)?.x,
    state.puddles.at(-1)?.x,
    b ? b.at : 0,
    !!closedAisle(state),
    state.roamer?.id,
    state.roamer?.roaming.returning,
    standing,
    state.partner ? Math.round(state.helper.x * 2) + ':' + Math.round(state.helper.z * 2) : '',
    o ? Math.round(o.x * 4) + ':' + Math.round(o.z * 4) : '',
    o ? state.hands.map((m) => (m ? m.kind + (m.fill >= 0.66) : '')).join() : '',
    o ? !!o.order + '/' + !!o.m + '/' + state.dirty : '',
  ].join('|')
}
function chart(state, trip) {
  const map = survey(state)
  const hall = trip.obj ? state.p.z >= sill && trip.obj.z >= sill : trip.spot.hall
  if (hall) fence(map.gaps)
  const goal = trip.obj ? stands(state, map.gaps, trip.obj) : floor(map.gaps, trip.spot)
  const { p } = state
  const nodes = goal && search(map, footing(map.gaps, p), goal)
  // Nothing to use there any more, or no way through.
  trip.why = goal ? 'blocked' : 'gone'
  if (!nodes) return false
  const points = [{ x: p.x, z: p.z }, ...nodes.map((k) => ({ x: nodeX(k), z: nodeZ(k) }))]
  if (goal.exact) points.push(goal.exact)
  trip.path = straighten(map.gaps, points)
  trip.goal = trip.path.at(-1)
  trip.type = goal.type
  trip.seg = 0
  trip.near = Infinity
  trip.since = state.t
  trip.mark = stamp(state, trip)
  trip.review = state.t + 0.3
  trip.stale = false
  return true
}

// Start a trip to a usable thing (obj) or to a spot on the floor (x, z),
// seen from the eye of the camera when the spot comes from a tap.
// Null when the thing cannot be used from anywhere nearby right now, or
// when every way there is blocked.
export function begin(state, { obj = null, x, z, eye = null, pointer = null }) {
  const spot = obj ? null : threshold(state.p, { x, z, eye })
  const trip = { obj, spot, pointer, phase: 'go', result: null, pace: state.p.speed, retried: false }
  return chart(state, trip) ? trip : null
}
// An actor's world position is unambiguous. The camera's tap correction
// at the clubroom door would send a rendezvous to the wrong side of it.
export function pathBetween(state, from, to) {
  const { x, z } = to
  const walker = Object.create(state)
  walker.p = from
  const trip = { spot: { x, z, hall: from.z >= sill && z >= sill, handoff: to === state.p ? to : null } }
  return chart(walker, trip) ? trip.path : null
}
// Slow gently on arrival. Manual steering can take over immediately.
function finish(state, trip, result) {
  trip.result = result
  trip.phase = result === 'arrived' && state.p.speed > calm ? 'brake' : 'end'
}
// Stop for a reason: the player took over, or something came up.
export function halt(state, trip, result = 'cancelled') {
  if (trip.phase !== 'end') finish(state, trip, result)
}

const engaged = (n) =>
  n.phase !== 'play' ||
  n.pouring >= 0 ||
  !!n.charge ||
  !!n.recovery ||
  !!n.prep ||
  n.toasting ||
  n.drinking ||
  !!n.cantus?.open ||
  !!n.cantus?.verse?.active

function locate(trip, p) {
  const { path } = trip
  let best = Infinity
  for (let i = trip.seg; i < Math.min(trip.seg + 3, path.length - 1); i++) {
    const a = path[i],
      b = path[i + 1]
    const dx = b.x - a.x,
      dz = b.z - a.z
    const u = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || tiny))
    const off = Math.hypot(a.x + u * dx - p.x, a.z + u * dz - p.z)
    if (off < best - 1e-6) {
      best = off
      trip.seg = i
      trip.along = u
    }
  }
  trip.off = best
}
const legLength = (path, i) => Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z)
function turnAt(path, i) {
  const a = Math.atan2(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)
  const b = Math.atan2(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z)
  return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))
}
// Is anything on the next stretch of this heading? Furniture, guests, glass
// on the floor, a closed aisle, and the second fuks wherever he is now.
function obstructed(state, x, z, dx, dz, reach) {
  const hits = (cx, cz, r) => {
    const along = clamp((cx - x) * dx + (cz - z) * dz, 0, reach)
    return (x + dx * along - cx) ** 2 + (z + dz * along - cz) ** 2 < r * r
  }
  for (const g of state.people) if (g.present && hits(g.x, g.z, (g.stand ? 0.75 : 0.65) + 0.08)) return true
  if (hits(state.helper.x, state.helper.z, 0.72)) return true
  for (const o of state.shards) if (hits(o.x, o.z, stopRadius + 0.08)) return true
  for (const o of state.puddles) if (hits(o.x, o.z, stopRadius + 0.08)) return true
  const still = furniture()
  const bar = closedAisle(state)
  for (let s = 0.2; s <= reach; s += 0.2) {
    const px = x + dx * s,
      pz = z + dz * s
    if (gapAt(still, px, pz) < 0.05 || (bar && boxGap(px, pz, bar, 0) < 0.08)) return true
  }
  return false
}
// Someone on his feet and walking close by: the second fuks or a guest on a stroll.
function company(state, dx, dz) {
  const { p } = state
  for (const o of [state.helper, state.roamer]) {
    if (!o) continue
    const x = o.x - p.x,
      z = o.z - p.z
    const d = Math.hypot(x, z)
    if (d < 1 || (d < 2.6 && x * dx + z * dz > 0.2 * d)) return true
  }
  return false
}

// One simulation step of steering. Returns the movement input, or null
// once the trip is over. trip.result says how: arrived, cancelled, gone
// (nothing to use there any more) or blocked (no way through).
export function steer(state, trip, dt) {
  const { p } = state
  if (trip.phase === 'go' && engaged(state)) halt(state, trip)
  if (trip.phase === 'brake') {
    if (p.speed > calm) return { x: 0, forward: 0 }
    trip.phase = 'end'
  }
  if (trip.phase === 'end') return null
  if (state.t >= trip.review) {
    trip.review = state.t + 0.3
    if ((trip.stale || stamp(state, trip) !== trip.mark) && !chart(state, trip)) {
      halt(state, trip, trip.why)
      return steer(state, trip, dt)
    }
  }
  const { path } = trip
  locate(trip, p)
  const last = path.length - 2
  let rest = legLength(path, trip.seg) * (1 - trip.along)
  for (let i = trip.seg + 1; i <= last; i++) rest += legLength(path, i)
  const end = path[last + 1]
  const there = rest < 0.07 || (trip.seg === last && Math.hypot(end.x - p.x, end.z - p.z) < 0.1)
  // A guest who got to his feet can hold the last step. Close enough will do.
  if (there || (rest < 0.5 && state.t - trip.since > 0.3 && trip.obj && within(state, trip.obj))) {
    if (trip.obj && !within(state, trip.obj) && !trip.retried) {
      // The thing moved in the last moment. Look for it once more.
      trip.retried = true
      if (chart(state, trip) && legLength(trip.path, 0) > 0.15) return steer(state, trip, dt)
    }
    finish(state, trip, !trip.obj || within(state, trip.obj) ? 'arrived' : 'gone')
    return steer(state, trip, dt)
  }
  if (rest < trip.near - 0.05) {
    trip.near = rest
    trip.since = state.t
  } else if (state.t - trip.since > 1.2) {
    if (trip.stale) {
      halt(state, trip, rest < 0.6 && !trip.obj ? 'arrived' : 'blocked')
      return steer(state, trip, dt)
    }
    trip.stale = true
    trip.since = state.t
  }
  if (trip.off > 0.7) trip.stale = true

  // Aim at a point a little way down the path, farther when moving fast.
  let reach = clamp(0.3 + 0.2 * p.speed, 0.55, 1.5)
  let i = trip.seg,
    u = trip.along
  for (;;) {
    const length = legLength(path, i)
    const left = length * (1 - u)
    if (reach <= left || i === last) {
      u = length ? Math.min(1, u + reach / length) : 1
      break
    }
    reach -= left
    i++
    u = 0
  }
  let dx = path[i].x + (path[i + 1].x - path[i].x) * u - p.x,
    dz = path[i].z + (path[i + 1].z - path[i].z) * u - p.z
  let length = Math.hypot(dx, dz)
  if (length < 0.02) {
    dx = end.x - path[last].x
    dz = end.z - path[last].z
    length = Math.hypot(dx, dz) || 1
  }
  dx /= length
  dz /= length

  // The same walking speed applies to the stick, keyboard and a tapped destination.
  const walkPace = walkSpeed(state.impairment)
  const top = state.impairment >= 4 ? 2.6 : state.impairment === 3 ? 2.85 : walkPace
  let limit = Math.min(top, Math.sqrt(0.36 + 13 * rest))
  let before = legLength(path, trip.seg) * (1 - trip.along)
  for (let v = trip.seg + 1; v <= last && before < 4; v++) {
    // Two bends a step apart are one sharp corner.
    let bend = turnAt(path, v)
    for (let w = v + 1, span = legLength(path, v); w <= last && span < 0.9; w++) {
      bend += turnAt(path, w)
      span += legLength(path, w)
    }
    const through = bend < 0.3 ? top : bend > 1.1 ? 2.6 : top + ((2.6 - top) * (bend - 0.3)) / 0.8
    limit = Math.min(limit, Math.sqrt(through * through + 14 * before))
    before += legLength(path, v)
  }
  if (limit > calm) {
    const look = 0.5 + 0.2 * Math.max(p.speed, calm)
    const moving = p.speed > 1
    if (
      trip.off > 0.45 ||
      company(state, dx, dz) ||
      obstructed(state, p.x, p.z, dx, dz, Math.min(look, rest + 0.3)) ||
      (moving && obstructed(state, p.x, p.z, p.vx / p.speed, p.vz / p.speed, Math.min(look, rest + 0.3)))
    )
      limit = calm
  }
  trip.pace = Math.min(limit, Math.max(trip.pace, 1.2) + 14 * dt)
  const push = trip.pace / walkPace
  // An exact zero would switch on the door-jamb assist meant for the keyboard.
  return { x: dx * push || tiny, forward: -dz * push }
}
