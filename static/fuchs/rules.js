export const basic = {
  colors: ['#246854', '#f3d9a1', '#973f38'],
  wall: '#334941',
  hat: 1,
  house: 1,
  shield: 1,
}
export function valid(c) {
  return (
    c &&
    Array.isArray(c.colors) &&
    c.colors.length === 3 &&
    [...c.colors, c.wall].every(
      (x) => typeof x === 'string' && /^#[a-f0-9]{6}$/i.test(x),
    ) &&
    [c.house, c.hat].every((x) => [1, 2, 3, 4].includes(x)) &&
    [1, 2, 3].includes(c.shield)
  )
}
export const lanes = [-4, 0, 4]
export function start(n, mod) {
  return {
    time: mod === 1 ? 120 : 90,
    score: 0,
    combo: 0,
    miss: 0,
    mod,
    players: Array.from({ length: n }, (_, i) => ({
      x: i ? 1 : -1,
      z: 1,
      cup: -1,
      flash: 0,
      angle: Math.PI,
    })),
    orders: lanes.map((_, i) => ({ drink: i, left: 18 + i * 5 })),
  }
}
function renew(s, o) {
  o.drink = (o.drink + 1 + (s.score % 2)) % 3
  o.left =
    Math.max(9, 24 - s.score * 0.4) *
    (s.mod === 1 ? 1.5 : s.mod === 2 ? 0.65 : 1)
}
export function step(s, inputs, dt) {
  if (s.time <= 0) return
  s.time = Math.max(0, s.time - dt)
  for (const o of s.orders)
    if ((o.left -= dt) <= 0) {
      s.miss++
      s.combo = 0
      renew(s, o)
    }
  s.players.forEach((p, i) => {
    const { x = 0, z = 0, a = false } = inputs[i] || {}
    const d = Math.hypot(x, z)
    if (d) p.angle = Math.atan2(x, z)
    const speed = (dt * (s.mod === 3 ? 8 : 5.7)) / Math.max(1, d)
    p.x = Math.min(5.6, Math.max(-5.6, p.x + x * speed))
    p.z = Math.min(3, Math.max(-3, p.z + z * speed))
    p.walk = d > 0
    p.flash = Math.max(0, p.flash - dt)
    if (!a) return
    const k = lanes.findIndex((x) => Math.abs(p.x - x) < 1.55)
    if (k < 0) return
    if (p.z > 1.55) {
      p.cup = k
      p.flash = 0.3
      return
    }
    if (p.z < -1.55 && p.cup >= 0) {
      const o = s.orders[k]
      if (p.cup === o.drink) {
        s.score += 10 + Math.min(s.combo++, 10)
        renew(s, o)
        p.good = true
      } else {
        s.combo = 0
        s.miss++
        p.good = false
      }
      p.cup = -1
      p.flash = 0.55
    }
  })
}
