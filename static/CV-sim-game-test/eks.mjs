import { clamp, distance } from './map.mjs'
import { forgetStreak } from './service-beats.mjs'
import { addDrink } from './sobriety.mjs'
import { pick } from './service.mjs'
export const wall = { x: -5.4, z: -3.4, y: 0.1, reach: 1.04 }

export const eksLimit = 15
export const coughLimit = 3

export function callEks(n, reason, repeat = false) {
  if (n.phase !== 'play' || n.eks) return
  n.release()
  if (n.cantus) n.cantus.open = false
  n.offer = null
  n.steady = 0
  n.combo = n.streak = 0
  forgetStreak(n)
  n.eks = {
    reason,
    repeat,
    deadline: Infinity,
    extra: null,
    active: false,
    last: n.drinks === 4,
    laughAt: Infinity,
    started: 0,
    held: false,
    tilt: 0,
    velocity: 0,
    target: 0.36,
    width: 0.16 - 0.008 * n.drinks,
    progress: 0,
    strain: 0,
    hits: 0,
    misses: 0,
    hitAt: -100,
    missAt: -100,
    knockAt: -100,
    knockPhase: 0,
  }
  n.say(n.people[0], repeat ? 'Jeszcze jeden, fuksie!' : 'Fuksie, do ściany! Eks!', 3)
  n.effect('stuk', 1)
  if (!repeat) n.note(reason + '  ·  Eks pod rapierami!', 2.6, 3)
}

// All inputs set one continuous control. Letting go lowers the mug.
// After choking, a fresh grip is required before another attempt.
export function gulp(n, held = true) {
  const e = n.eks
  if (!e?.active || e.hits === 5) return
  if (!held) e.releaseNeeded = false
  e.held = held && !e.releaseNeeded
  if (e.held && !e.repeat && !e.last && !Number.isFinite(e.deadline)) e.deadline = n.t + eksLimit
}

function choke(n, e) {
  e.misses++
  if (!e.repeat && !e.last && e.misses >= coughLimit) e.extra ??= 'Trzy razy się zakrztusiłeś!'
  e.missAt = n.t
  e.strain = 0
  e.releaseNeeded = e.held
  e.held = false
  e.velocity = -0.75
  n.effect('hiccup', 0.92)
  n.laughAtRoom = n.t + 0.17
  e.laughAt = n.laughAtRoom
  e.aside = pick([
    'Za moich czasów wystarczył jeden łyk!',
    'Fuksie, rybki tam hodujesz?',
    'Miałeś wypić, a nie się kąpać!',
    'Fuksie, krawat też spragniony?',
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
    if (distance(n.p, wall) > wall.reach) return
    e.active = true
    e.started = n.t
    n.p.goal = Math.PI / 2
    n.p.vx = n.p.vz = n.p.speed = 0
    n.p.dashUntil = 0
    n.notice = null
    n.effect('toast', 0.72)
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
  if (n.t >= e.deadline) e.extra ??= 'Minęło 15 sekund!'
  const elapsed = n.t - e.started
  // The crowd gets faster as the glass empties. The knocking is only
  // accompaniment, independent of the player's button cadence.
  e.knockPhase += dt * (1.22 + 0.8 * e.progress)
  if (e.knockPhase >= 1) {
    e.knockPhase %= 1
    e.knockAt = n.t
    n.effect('stuk', 0.45 + e.progress * 0.4)
  }
  if (n.t >= e.laughAt) {
    n.effect(e.misses % 2 ? 'laugh' : 'chuckle', 0.86)
    e.laughAt = Infinity
  }
  // An emptier mug needs a steeper angle. Breathing and the fuks's
  // unsteady arm add a small, predictable drift inside that trend.
  const wobble = 0.042 + n.drinks * 0.01
  e.target = 0.36 + 0.36 * e.progress + wobble * Math.sin(elapsed * (2.1 + n.drinks * 0.23))
  const coughing = n.t - e.missAt < 0.52
  const speed = coughing ? -0.65 : e.held ? 0.62 : -0.45
  e.velocity += (speed - e.velocity) * (1 - Math.exp(-dt * 19))
  e.tilt = clamp(e.tilt + dt * e.velocity)
  if (!e.tilt) e.velocity = 0
  if (coughing || e.releaseNeeded) return
  const error = (e.tilt - e.target) / e.width
  // A brief overshoot is recoverable. Staying above the band produces
  // one cough per grip and costs time, preserving every completed sip.
  e.strain = clamp(e.strain + dt * (error > 1 ? 4.5 : -8))
  if (e.strain >= 1) {
    choke(n, e)
    return
  }
  if (Math.abs(error) > 1) return
  e.progress = clamp(e.progress + dt * (0.25 - 0.065 * error * error))
  if (e.progress < (e.hits + 1) / 5) return
  e.hits++
  e.hitAt = n.t
  n.effect('gulp', 1)
  if (e.hits === 5) {
    e.held = false
    e.perfect = !e.misses && elapsed <= 8
    if (e.extra) {
      n.effect('laugh', 0.94)
      n.say(n.people[0], 'Od początku, fuksie!', 1.8)
      return
    }
    if (e.perfect) {
      n.ovationUntil = n.t + 2.15
      n.perfectEksAt = n.t
    } else n.cheerUntil = n.t + 1.6
    n.effect('cheer', e.perfect ? 1 : 0.65)
    n.say(n.people[0], e.perfect ? 'Brawo, fuksie!' : 'Do dna, fuksie!', 1.8)
  }
}
