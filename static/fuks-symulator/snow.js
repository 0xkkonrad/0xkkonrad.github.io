import { ball, group, bake } from './models.js'

// One projectile and a small burst of snow, reused on each throw.
export function snowFlight(scene) {
  const shot = group(scene)
  ball(shot, 0xf6fcff, 0, 0, 0, .165, .165, .165, true)
  bake(shot)
  const dust = group(scene)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4
    ball(dust, i % 2 ? 0xf6fcff : 0xb9e8ff, Math.cos(a) * .54, (i % 6) * .18 - .25, Math.sin(a) * .54, .056)
  }
  bake(dust)
  return (state) => {
    const s = state?.snowShot
    shot.visible = dust.visible = false
    if (!s) return
    const age = state.t - s.at
    const { x, z, guest } = s
    if (age < s.duration) {
      const u = age / s.duration
      shot.visible = true
      shot.position.set(x + (guest.x - x) * u, 1.24 + (guest.stand ? .58 : .25) * u + 4.9 * s.duration ** 2 * u * (1 - u), z + (guest.z - z) * u)
    } else {
      const u = (age - s.duration) / .42
      dust.visible = u < 1
      dust.scale.setScalar(.24 + u * 1.35)
      dust.position.set(guest.x, (guest.stand ? 1.86 : 1.54) - u * u, guest.z)
    }
  }
}
