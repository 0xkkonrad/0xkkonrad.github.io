import { clamp } from './map.mjs'

// Each bundled song is exactly 18 s, including the fade. This clock runs
// independently of the audio device so muted and seeded games agree.
export const songSeconds = 18
export const breath = 0.8
export const noteSeconds = 5
export const tolerance = 0.085

export function sing(n, key, id) {
  n.finalePending = true
  n.singingUntil = n.t + songSeconds
  n.effect(key, key === 'refrain' ? 0.6 : 1, id)
}

export function tickFiducit(n, dt) {
  if (!n.fiducit) {
    if (!n.finalePending || n.t < n.singingUntil || n.eks || n.pendingEks || n.cantus || n.singer ||
        n.charge || n.pouring >= 0 || n.prep || n.recovery || n.toasting || n.pourFix) return false
    n.finalePending = false
    n.fiducit = {
      at: n.t, held: false, key: 0, pitch: 0.5, other: 0.5, voice: 0.5, together: false, matched: 0, result: null,
    }
    n.p.dashUntil = n.p.vx = n.p.vz = n.p.speed = 0
  }
  const f = n.fiducit
  const t = n.t - f.at - breath
  if (t >= noteSeconds) {
    if (f.result === null) {
      f.held = false
      f.result = Math.round(100 * clamp(f.matched / noteSeconds))
      f.points = f.result >= 60 ? 100 * n.toastBonus : 0
      n.score += f.points
      n.effect(f.points ? 'cheer' : 'chuckle')
    }
    if (t >= noteSeconds + 1.4) n.fiducit = null
    return !!n.fiducit
  }
  const age = Math.max(0, t)
  const drift = age / noteSeconds
  f.other = 0.5 + (0.13 + 0.12 * drift) * Math.sin(age * 2.4) + drift * 0.07 * Math.sin(age * 6)
  f.pitch = clamp(f.pitch + f.key * dt * 0.72)
  f.voice = clamp(f.pitch + 0.018 * n.impairment * Math.sin(age * 9))
  f.together = t >= 0 && f.held && Math.abs(f.other - f.voice) <= tolerance
  if (f.together) f.matched += dt
  return true
}
