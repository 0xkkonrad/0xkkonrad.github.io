import * as T from './vendor/three.module.min.js'
import { clamp, distance } from './map.mjs'

// Match the printed opening even when the game is played in portrait.
export const printAspect = 994 / 797
const takes = [
  // Table height, a high three-quarter view and a tight portrait.
  { height: 1.18, offset: 0.58, width: 2.64, roll: -0.045 },
  { height: 2.48, offset: -0.91, width: 3.65, roll: 0.07 },
  { height: 1.59, offset: -0.39, width: 2.08, roll: 0 },
]

export function postcardCamera() {
  const lens = new T.PerspectiveCamera(46, printAspect, 0.095, 36)
  let night, index
  return (n) => {
    if (night !== n) {
      night = n
      index = 0
    }
    const take = takes[index++ % takes.length]
    const { p } = n
    const down = n.phase === 'lost' || n.phase === 'fall'
    const guest = !down && n.people.find((g) => g.present && g.toastFrom && n.t - g.toastAt < 0.16)
    const gap = guest && distance(guest, p)
    const pair = guest && gap < 3.5
    // A long pass frames the recipient. For a handover shoot across the
    // line between faces so both the fuks and the recipient are visible.
    const x = pair ? (guest.x + p.x) / 2 : guest ? guest.x : p.x
    const z = pair ? (guest.z + p.z) / 2 : guest ? guest.z : p.z
    const y = down ? 0.49 : pair ? 1.3 : 1.34
    const angle = pair
      ? Math.atan2(guest.x - p.x, p.z - guest.z) + Math.PI / 2
      : guest
        ? Math.PI - guest.look
        : p.yaw + take.offset
    const width = pair ? Math.max(take.width, gap + 1.59) : down ? 3.13 : take.width
    const [back, front] = z < -6.7 ? [-11.04, -7.12] : z > 6.7 ? [7.03, 11.02] : [-6.19, 6.18]
    const crowd = [...n.people.filter((g) => g.present), n.helper, p]
    const subjects = pair ? [p, guest] : [guest || p]
    let best = Infinity
    for (const turn of [0, Math.PI, 0.44, -0.44, 1.26, -1.26, 2.05, -2.05]) {
      const a = angle + turn,
        range = width * 0.96
      const u = x + Math.sin(a) * range,
        v = z - Math.cos(a) * range
      const ex = clamp(u, -6.02, 6.02),
        ez = clamp(v, back, front)
      // Prefer looking into the subject's face. Avoid the nearest rows
      // of heads and the back wall if that seat is against a window.
      let score = Math.hypot(u - ex, v - ez) * 3 + (pair ? Math.abs(Math.sin(turn)) * 4 : Math.abs(turn))
      for (const subject of subjects) {
        const dx = ex - subject.x,
          dz = ez - subject.z
        for (const g of crowd) {
          if (g === subject) continue
          const t = clamp(((g.x - subject.x) * dx + (g.z - subject.z) * dz) / Math.max(0.01, dx * dx + dz * dz))
          const space = Math.hypot(g.x - subject.x - t * dx, g.z - subject.z - t * dz)
          score += Math.max(0, 0.62 - space) * 18
        }
      }
      if (score >= best) continue
      best = score
      lens.position.set(ex, down ? 2.24 : take.height, ez)
    }
    lens.lookAt(x, y, z)
    lens.rotateZ(take.roll)
    const depth = Math.hypot(lens.position.x - x, lens.position.y - y, lens.position.z - z)
    lens.fov = clamp((Math.atan(width / (2 * printAspect * depth)) * 360) / Math.PI, 31, 76)
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    return lens
  }
}
