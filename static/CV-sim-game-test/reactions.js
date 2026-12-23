import * as T from './vendor/three.module.min.js'
import { group, ball, box, bake } from './models.js'
import { distance } from './map.mjs'
import { pulse, smooth } from './motion.mjs'
import { compose } from './viewfinder.js'
import { relics } from './relics.js'

// Transient cues belong to the actor, never the order or the simulated guest.
export function cues() {
  return {
    cup: 0,
    startle: 0,
    clear: 0,
    wring: 0,
    guard: 0,
    wipe: 0,
    offer: 0,
    sing: 0,
    gasp: 0,
    clap: 0,
    primp: 0,
    wave: 0,
    angle: 0,
    lean: 0,
    away: 0,
    innocent: 0,
  }
}
const quiet = cues()
function seated(g, n) {
  return g.present && !g.order && !g.blocking && !g.dropped && g.sleepUntil <= n.t
}
function row(g) {
  return g.id < 3 ? -2 : Math.round(g.seatX / 4)
}
function neighbour(n, g) {
  let near,
    score = Infinity
  for (const other of n.people) {
    if (g === other || !seated(other, n) || row(g) !== row(other) || other.role === 'pianist') continue
    const weight = distance(g, other) - (other.glass > n.t ? 0.95 : 0)
    if (weight < score) {
      near = other
      score = weight
    }
  }
  return near
}

// Choose one linked reaction per frame. All ages are measured against the
// event responsible for the gesture, so culling a table never restarts it.
function service(n, players, sway) {
  const t = n.t
  const eks = t - (n.perfectEksAt ?? -20)
  if (eks >= 0 && eks < 2.17 && n.people[1].present) {
    const b = players[1].beat
    b.cup = pulse(eks, 0, 0.51, 0.97, 0.66)
    b.startle = pulse(eks, 1.15, 0.075, 0.09, 0.43)
    return
  }
  if (n.eks?.active) return
  const finish = t - (n.finishAt ?? -20)
  const landing = n.landAt > n.finishAt ? n.landAt - n.finishAt : 0.29
  if (sway && finish >= 0 && finish < landing + 0.58) {
    for (const g of n.people)
      if (seated(g, n)) {
        const b = players[g.id].beat
        b.gasp = pulse(finish, 0, 0.13, Math.max(0, landing - 0.17), 0.17)
        b.clap = pulse(finish, landing, 0.135, 0.18, 0.28)
      }
    return
  }
  let soaked, served, slide, dozing
  for (const g of n.people) {
    if (g.rank === 'filister' && g.sleepUntil > t && !g.dropped && !dozing) dozing = g
    if (!seated(g, n)) continue
    if (t - g.wetAt < 2.44 && (!soaked || soaked.wetAt < g.wetAt)) soaked = g
    if (g.glass > t && (!served || served.toastAt < g.toastAt)) served = g
    if (g.slideAt != null && (!slide || slide.slideAt < g.slideAt)) slide = g
  }
  if (soaked) {
    const age = t - soaked.wetAt
    players[soaked.id].beat.wring = pulse(age, 0.72, 0.24, 0.89, 0.53)
    const near = neighbour(n, soaked)
    if (near) players[near.id].beat.guard = pulse(age, 0.32, 0.4, 1.05, 0.51)
    return
  }
  const last = t - n.catchAt
  const sliding = n.empties.find((e) => e.slide)
  if (sliding || (slide && last >= 0 && last < 0.34 && n.catchAt >= slide.slideAt)) {
    // The front of the wave follows the actual moving glass. Hold those
    // elbows up until the catch, then bring them down on the same beat.
    const source = sliding?.guest || slide
    for (const g of n.people) {
      if (g === source || !seated(g, n) || row(g) !== row(source) || g.z < source.z - 0.2) continue
      players[g.id].beat.clear = sliding ? smooth((sliding.z - g.z + 1.24) / 0.76) : 1 - smooth(last / 0.15)
    }
    return
  }
  if (dozing && n.singingUntil > 0 && t >= n.singingUntil - 0.73 && t < n.singingUntil + 0.44) {
    players[dozing.id].beat.sing = pulse(t - n.singingUntil, -0.73, 0.18, 0.53, 0.45)
    return
  }
  if (!served) return
  const age = t - served.toastAt - (served.toastFrom?.duration || 0.29)
  if (age < 0 && served.toastFrom?.long) {
    const start = served.toastFrom
    const frac = (t - served.toastAt) / start.duration
    for (const g of n.people) {
      if (g === served || !seated(g, n) || row(g) !== row(served)) continue
      const axis = served.id < 3 ? 'x' : 'z'
      const crossing = (g[axis] - start[axis]) / (served[axis] - start[axis])
      if (crossing >= 0 && crossing <= 1) players[g.id].beat.clear = pulse(frac, crossing - 0.42, 0.21, 0.23, 0.29)
    }
    return
  }
  if (age >= 0 && age < 1.6 && n.perfectRun >= 2 && served.toastFrom?.perfect) {
    const lead = row(served)
    for (const g of n.people)
      if (g !== served && seated(g, n) && !g.glass && g.applaudUntil > t) {
        const beat = age - (row(g) === lead ? 0 : 0.18)
        if (beat > 0) players[g.id].beat.clap = pulse(beat, 0, 0.085, 1.08, 0.24) * (0.55 + 0.45 * Math.cos(beat * 13.6))
      }
    return
  }
  if (t < n.singingUntil || t < n.cheerUntil || served.applaudUntil > t || (served.beers && (served.beers + served.id) % 3))
    return
  if (age > 1.3 && age < 3.86 && ![3, 8, 14, 17].includes(served.model) && !['milk', 'milkBerry'].includes(served.kind)) {
    const near = neighbour(n, served)
    if (!near) return
    players[served.id].beat.wipe = pulse(age, 1.31, 0.385, 1.39, 0.38)
    players[near.id].beat.offer = pulse(age, 1.3, 0.28, 0.34, 0.32)
    return { served, near }
  }
}

function linen(scene) {
  const froth = group(scene),
    cloth = group(scene)
  for (let i = -3; i <= 3; i++) ball(froth, 0xffefcf, i * 0.031, -Math.abs(i) * 0.005, 0, 0.031, 0.023 + (i % 3) * 0.004, 0.018)
  for (let i = 0; i < 4; i++)
    box(cloth, i === 2 ? 0xd4eae6 : 0xfff8e6, (i - 1.5) * 0.043, -0.043, 0.011 * (i % 2), 0.061, 0.24, 0.018).rotation.z =
      (i - 1.5) * 0.13
  bake(froth)
  bake(cloth)
  const palm = new T.Vector3()
  return (a, near, age) => {
    const amount = a?.beat.wipe || 0
    froth.visible = !!(a?.body.visible && amount > 0 && age < 2.95)
    cloth.visible = !!(a?.body.visible && amount > 0 && age > 1.36)
    if (froth.visible) {
      a.head.localToWorld(froth.position.set(0, -0.052, 0.321))
      a.head.getWorldQuaternion(froth.quaternion)
      froth.scale.setScalar(amount * (1 - smooth((age - 2.6) / 0.35)))
    }
    if (cloth.visible) {
      a.hand.localToWorld(cloth.position.set(0, 0.026, 0.037))
      if (near.body.visible) near.hand.localToWorld(palm.set(0, 0.026, 0.037))
      else palm.copy(near.home)
      const take = smooth((age - 1.6) / 0.49)
      cloth.position.lerp(palm, 1 - take)
      cloth.position.y += 1.13 * take * (1 - take)
      cloth.position.x += 0.053 * Math.sin(a.body.rotation.y)
      cloth.position.z += 0.053 * Math.cos(a.body.rotation.y)
      a.body.getWorldQuaternion(cloth.quaternion)
      cloth.rotation.z += 0.16 * Math.sin(age * 12)
      cloth.scale.setScalar(amount)
    }
  }
}

export function reactions(scene, players) {
  const props = relics(scene),
    napkin = linen(scene)
  let peek = 0,
    borrower
  return {
    prepare(n, camera, sway) {
      for (const player of players) Object.assign(player.beat, quiet)
      peek = 0
      borrower = null
      if (!n) return
      if (n.finder) peek = compose(n, camera, players, sway)
      else if (!n.photographing) borrower = service(n, players, sway)
    },
    finish(n, camera, frustum, sway) {
      props(n, camera, frustum, players, peek, sway)
      const g = borrower?.served
      napkin(g && players[g.id], borrower && players[borrower.near.id], g ? n.t - g.toastAt - (g.toastFrom?.duration || 0.29) : 0)
    },
  }
}
