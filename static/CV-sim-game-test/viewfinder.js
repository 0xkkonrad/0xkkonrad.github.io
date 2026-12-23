import * as T from './vendor/three.module.min.js'
import { distance, acrossWall, tables } from './map.mjs'
import { pulse } from './motion.mjs'
import { foxSeat } from './relics.js'

const point = new T.Vector3()
function frameScore(camera, x, y, z) {
  point.set(x, y, z).project(camera)
  return Math.abs(point.z) < 1 ? Math.max(Math.abs(point.x), Math.abs(point.y)) : Infinity
}
function inFront(p, g) {
  return Math.sin(g.look) * (p.x - g.x) + Math.cos(g.look) * (p.z - g.z) > -0.34
}
function asleep(g, t) {
  return g.sleepUntil > t && !g.dropped
}

// Allow a head and shoulders to hide a more distant sitter. Avoid a full
// mesh raycast for every face. The room dividers are solid in the finder.
function unobstructed(n, subject, y) {
  const p = n.p
  if (acrossWall(p, subject)) return false
  const dx = subject.x - p.x,
    dz = subject.z - p.z,
    length = dx * dx + dz * dz
  for (const g of n.people) {
    if (g === subject || !g.present) continue
    const u = ((g.x - p.x) * dx + (g.z - p.z) * dz) / length
    if (u <= 0 || u >= 1) continue
    const top = asleep(g, n.t) ? 1.54 : g.stand ? 2.23 : 1.88
    if (p.y + u * (y - p.y) > top) continue
    if ((p.x + dx * u - g.x) ** 2 + (p.z + dz * u - g.z) ** 2 < 0.24 ** 2) return false
  }
  return true
}

function entrance(n, camera, amount) {
  // Find room for the second fuks on the floor, just inside an edge of the
  // composition. He can also stand on the left when the aisle is full.
  const p = n.p,
    sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw)
  const half = Math.tan((camera.fov * Math.PI) / 360)
  for (const side of [1, -1])
    for (const d of [2.28, 1.56, 2.9, 1.18]) {
      const offset = d * half * camera.aspect * side * (0.488 + 0.34 * (1 - amount))
      const x = p.x - sin * d + cos * offset,
        z = p.z - cos * d - sin * offset
      const f = { x, z, yaw: Math.atan2(p.x - x, p.z - z), side, amount }
      if (Math.abs(x) > 5.92 || Math.abs(z) > 6.26 || frameScore(camera, x, 1.65, z) > 0.94) continue
      if (
        !unobstructed(n, f, 1.65) ||
        tables.some(([tx, tz, w, h]) => Math.abs(x - tx) < w * 0.5 + 0.22 && Math.abs(z - tz) < h * 0.5 + 0.22)
      )
        continue
      if (n.people.some((g) => g.present && distance(g, f) < 0.59)) continue
      return f
    }
}

export function compose(n, camera, players, sway) {
  const { finder: f, p } = n
  const info = f.info
  info.sleepingFilistrzy.length = 0
  f.extra = null
  f.caption = ''
  info.fox = info.photobomb = false
  const fox =
    frameScore(camera, foxSeat.x, foxSeat.y, foxSeat.z) < 0.72 && p.z > foxSeat.z + 0.42 && unobstructed(n, foxSeat, foxSeat.y)
  let subject,
    second,
    score = 0.94,
    count = 0
  for (const g of n.people) {
    if (!g.present || g.blocking) continue
    const sleep = asleep(g, n.t),
      d = distance(p, g)
    if (d > Math.min(7, 4.2 * p.zoom)) continue
    const y = sleep ? 1.19 : 1.58
    const center = frameScore(camera, g.x + (sleep ? 0.72 * Math.sin(g.look) : 0), y, g.z + (sleep ? 0.72 * Math.cos(g.look) : 0))
    if (center > 0.93 || !unobstructed(n, g, y)) continue
    if (sleep) {
      if (g.rank === 'filister' && center < 0.84 && d < 3.65 * p.zoom) info.sleepingFilistrzy.push(g.model)
      continue
    }
    if (!inFront(p, g) || g.dropped || n.t - g.toastAt < (g.toastFrom?.duration || 0)) continue
    count++
    if (center < score) {
      second = subject
      subject = g
      score = center
    } else if (!second || distance(g, subject) < distance(second, subject)) second = g
  }
  const key = fox ? 'fox' : subject?.id
  if (f.subject !== key) {
    f.subject = key
    f.since = f.time
    f.until = f.time + 4.94
  }
  const age = f.time - f.since
  const peek = fox ? pulse(age, 1.04, 0.175, 2.66, 0.35) : 0
  const cameo = fox || count >= 2 ? pulse(age, 2.25, 0.48, 1.24, 0.48) : 0
  if (cameo > 0.03) f.extra = entrance(n, camera, sway ? cameo : 1)
  info.fox = peek > 0.65
  info.photobomb = info.fox && !!f.extra && cameo > 0.71
  if (subject) {
    const through = players[subject.id].beat
    const turn = f.extra ? cameo : 0
    const pose = pulse(age, 0.13, 0.31, 1.66, 0.47) * (1 - turn)
    const elder = subject.rank === 'filister'
    if (n.t - subject.wetAt < 4.2 || (second && n.t - second.wetAt < 4.2)) {
      through.innocent = 1
      if (second) players[second.id].beat.innocent = 1
    } else if (!fox) {
      if (elder) {
        through.primp = pose
        if (age > 0.38 && age < 3.36) f.caption = '„Za moich czasów do zdjęcia wystarczyło stać.”'
      } else through.wave = pose
      through.angle = Math.sin(age * 10.4) * sway
      if (second) {
        const b = players[second.id].beat
        const local = (subject.x - second.x) * Math.cos(second.look) - (subject.z - second.z) * Math.sin(second.look)
        b.lean = (local >= 0 ? -1 : 1) * pulse(age, 0.72, 0.44, 0.99, 0.43)
        b.away = turn
      }
    }
    through.away = turn
  }
  if (key == null) f.until = f.time
  return peek
}
