import { clamp, distance } from './map.mjs'
import { forgetStreak } from './service-beats.mjs'
import { addDrink } from './sobriety.mjs'
import { sweep } from './timing.mjs'
import { pick } from './service.mjs'
import { leadSeconds } from './staging.mjs'
export const wall = { x: -5.4, z: -3.4, y: 0.1, reach: 1.04 }

export const eksLimit = 15
export const coughLimit = 3
export const perfectSeconds = 10

// The room watches the last mouthful and reacts to a near miss. Keep this
// separate from normal service pressure, which decays during an eks.
export function wallIntensity(e, t) {
  if (!e?.active || e.hits === 5) return 0
  const late = clamp(1 - (e.deadline - t) / 5)
  return clamp(0.26 + e.progress * 0.62 + 0.15 * e.strain + late * 0.15 + (e.last ? 0.1 : 0))
}

// Show the change of grip before the wrist's inertia carries it past the
// moving centre. Keep the cue out of the physics so it can't steer the mug.
export function lowerMug(e) {
  const aim = e.target + 0.16 * (e.targetSpeed ?? 0)
  return e.releaseNeeded || e.tilt + 0.14 * e.velocity > aim + (e.held ? 0.032 : -0.032)
}

export function callEks(n, reason, repeat = false) {
  if (n.phase !== 'play' || n.eks) return
  n.release()
  if (n.cantus) n.cantus.open = false
  // The wall comes first. A guest who wanted to sing sits back down at no cost.
  n.offer = n.singer = null
  n.steady = 0
  n.combo = n.streak = 0
  forgetStreak(n)
  n.eks = {
    reason,
    repeat,
    lead: n.t + leadSeconds,
    deadline: Infinity,
    extra: null,
    active: false,
    last: n.drinks === 4,
    laughAt: Infinity,
    started: 0,
    firstGrip: null,
    sway: 0,
    knocks: 0,
    held: false,
    tilt: 0,
    velocity: 0,
    target: 0.34,
    width: 0.175 - 0.004 * n.drinks,
    progress: 0,
    strain: 0,
    hits: 0,
    misses: 0,
    settling: false,
    hitAt: -100,
    missAt: -100,
    knockAt: -100,
    knockPhase: 0,
  }
  n.say(n.people[0], repeat ? 'Jeszcze jeden, fuksie!' : 'Fuksie, pod ścianę! Eks!', 3)
  n.effect('stuk', 1)
  if (!repeat) n.note(reason + '  ·  Pod ścianę!', 2.6, 3)
}

// All inputs set one continuous control. Letting go lowers the mug.
// After choking, a fresh grip is required before another attempt.
export function gulp(n, held = true) {
  const e = n.eks
  if (!e?.active || e.hits === 5) return
  if (!held) e.returning = false
  if (!held && e.releaseNeeded) {
    e.releaseNeeded = false
    e.settling = true
    e.velocity = -0.5
  }
  e.held = held && !e.releaseNeeded
  if (e.held) e.settling = false
  if (e.held && e.firstGrip === null) {
    e.firstGrip = n.t
    if (!e.repeat && !e.last) e.deadline = n.t + eksLimit
  }
}

function choke(n, e) {
  e.misses++
  if (!e.repeat && !e.last && e.misses >= coughLimit) e.extra ??= 'Trzy zakrztuszenia.'
  e.missAt = n.t
  e.strain = 0
  e.rebound = e.tilt
  e.releaseNeeded = e.held
  e.held = false
  e.velocity = -0.75
  n.effect('hiccup', 0.92)
  n.laughAtRoom = n.t + 0.17
  e.laughAt = n.laughAtRoom
  e.aside = pick([
    'Za moich czasów brało się na raz.',
    'Fuksie, rybki tam hodujesz?',
    'Do ust, fuksie, do ust!',
    'Krawat już wypił. Teraz Ty.',
  ])
  e.asideUntil = n.t + 1.95
}

function finish(n, e) {
  n.eks = null
  if (e.perfect && n.drinks >= 3) n.medals.add('Klin klinem')
  addDrink(n, false)
  if (n.phase !== 'play') return
  // Only the original round can earn a second one. Both count towards the limit.
  if (e.extra) {
    callEks(n, e.extra, true)
    return
  }
  n.director.recover(n, 12, 'Po eksie')
  if (!n.waiting.length && Number.isFinite(n.next)) n.next = n.t + 3.4
  n.grace = n.t + 6
  if (e.perfect) n.patienceChange(10)
}

export function tickEks(n, dt) {
  const e = n.eks
  if (!e) return
  if (!e.active) {
    // The wall waits one tick past the beat, so the summons can hold the room first.
    if (n.t <= e.lead + 1e-9 || distance(n.p, wall) > wall.reach) return
    e.active = true
    e.started = n.t
    n.p.goal = Math.PI / 2
    n.p.vx = n.p.vz = n.p.speed = 0
    n.p.dashUntil = 0
    n.notice = null
    n.effect('toast', 0.72)
    n.effect('chuckle', e.repeat ? 0.69 : 0.46)
    n.laughAtRoom = n.t + 0.05
    return
  }
  if (e.hits === 5) {
    if (e.last && !e.landed && n.t - e.hitAt >= 0.72) {
      e.landed = true
      n.effect('stuk', 0.95)
    }
    if (n.t - e.hitAt >= 1.35) finish(n, e)
    return
  }
  if (n.t >= e.deadline) e.extra ??= 'Za długo, fuksie.'
  const pace = e.progress
  // Different tables join in. A brief break for the cough leaves room for
  // laughter, and the final drumroll has its own recorded sequence of taps.
  const coughing = n.t - e.missAt < 0.52
  const roll = e.hits === 4 && n.t - e.hitAt < 1.32
  if (roll) {
    // Match the four visible tabletop strikes to the recorded roll.
    const age = n.t - e.hitAt
    const beat = age >= 0.96 ? 0.96 : age >= 0.72 ? 0.72 : age >= 0.5 ? 0.5 : 0.2
    if (age >= beat) e.knockAt = e.hitAt + beat
  } else if (!coughing) {
    e.knockPhase += dt * (1.22 + 1.19 * pace)
    if (e.knockPhase >= 1) {
      e.knockPhase %= 1
      e.knockAt = n.t
      n.effect('knock', 0.46 + pace * 0.48, e.knocks++)
    }
  }
  if (n.t >= e.laughAt) {
    n.effect(e.misses % 2 ? 'laugh' : 'chuckle', 0.92)
    e.laughAt = Infinity
  }

  // Start wide and slow. Integrate the phase so neither the next gulp nor
  // a long pause jumps the target. It stays within reach even at four drinks.
  e.sway += dt * (1.65 + 1.48 * pace + 0.09 * n.drinks)
  const previous = e.target
  e.target = 0.34 + 0.4 * pace + (0.024 + pace * 0.071 + 0.005 * n.drinks) * Math.sin(e.sway)
  e.targetSpeed = dt ? (e.target - previous) / dt : 0
  e.width = 0.175 - 0.076 * pace - 0.004 * n.drinks
  if (e.releaseNeeded) {
    // One cough per grip. Keep the indicator alive on an overlong hold.
    // Releasing can catch it on either pass. Holding alone never scores.
    e.tilt = sweep(2 - e.rebound + (n.t - e.missAt) * 0.76)
    return
  }
  const speed = coughing ? -0.65 : e.held && !e.returning ? 0.62 + 0.09 * pace : -0.45 - 0.09 * pace
  e.velocity += (speed - e.velocity) * (1 - Math.exp(-dt * 19))
  e.tilt = clamp(e.tilt + dt * e.velocity)
  if (e.tilt === 1) {
    e.returning = true
    e.velocity = -0.7
  }
  if (!e.tilt) {
    e.returning = false
    e.velocity = 0
  }
  if (coughing) return
  const error = (e.tilt - e.target) / e.width
  // A mug let go high after a cough falls back without choking again.
  if (error <= 1) e.settling = false
  // A brief overshoot is recoverable. Staying above the band produces
  // one cough per grip and costs time, preserving every completed sip.
  e.strain = clamp(e.strain + dt * (error > 1 && !e.settling ? 4.5 : -8))
  if (e.strain >= 1) {
    choke(n, e)
    return
  }
  if (Math.abs(error) > 1) return
  e.progress = clamp(e.progress + dt * (0.149 - 0.027 * pace - 0.042 * error * error))
  if (e.progress < (e.hits + 1) / 5) return
  e.hits++
  e.hitAt = n.t
  n.effect('gulp', 1, e.hits)
  if (e.hits === 4) {
    e.knockPhase = 0
    n.effect('roll', 0.78)
  }
  if (e.hits === 5) {
    e.held = false
    e.perfect = !e.misses && n.t - e.firstGrip <= perfectSeconds
    if (e.extra) {
      n.effect('laugh', 0.94)
      n.say(n.people[0], 'Od początku, fuksie!', 1.8)
      return
    }
    // Promise only what the room pays: the fifth mug ends the night, and a full meter takes nothing.
    e.bonus = e.perfect && !e.last ? Math.round(Math.min(10, 100 - n.patience)) : 0
    if (e.perfect) {
      n.ovationUntil = n.t + 2.15
      n.perfectEksAt = n.t
      n.effect('applause', 2)
    } else n.cheerUntil = n.t + 1.6
    n.effect('cheer', e.perfect ? 1 : 0.65)
    n.say(n.people[0], e.perfect ? 'Brawo, fuksie!' : 'Do dna, fuksie!', 1.8)
  }
}
