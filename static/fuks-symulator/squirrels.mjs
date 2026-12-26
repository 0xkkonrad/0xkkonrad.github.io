import { bell, concertSeconds, gardenBounds } from './garden.mjs'
import { distance } from './map.mjs'

// Pick a clear stretch behind the fuks, favouring a little diagonal so
// all three tails show up even when he is walking straight at the house.
function lineUp(p) {
  for (const turn of [-1, .77, -.52, .52, 0, 1.55, -1.55, 2.2, -2.2, Math.PI]) {
    const dx = Math.sin(turn - p.yaw), dz = Math.cos(turn - p.yaw)
    let d = .2
    for (; d <= 3.2; d += .2) {
      const x = p.x + dx * d, z = p.z + dz * d, spot = { x, z }
      gardenBounds(spot, p.winter)
      if (Math.hypot(x - spot.x, z - spot.z) > .01) break
    }
    if (d > 3.2) return { x: p.x + 3.2 * dx, z: p.z + 3.2 * dz }
  }
}

// Each squirrel starts from its last footprint and takes a clear path
// between the pavilion posts. Stagger the three departures.
function disperse(walk) {
  const { line } = walk.parade
  for (const [i, s] of line.entries()) {
    const yaw = s.yaw + (i - 1) * 1.35
    const end = lineUp({ ...s, yaw, winter: walk.winter }) || s
    s.exit = { at: walk.concertAt + concertSeconds + i * .16, x: s.x, z: s.z, dx: end.x - s.x, dz: end.z - s.z }
  }
}

// Save the last few metres by distance, so a dash doesn't leave the
// little ones behind and they follow the same curve around the house.
export function procession(walk) {
  const { p, t } = walk
  if (t - walk.concertAt >= concertSeconds && walk.lastFinale !== walk.concertAt) {
    walk.lastFinale = walk.concertAt
    walk.quietBell = distance(p, bell) <= 5.5
    // The concert trio can already be following the player down the path.
    if (walk.parade && (walk.quietBell || walk.parade.atBell)) disperse(walk)
  }
  if (walk.quietBell) {
    walk.stillAt = t
    if (distance(p, bell) > 5.5 || walk.lastFinale !== walk.concertAt) walk.quietBell = false
  }
  if (walk.parade?.line[0].exit) {
    walk.stillAt = t
    for (const s of walk.parade.line) {
      const { at, x, z, dx, dz } = s.exit
      if (t <= at) continue
      const u = Math.min(1, (t - at) / 1.2)
      s.x = x + dx * u
      s.z = z + dz * u
      s.yaw = Math.atan2(dx, dz)
      s.away = u
    }
    if (walk.parade.line[2].away === 1) walk.parade = null
    return walk.parade
  }
  if (!walk.parade) {
    if (p.speed > .1 || walk.recovery || walk.onSteps) walk.stillAt = t
    if (t - (walk.stillAt || 0) < 3) return
    const end = lineUp(p)
    if (!end) {
      walk.stillAt = t
      return
    }
    walk.parade = { at: t, trail: [{ x: p.x, z: p.z }, end], line: [{}, {}, {}] }
  }
  if (t - walk.concertAt < concertSeconds && distance(p, bell) <= 5.5) walk.parade.atBell = true
  const { trail, line } = walk.parade
  if (distance(p, trail[0]) > .09) trail.unshift({ x: p.x, z: p.z })
  let head = p, leader = p, i = 0, gap = 0
  for (const follower of line) {
    gap += leader === p ? 1 : .83
    while (i < trail.length - 1 && distance(head, trail[i]) < gap) {
      gap -= distance(head, trail[i])
      head = trail[i++]
    }
    const next = trail[i], fraction = gap / distance(head, next)
    follower.x = head.x + fraction * (next.x - head.x)
    follower.z = head.z + fraction * (next.z - head.z)
    gardenBounds(follower, walk.winter)
    follower.yaw = Math.atan2(leader.x - follower.x, leader.z - follower.z)
    leader = follower
  }
  trail.length = i + 1
  return walk.parade
}
