import { distance, stations } from './map.mjs'
import { lowerDrink } from './sobriety.mjs'

export function householdVerb(n, type) {
  if (type === 'window') return n.windowOpen ? 'Zamknij okno' : 'Uchyl okno'
  if (type === 'mirror') return 'Przejrzyj się'
  if (type === 'cupboard') return n.reserveUsed ? 'Pusty kredens' : 'Weź dwa kufle'
  if (type === 'water') return 'Wypij wodę'
}

export function useHousehold(n, type) {
  if (!householdVerb(n, type)) return false
  if (type === 'cupboard') {
    if (!n.reserveUsed) {
      n.clean += 2
      n.effect('pickup', 1, stations.cupboard)
    }
    n.note(n.reserveUsed ? 'Kredens jest pusty' : '+2 czyste kufle', 1.5)
    n.reserveUsed = true
  } else if (type === 'window') {
    n.windowOpen = !n.windowOpen
    n.windowAt = n.t
    n.effect('setdown', .65, stations.window)
    if (n.windowOpen) n.note('Świeże powietrze', 1.5)
  } else if (type === 'mirror') {
    n.looking = true
    n.p.x = stations.mirror.x - 1.57
    n.p.z = stations.mirror.z
    n.p.goal = n.p.yaw = Math.PI / 2
    n.p.speed = n.p.vx = n.p.vz = n.p.dashUntil = 0
    n.p.intendedX = n.p.intendedZ = 0
  } else if (n.waterOffered && n.drinks >= 3) {
    lowerDrink(n)
    n.waterOffered = false
    n.waterUsed = true
    n.effect('gulp', .75)
    n.note('Woda · −1 kufel', 2)
  }
  return true
}

export function tickHousehold(n, dt, input) {
  if (input?.x || input?.forward || n.singer || n.cantus || n.eks) n.looking = false
  if (!n.waterUsed && n.drinks >= 3 && !n.helper.job && !n.helper.eks && !n.eks && !n.waterOffered) {
    n.waterOffered = true
    n.helper.waterUntil = null
    n.helper.words = 'Fuksie, mam dla ciebie wodę!'
    n.helper.until = n.t + 4
  }
  if (n.drinks < 3) n.waterOffered = false
  const w = stations.window
  if (n.windowOpen && n.drinks && distance(n.p, w) < 2.15 && !n.eks) n.soberTime += dt * 10
  // The nearest filister steps into the cross aisle, approaches the latch, then retraces his steps.
  const g = n.people[4]
  if (!n.windowWalk && n.windowOpen && n.t >= n.windowAt + 7 && g.present && !g.order && !g.glass && !g.blocking && !g.roaming && g.sleepUntil <= n.t) {
    const route = [[-2.45, g.seatZ], [-2.45, -3.15], [-5.66, -3.15], [-5.66, w.z]]
    n.windowWalk = { step: 0, route: [...route, ...route.slice(0, -1).reverse(), [g.seatX, g.seatZ]] }
    g.closingWindow = g.blocking = true
    n.say(g, 'Ale przeciąg!', 1.6)
  }
  const walk = n.windowWalk
  if (!walk) return
  const [x, z] = walk.route[walk.step]
  const dx = x - g.x, dz = z - g.z
  const d = Math.hypot(dx, dz)
  const stride = Math.min(d, dt * 1.85)
  if (d > 0) {
    g.x += dx / d * stride
    g.z += dz / d * stride
    g.walkYaw = Math.atan2(dx, dz)
  }
  g.walkSpeed = 1.85
  g.walkPhase = (g.walkPhase || 0) + stride * 4.2
  if (d > stride) return
  if (++walk.step === 4) {
    n.windowOpen = false
    n.effect('setdown', .7, w)
  }
  if (walk.step === walk.route.length) {
    n.windowWalk = null
    g.closingWindow = g.blocking = false
    g.walkSpeed = 0
  }
}
