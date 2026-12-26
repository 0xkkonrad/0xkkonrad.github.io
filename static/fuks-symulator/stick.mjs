// The touch stick, in CSS pixels. A full push is a walk at full speed and
// nothing more. Only the dash button can start a burst.
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
const quarter = Math.PI / 2
// Shares of the radius: a resting thumb may wander this far without moving
// the fuks, and full walking speed arrives just inside the rim.
const dead = 0.14
const full = 0.9
// A thumb never pushes perfectly straight. Read anything within nine
// degrees of a screen axis as that axis, and stretch the rest to fit.
const straight = 0.16

export const stickRadius = (width, height) => clamp(Math.min(width, height) * 0.17, 52, 78)

// Measure from the steering edge only when the thumb lands. Moving it
// across the middle must never change its role or reverse its direction.
export const leftHanded = () => document.body.classList.contains('leftHanded')
export function steeringSide(e, share = 0.45) {
  if (e.pointerType !== 'touch') return false
  const x = leftHanded() ? innerWidth - e.clientX : e.clientX
  return x < innerWidth * share
}

export function createStick(x, y, radius) {
  return { x, y, radius, knobX: 0, knobY: 0, dx: 0, dy: 0, push: 0 }
}
export function moveStick(stick, x, y) {
  let dx = x - stick.x,
    dy = y - stick.y
  const length = Math.hypot(dx, dy)
  if (length > stick.radius) {
    // The ring trails a thumb that travels past the rim, so turning back
    // never has to retrace the overshoot first.
    const slack = 1 - stick.radius / length
    stick.x += dx * slack
    stick.y += dy * slack
    dx -= dx * slack
    dy -= dy * slack
  }
  stick.knobX = dx
  stick.knobY = dy
  const push = clamp((Math.min(length, stick.radius) / stick.radius - dead) / (full - dead))
  const heading = Math.atan2(dy, dx)
  const axis = Math.round(heading / quarter) * quarter
  const off = heading - axis
  const bend = (Math.sign(off) * Math.max(0, Math.abs(off) - straight) * quarter) / (quarter - 2 * straight)
  stick.push = push
  // Exact zeros keep a straight push straight through the physics.
  stick.dx = push && Math.abs(Math.cos(axis + bend)) > 1e-9 ? Math.cos(axis + bend) * push : 0
  stick.dy = push && Math.abs(Math.sin(axis + bend)) > 1e-9 ? Math.sin(axis + bend) * push : 0
  return stick
}
// How far a point lies outside a round control, from its bounding box.
// Negative inside it.
export const outside = (x, y, box) => Math.hypot(x - box.left - box.width / 2, y - box.top - box.height / 2) - box.width / 2
// A thumb that has not left the dead zone is resting, not steering.
export const resting = (stick) => !stick.push
// A tap is short and stays where it landed. Anything longer or farther is
// a hold or a drag, and those mean other things.
export const isTap = (ms, travel, touch) => ms <= 450 && travel <= (touch ? 14 : 8)
