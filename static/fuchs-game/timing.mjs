import { clamp } from './map.mjs'

// Snapshot the rhythm at the start of a hold. The helper can finish an
// errand during this action without shifting a target under the player's hand.
export function beginTiming(n) {
  const skill = clamp(n.served / 10)
  const stage = n.impairment
  return {
    at: n.t,
    stage,
    skill,
    phase: n.t * 1.73 + n.served * 2.4,
    rate: 3.65 + 2.55 * skill,
    boost: stage === 1 || stage === 2 ? 0.006 : 0,
  }
}

// Reflect the travel distance, including any overshoot between frames.
// On a top-up the needle stops at the original fill on the return trip.
export function sweep(travel, floor = 0) {
  const span = 1 - floor
  return span > 0 ? 1 - Math.abs((travel % (2 * span)) - span) : 1
}

// Re-arm on leaving green so the next pass sounds from either side.
export function cueEntry(n, timing, shot) {
  const inside = Math.abs(shot.error) <= shot.width
  if (inside && !timing.inside) n.effect('ready')
  timing.inside = inside
}

export function targetBand(n, timing, power, kind, base) {
  const { skill, phase, at, rate, boost } = timing
  const pass = kind === 'pass',
    half = kind === 'half',
    syrup = kind === 'berry'
  const amplitude = pass
    ? 0.014 + skill * 0.095
    : half
      ? 0.012 + skill * 0.038
      : syrup
        ? 0.012 + skill * 0.074
        : 0.01 + skill * (n.pourHead ? 0.022 : 0.042)
  // Stay below the speed of the needle. The full valid range fits the
  // gauge and a green hit is always a usable drink, including mixed beers.
  const wave = Math.sin(phase + rate * (n.t - at) + (half ? 1.5 : 0))
  const center = base + amplitude * wave
  const width = pass
    ? 0.19 - 0.055 * skill
    : half
      ? 0.078 - 0.013 * skill
      : syrup
        ? 0.155 - 0.04 * skill
        : n.pourHead
          ? 0.105
          : kind === 'dark'
            ? 0.106 - 0.02 * skill
            : 0.13 - 0.041 * skill
  const gold =
    (pass
      ? 0.044 - 0.015 * skill
      : half
        ? 0.03 - 0.008 * skill
        : syrup
          ? 0.037 - 0.011 * skill
          : 0.037 - 0.013 * skill) + boost
  const error = power - center
  return { power, center, width, gold, error, perfect: Math.abs(error) <= gold }
}
