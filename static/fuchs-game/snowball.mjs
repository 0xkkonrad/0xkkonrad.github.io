import { distance } from './map.mjs'
import { footHeight } from './garden.mjs'

export function canThrow(n) {
  return n.snowball && n.phase === 'play' && !(n.p.slip?.until > n.t) && !n.hands.some(Boolean) && !n.dirty &&
    !n.eks && !n.cantus && !n.recovery && !n.charge && !n.prep &&
    !n.drinking && !n.toasting && n.pouring < 0
}

// A tap fixes a point on the scenery. A guest keeps moving during the flight.
export function throwSnow(n, { point, guest = null }) {
  if (!canThrow(n)) return
  const { x, z } = n.p
  const target = guest || point
  const yaw = Math.atan2(target.x - x, z - target.z)
  if (n.outside) n.p.yaw = yaw
  else n.p.goal = yaw
  n.snowball = false
  n.gestures[0] = { kind: 'throw', at: n.t }
  n.snowShot = {
    x, y: 1.24 + (n.outside ? footHeight(n) : 0), z, target, guest, at: n.t,
    duration: Math.min(1.05, .32 + .065 * distance(n.p, target)),
  }
}

export function stepSnow(n) {
  const s = n.snowShot
  if (!s || n.t < s.at + s.duration) return
  if (!s.hit) {
    s.hit = true
    const g = s.guest
    if (g) {
      g.snowHitAt = n.t
      n.say?.(g, ['Brrr!', 'Śnieg za kołnierzem!', 'Rozejm!', 'Oddam w maju!'][g.id % 4], 1.65)
      n.effect('chuckle', .9, g)
    } else n.effect('splash', .65, n.outside ? undefined : s.target)
  }
  if (n.t >= s.at + s.duration + .42) n.snowShot = null
}
