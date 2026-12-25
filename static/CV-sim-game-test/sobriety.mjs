import { acrossWall, distance } from './map.mjs'
import { open } from './curve.mjs'

export const soberSeconds = 105
export const toastDuration = 1.65
export const napSeconds = 10

// Offer a borrowed cup. It is separate from the eight circulating kitchen mugs.
export function inviteToast(n, g, occasion) {
  if (!g || !open(n, 'toast') || n.offer || n.drinks >= 4 || n.toasting || n.eks || n.pendingEks || n.t < n.nextToast) return
  const at = n.t + (occasion === 'song' ? 3.35 : 0)
  n.offer = { g, at, until: at + 8.5, occasion }
}

function available(n, g) {
  if (g === n.helper) return !g.eks && !g.sweep && (!g.job || g.job.returning)
  return g.present && !g.order && g.sleepUntil <= n.t && !g.blocking && !g.roaming && !g.dropped
}

export function toastTarget(n) {
  const invite = n.offer
  if (
    !invite?.spoken ||
    n.t >= invite.until ||
    n.phase !== 'play' ||
    n.eks ||
    n.pendingEks ||
    n.cantus ||
    n.recovery ||
    n.charge ||
    n.prep ||
    n.pouring >= 0 ||
    (invite.accepted ? n.hands.every(Boolean) : n.hands.some(Boolean)) ||
    n.drinks >= 4
  )
    return null
  const g = invite.g
  if (!available(n, g) || distance(n.p, g) > 2.45 || acrossWall(n.p, g)) return null
  return g
}

export function acceptToast(n, host) {
  if (n.offer?.g !== host || !available(n, host) || distance(n.p, host) > 2.45 || acrossWall(n.p, host) || n.drinks >= 4 || n.eks || n.pendingEks || n.hands.every(Boolean))
    return false
  n.toastHost = host
  n.toastAt = n.t
  n.offer = null
  n.nextToast = n.t + 25
  n.p.intendedX = n.p.intendedZ = 0
  n.p.dashUntil = 0
  n.p.vx = n.p.vz = n.p.speed = 0
  n.p.goal = Math.atan2(host.x - n.p.x, n.p.z - host.z)
  n.notice = null
  n.effect('toast', 1, host)
  n.cheerUntil = n.t + toastDuration
  return true
}

export function lowerDrink(n) {
  n.drinks = Math.max(0, n.drinks - 1)
  if (!n.drinks) n.soberTime = 0
}

export function addDrink(n, voluntary) {
  n.offer = null
  n.steady = 0
  if (!n.drinks) n.soberTime = 0
  if (voluntary) {
    n.toasts++
    if (n.drinks === 3) n.medals.add('Jeszcze jeden i idę')
  } else n.penalties++
  n.drinks++
  if (n.drinks >= 5) {
    n.phase = 'fall'
    n.lostAt = n.t
    n.lastClock = n.clock
    return
  }
  const lines = ['', 'Szybszy krok', 'Dalsze podania  ·  13 s na kolejne', 'Trudniej wyhamować', 'Jeszcze jeden i leżysz']
  n.note(lines[n.drinks], 2.4, n.drinks >= 3 ? 2 : 1)
  if (n.drinks === 2) n.effect('cheer', 0.68)
}

export function toastAfterDelivery(n, g, byHelper, perfect, table) {
  if (byHelper) {
    g.storyTold = false
    return
  }
  if (n.impairment === 4 && perfect && ++n.unsteadyPasses === 5) n.medals.add('Nie po mnie widać')
  if (!n.firstToastShown && open(n, 'toast')) {
    inviteToast(n, g, 'service')
    if (n.offer?.g === g) n.offer.first = true
  } else if (table) inviteToast(n, g, 'table')
  else if (g.storyTold) inviteToast(n, g, 'story')
  else if (perfect || n.served === 2 || n.served % 4 === 0) inviteToast(n, g, 'service')
  g.storyTold = false
}

export function toastAfterSong(n) {
  const host = n.people
    .filter((g) => available(n, g) && g.role !== 'pianist' && !acrossWall(n.p, g))
    .sort((a, b) => distance(n.p, a) - distance(n.p, b))[0]
  inviteToast(n, host, 'song')
}

const calls = {
  story: 'Za moich czasów fuks pił z nami!',
  table: 'Fuksie, wypijesz z nami?',
  song: 'Za dobry głos, fuksie!',
  service: 'A Ty, fuksie?',
  helper: 'Za nas dwóch? Póki nikt nie woła!',
}

export function tickSobriety(n, dt) {
  if (n.toastHost) {
    if (n.toasting) return
    n.toastHost = null
    addDrink(n, true)
    n.toastBonusUntil = n.t + 20
    return
  }
  if (n.offer) {
    const offer = n.offer
    const g = offer.g
    const song = n.cantus || n.singer
    // The countdown limits when to join. Let an in-time clink finish.
    const expired = n.t >= offer.until && n.recovery?.type !== 'toast'
    if (expired || n.eks || n.pendingEks || !available(n, g) || (song && offer.occasion !== 'song')) {
      if (n.recovery?.type === 'toast') n.release()
      n.offer = null
    } else if (!offer.spoken && n.t >= offer.at && !n.cantus && !n.hands.every(Boolean)) {
      offer.spoken = true
      if (offer.first) n.firstToastShown = true
      // The invitation stands as long as his words do, however late he says them.
      offer.until = Math.max(offer.until, n.t + 3.1)
      n.nextToast = n.t + 19
      if (g === n.helper) {
        g.words = calls.helper
        g.until = n.t + 3.1
      } else n.say(g, calls[offer.occasion], 3.1)
      n.effect('toast', 0.45, g)
    }
  }
  // This clock advances only during service. Adding a drink never restarts it.
  if (!n.drinks || n.eks || n.cantus || n.recovery?.type === 'sofa') return
  if (n.impairment === 2) {
    n.sweetTime += dt
    if (n.sweetTime + 1e-8 >= 180) n.medals.add('Złoty środek')
  }
  n.soberTime += dt
  if (n.soberTime + 1e-8 >= soberSeconds) {
    n.soberTime = Math.max(0, n.soberTime - soberSeconds)
    lowerDrink(n)
    if (!n.notice && !n.charge && n.pouring < 0) n.note(n.drinks ? 'Trochę mi przeszło.' : 'Wytrzeźwiałeś', 1.55)
  }
}
