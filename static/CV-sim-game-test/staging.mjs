import { clamp } from './map.mjs'
import { smooth } from './motion.mjs'

// An eks or a page call opens with a short beat. While it lasts nothing counts:
// orders, the next call and the page clock wait, and the wall does not start.
// On screen the same beat plays in slow motion and takes about a second.
export const leadSeconds = 0.3
const slowest = 0.25

// The eks or page call the fuks still has to answer.
export const onStage = (n) => (n.phase === 'play' ? n.eks || (n.cantus?.answer === null ? n.cantus : null) : null)
export const arriving = (n, moment = onStage(n), t = n.t) => !!moment && t < moment.lead - 1e-9

// Game speed through the beat. Ease down and hold. A page call eases back up
// because its clock runs as soon as the beat ends. An eks stops there instead.
export function leadPace(n, moment = onStage(n)) {
  if (!arriving(n, moment)) return 1
  const u = clamp(1 - (moment.lead - n.t) / leadSeconds)
  const back = moment === n.eks ? 0 : smooth((u - 0.85) / 0.15)
  return 1 - (1 - slowest) * (smooth(u / 0.3) - back)
}

// Who called it and what it is, for the caption that opens the moment.
export function herald(n, moment = onStage(n)) {
  if (!moment) return null
  if (moment === n.eks) {
    return {
      kind: 'eks',
      caller: n.people[0],
      by: moment.repeat ? 'Olderman nie odpuszcza' : 'Olderman wzywa pod ścianę',
      name: moment.repeat ? 'Jeszcze raz!' : 'Eks!',
      subject: moment.reason,
    }
  }
  const g = moment.caller
  const roles = { olderman: 'Olderman', pianist: 'Pianista' }
  const rank = roles[g.role] || (g.rank === 'filister' ? 'Filister' : 'Barwiarz')
  return { kind: 'pagina', caller: g, by: rank + ' intonuje', name: 'Fuks, pagina!', subject: moment.title }
}

// A page number typed from memory while the caption is still up is kept for the
// moment the band opens. Enter and Backspace count only after a digit: a bare
// Enter may be a key that was already going down when the call came.
export const typedAhead = (kept, key) =>
  /^\d$/.test(key) || (kept.length > 0 && (key === 'Enter' || key === 'Backspace'))

// Turn the follow camera to whoever called: lean his way and step back along
// the line of sight, further for a caller across the room, so he and the fuks
// both fit between the ticket rail and the caption band at the foot of the screen.
export function glance(p, caller, amount, pitch = 0.94) {
  if (!caller || !amount) return { x: 0, y: 0, z: 0 }
  const co = Math.cos(p.orbit || 0),
    si = Math.sin(p.orbit || 0)
  const dx = caller.x - p.x,
    dz = caller.z - p.z
  const back = clamp(Math.hypot(dx, dz) * 0.3, 0.5, 2.4) * amount
  const side = clamp((dx * co - dz * si) * 0.34, -1.5, 1.5) * amount
  const ahead = clamp((-dx * si - dz * co) * 0.34, -1.5, 0.4) * amount - back * Math.cos(pitch)
  return { x: side * co - ahead * si, y: back * Math.sin(pitch), z: -side * si - ahead * co }
}
