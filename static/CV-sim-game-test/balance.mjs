import { clamp } from './map.mjs'
import { pulse, smooth } from './motion.mjs'

// Pure animation offsets. Travel and step timing still come from the physics
// model, so a theatrical recovery never steers or slows the player.
export function balance(n, m) {
  const toast = !!n.toasting
  const age = toast ? n.t - n.toastAt : -1
  const raise = toast ? pulse(age, 0, 0.34, 0.9, 0.41) : 0
  const sip = toast ? pulse(age, 0.4, 0.33, 0.38, 0.35) : 0
  const tilt = toast ? pulse(age, 0.49, 0.5, 0.08, 0.31) : 0
  const level = n.impairment || 0
  const free = toast || m.drinkTime >= 0 || m.reduced ? 0 : 1 - Math.max(m.wash, m.sweep, m.focus, m.rest, m.fall)
  const swagger = level > 0 ? free * m.stride : 0
  const bounce = level >= 2 ? swagger * (level === 2 ? 1 : 0.46) : 0
  const dodge = level === 2 ? free * (n.brushSide || 1) * pulse(n.t - (n.brushAt ?? -20), 0, 0.12, 0.04, 0.27) : 0
  const skid = level >= 3 ? n.t - (n.skidAt ?? -20) : -1
  const brake = free * (pulse(skid, 0.05, 0.17, 0.04, 0.31) - 0.47 * pulse(skid, 0.33, 0.2, 0.03, 0.31))
  const impact = free * pulse(n.t - (n.impactAt ?? -20), 0, 0.098, 0.025, 0.27)
  const sway = level === 4 ? free * Math.sin(n.t * 2.73) : 0
  // One short recovery step every few strides. Squaring the crest makes
  // the knee give way quickly, then settle without a random pose change.
  const trip = level === 4 ? swagger * Math.max(0, Math.sin(m.phase * 0.31)) ** 8 : 0
  const side = n.skidSide || 1
  const shift = Math.sin(m.phase - 0.52)
  return {
    toast,
    raise,
    sip,
    tilt,
    swagger,
    bounce,
    dodge,
    trip,
    sway,
    brake,
    side,
    lean: 0.069 * swagger * shift + 0.115 * sway + 0.218 * dodge + side * (0.157 * brake + 0.129 * trip),
    pitch: 0.054 * swagger + 0.051 * bounce - 0.218 * brake - 0.186 * trip + 0.173 * impact,
    drop: 0.065 * Math.max(0, brake) + 0.096 * trip + 0.041 * impact + 0.041 * Math.abs(dodge),
    catch: level === 2 ? free : 0,
  }
}

export function invite(n, g) {
  const offer = n.offer
  if (offer?.g === g && n.t >= offer.at && n.t < offer.until) return smooth((n.t - offer.at) / 0.28)
  return n.toasting && n.toastHost === g ? 1 - smooth((n.t - n.toastAt - 1.08) / 0.53) : 0
}

// Keep each boot on its anatomical side through a quick lateral reversal.
export function lateralPlant(side, stance, across, stroke) {
  return side * clamp(stance + 0.05 * Math.abs(across) - 0.58 * side * across * stroke, 0.111, 0.401)
}
