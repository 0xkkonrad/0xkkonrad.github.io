import { draw } from './rules.mjs'

// A repeat is an optional shortcut. New recipes, the 0,0 lesson and table
// rounds take precedence. One memory test on the ticket rail at a time.
export function wantsRepeat(n, guest, queue, kind) {
  return (
    n.served >= 3 &&
    guest.buzz < 2 &&
    guest.kind &&
    guest.beers > 0 &&
    n.introduced.has(kind) &&
    n.introduced.has(guest.kind) &&
    n.t - guest.toastAt < 128 &&
    n.t - n.lastRepeat > 38 &&
    queue.length < 2 &&
    !queue.some((g) => g.order.repeat || g.order.soberOnly) &&
    (n.lastRepeat < 0 || draw(n, 'regular', guest.id, guest.beers) < 0.65)
  )
}

export function forgetStreak(n, nearMiss = false) {
  if (!n.perfectRun) return
  n.lostPerfectAt = n.t
  if (nearMiss && n.perfectRun >= 2) n.effect('almost')
  n.perfectRun = 0
}

export function celebratePass(n, g, byHelper, gold, order) {
  if (g.kind === 'milk' && ++n.milkCount === 5) n.medals.add('Mleczarz')
  if (byHelper) n.delegated++
  if (n.delegated >= 5) n.medals.add('Zgrany duet')
  // An errand counts when the guest gets the mug. A catch or a wash
  // never masquerades as a delivery. Don't cancel a player's streak
  // while a mug is travelling with the other fuks.
  const margin = n.served - 2 * n.delegated
  const leader = Math.sign(margin)
  if (leader && n.leader && leader !== n.leader) {
    n.helper.words = byHelper ? 'Prowadzę! Teraz Ty zmywasz!' : 'Wyprzedziłeś mnie! Jeszcze jeden i remis!'
    n.helper.until = n.t + 4.7
    n.helper.leadAt = n.t
  }
  if (leader) n.leader = leader
  if (!byHelper) {
    if (gold) {
      n.bestPerfect = Math.max(n.bestPerfect, ++n.perfectRun)
      if (n.perfectRun >= 2) {
        const table = (id) => (id < 3 ? 0 : id < 7 ? 1 : id < 13 ? 2 : 3)
        const reach = n.perfectRun >= 8 ? 4 : n.perfectRun >= 4 ? 2 : 1
        for (const guest of n.people) {
          if (guest.sleepUntil > n.t || guest.blocking || guest.order) continue
          if ((table(guest.id) - table(g.id) + 4) % 4 < reach) guest.applaudUntil = n.t + 1.65
        }
        n.effect('applause', reach)
      }
    } else forgetStreak(n, true)
  }
  const remaining = order.end - n.t
  if (!byHelper && remaining >= 0 && remaining < 0.5) {
    n.finishAt = n.t
    n.finishMargin ??= remaining
    n.slowUntil = n.t + Math.min(g.toastFrom.duration, 0.36)
    n.effect('gasp')
  }
}

export function soundCues(n, dt) {
  // Crossing tests also work on the last tick of a toast, after a large
  // frame, and with sound off. No wall-clock callbacks survive a pause.
  const passed = (when) => n.t + 1e-8 >= when && n.t - dt + 1e-8 < when
  if (passed(n.catchAt + 0.15)) n.effect('stuk', 0.85)
  if (passed(n.perfectEksAt + 1.15)) n.effect('stuk', 0.85)
  if (passed(n.landAt)) {
    n.effect('toast', 0.88)
    n.effect('applause', 2)
  }
}
