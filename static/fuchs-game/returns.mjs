import { saveReturn } from './runner.mjs'
import { distance, clamp, acrossWall, inServiceView } from './map.mjs'

export const returnLimit = 4

export function collect(n, item) {
  if (!n.empties.includes(item)) return
  const caught = !!item.slide
  const capacity = caught ? returnLimit - n.dirty : n.freeReturns
  if (!capacity || (!caught && (distance(n.p, item) > 2.55 || acrossWall(n.p, item)))) return
  const nearby = n.empties
    .filter((e) => e !== item && !e.slide && distance(n.p, e) <= 2.55 && !acrossWall(n.p, e))
    .sort((a, b) => distance(n.p, a) - distance(n.p, b))
  const batch = [item, ...nearby.slice(0, capacity - 1)]
  n.empties = n.empties.filter((e) => !batch.includes(e))
  n.dirty += batch.length
  if (batch.includes(n.personalMug)) n.personalMug = 'dirty'
  if (!caught) {
    n.effect('pickup', 0.72, item)
    if (n.dirty === returnLimit) n.note('Do zlewu', 1)
    return
  }
  const fastCatch = n.p.speed > 5.1
  n.catchAt = n.t
  n.catches++
  n.awardCatch(fastCatch)
  n.patienceChange(5)
  n.effect('catch', 1)
  n.effect('perfect')
}

function startSlide(n, e) {
  // All three long tables end on the kitchen side at the same Z.
  const toZ = 3.3
  e.guest.slideAt = n.t + 0.36
  e.slide = {
    x: e.x,
    z: e.z,
    at: e.guest.slideAt,
    dx: 0,
    dz: 1,
    toX: e.x,
    toZ,
    duration: 2.9 - n.pace * 0.65,
    landing: { x: e.x, z: toZ + 0.53 },
  }
}
export function leaveEmpty(n, g, porcelain = false) {
  const x = g.seatX + 0.25 * Math.cos(g.look) + 0.79 * Math.sin(g.look)
  const z = g.seatZ - 0.25 * Math.sin(g.look) + 0.79 * Math.cos(g.look)
  const item = { x, z, y: 0.91, at: n.t, guest: g }
  n.empties.push(item)
  if (porcelain) n.personalMug = item
}

export function returnGlasses(n) {
  for (const g of n.people) {
    if (!g.glass || n.t < g.glass) continue
    if (g.roaming?.angry) {
      g.glass = n.t + 0.5
      continue
    }
    g.glass = 0
    if (g.dropped) {
      g.wetAt = n.t
      g.wetKind = g.kind
      n.spilled += g.dropped.litres
      n.effect('splash', 0.86, g)
      n.breakGlass(g.dropped, g.kind, n.personalMug === g)
      g.dropped = null
      n.note('Stłuczony kufel!', 2.6, 2)
      continue
    }
    leaveEmpty(n, g, n.personalMug === g)
  }
  for (const e of [...n.empties]) {
    const s = e.slide
    if (!s) continue
    if (!s.moving && n.t >= s.at) {
      s.moving = true
      n.effect('slide', 1, e)
    }
    const u = clamp((n.t - s.at) / s.duration)
    e.x = s.x + (s.toX - s.x) * u
    e.z = s.z + (s.toZ - s.z) * u
    if (u > 0 && !(n.p.slip?.until > n.t) && n.dirty < returnLimit && (distance(n.p, e) < 1.17 || distance(n.p, s.landing) < 1.01)) {
      collect(n, e)
    } else if (u > 0 && n.team && n.partner.dirty < returnLimit && !(n.helper.slip?.until > n.t) &&
        (distance(n.helper, e) < 1.17 || distance(n.helper, s.landing) < 1.01)) {
      collect(n.partner, e)
      n.helper.catches++
    } else if (u >= 1) {
      n.empties.splice(n.empties.indexOf(e), 1)
      if (n.team || !saveReturn(n, s.landing, n.personalMug === e)) n.breakGlass(s.landing, null, n.personalMug === e)
    }
  }
}

export function inviteCatch(n) {
  if (!n.freeReturns || n.empties.some((e) => e.slide)) return false
  const candidates = n.empties.filter(
    (e) =>
      !e.slide &&
      // The transverse head table and piano have no runway towards the kitchen.
      e.guest.id >= 3 &&
      e.guest.role !== 'pianist' &&
      e.guest.sleepUntil <= n.t &&
      !e.guest.blocking &&
      distance(n.p, e) < 5.35 &&
      inServiceView(n.p, e.guest),
  )
  if (!candidates.length) return false
  const e = candidates.sort((a, b) => distance(a, n.p) - distance(b, n.p))[0]
  startSlide(n, e)
  n.say(e.guest, 'Fuksie, łap kufel!', 1.7)
  n.effect('stuk', 0.68, e.guest)
  return true
}
