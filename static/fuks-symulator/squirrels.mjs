import { gardenBounds } from './garden.mjs'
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

// Save the last few metres by distance, so a dash doesn't leave the
// little ones behind and they follow the same curve around the house.
export function procession(walk) {
  const { p, t } = walk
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
