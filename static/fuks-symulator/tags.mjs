import { clamp } from './map.mjs'

// Project a camera-relative bearing onto the playable rectangle. If two
// drinks point to the same seat area, slide the second along that edge.
export function drinkPin(bounds, heading, playerY, first) {
  const { left, right, top, bottom } = bounds
  const cx = (left + right) / 2
  const cy = clamp(playerY, top + 1, bottom - 1)
  const radians = heading * Math.PI / 180
  const dx = Math.sin(radians), dy = -Math.cos(radians)
  const side = (right - cx) / Math.abs(dx)
  const end = (dy < 0 ? top - cy : bottom - cy) / dy
  const distance = Math.min(side, end)
  let x = cx + dx * distance, y = cy + dy * distance
  const gap = 52
  if (first && Math.hypot(first.x - x, first.y - y) < gap) {
    const separate = (v, other, lo, hi) => {
      const sign = v >= other ? 1 : -1
      const next = other + sign * gap
      return next >= lo && next <= hi ? next : other - sign * gap
    }
    if (end <= side || bottom - top < gap * 2) x = separate(x, first.x, left, right)
    else y = separate(y, first.y, top, bottom)
  }
  return { x: Math.round(x), y: Math.round(y) }
}

// Tap tags stand in a row over the bar, each centred on its tap. A tag shows its picture only where the whole tag
// stays on the screen and clear of its neighbours. The tag of the tap in use chooses first, then the others from the
// middle of the screen outwards. A tag without a picture stands where the plain name tags always stood, so the
// pictures can never make the row tighter than it was without them. Only a plain tag that was pulled in from the edge
// moves: it used to cover its neighbour on a short screen and now stops short of it.
//
// tags: [{ x, wide: [left, right], bare: [left, right], plain, aimed, was }] in pixels. `x` is the tap on the screen.
// `wide` and `bare` say how far the tag reaches to either side of it with its picture and without. `plain` asks for
// no picture at all. `was` says the tag stood without one a frame ago: it then needs a little more room to get it
// back, so a tag on the brink does not flicker while the fuks sways. Returns [{ x, bare }] in the same order.
export function fitTags(tags, width, gap = 4, margin = 24) {
  const place = (tag, bare, x) => {
    const [left, right] = bare ? tag.bare : tag.wide
    // A plain tag may run a little over the edge, as it always could. A picture may not.
    x ??= bare ? clamp(tag.x, margin, width - margin) : clamp(tag.x, left + 2, width - right - 2)
    return { x, bare, left: x - left, right: x + right }
  }
  // Until its turn comes a tag counts as plain: the form it can always fall back to.
  const placed = tags.map((tag) => place(tag, true))
  // A plain tag that was pulled in from the edge stops short of its neighbour and runs over the edge instead.
  for (const [i, box] of placed.entries()) {
    const pull = box.x - tags[i].x
    if (!pull) continue
    const inner = placed.filter((other) => (pull < 0 ? other.x < box.x : other.x > box.x))
    const into = (other) => (pull < 0 ? other.right + gap - box.left : box.right + gap - other.left)
    const back = clamp(Math.max(0, ...inner.map(into)), 0, Math.abs(pull))
    if (back) placed[i] = place(tags[i], true, box.x - Math.sign(pull) * back)
  }
  const rank = (i) => (tags[i].aimed ? -1 : Math.abs(tags[i].x - width / 2))
  for (const i of tags.map((_, i) => i).sort((a, b) => rank(a) - rank(b))) {
    if (tags[i].plain) continue
    const pictured = place(tags[i], false)
    const room = gap + (tags[i].was ? 8 : 0)
    const free = (other, j) => j === i || pictured.right + room <= other.left || other.right + room <= pictured.left
    if (placed.every(free)) placed[i] = pictured
  }
  return placed.map(({ x, bare }) => ({ x, bare }))
}
