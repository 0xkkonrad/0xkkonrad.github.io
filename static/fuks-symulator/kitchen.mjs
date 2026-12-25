import { beginTiming, cueEntry, sweep, targetBand } from './timing.mjs'
import { mug } from './physics.mjs'
import { closeTap, springTap, tickLeak } from './tap-leak.mjs'
import { clamp, distance } from './map.mjs'
import { recipes, foamNames, prepPlan, syrupHint, syrupStep, unwantedHands } from './service.mjs'

const headTargets = { flat: 0.748, tall: 0.862 }

// The hand a tap would fill: a mug still waiting for this drink, else a free one.
export function pourHand(n, kind) {
  if (n.hands.some((m) => m?.kind === 'tea') || kind === 'tea') return -1
  let i = kind === 'dark' ? n.hands.findIndex((m) => m?.kind === 'half' || (m?.kind === 'blend' && m.fill < 0.66)) : -1
  if (i < 0)
    i = n.hands.findIndex((m) => m && !m.water && m.fill < 0.66 && (m.kind === kind || recipes[m.kind].base === kind))
  return i < 0 ? n.hands.indexOf(null) : i
}
export function fullHandsHint(n) {
  if (unwantedHands(n).length) return 'Zbędny napój → zlew'
  const partial = n.hands.find((m) => m && m.fill < 0.66)
  if (partial) {
    const kind = ['half', 'blend'].includes(partial.kind) ? 'dark' : recipes[partial.kind].base || partial.kind
    return 'Dolej → ' + recipes[kind].label
  }
  return syrupStep(n)?.hand >= 0 ? 'Dolej sok' : 'Wróć na salę'
}

export function startTap(n, tap) {
  if (n.leak?.tap === tap) return closeTap(n)
  const kind = tap.id
  const plan = prepPlan(n)
  const syrup = kind === 'berry'
  let i
  if (syrup) {
    const step = syrupStep(n, plan)
    if (!step || step.hand < 0) {
      n.note(syrupHint(n), 1.7)
      return
    }
    i = step.hand
    n.mixture = step.order.kind
  } else {
    i = pourHand(n, kind)
    if (i < 0) {
      n.note(fullHandsHint(n), 1.5)
      return
    }
  }
  const fresh = !n.hands[i]
  if (fresh) {
    const personal = !n.personalMug && plan.find((r) => r.order.engraved)
    if (personal && n.clean === 1 && personal.order.kind !== kind) {
      n.note('Ostatni kufel jest dla filistra', 1.6)
      return
    }
    if (!n.clean) {
      n.note(
        n.dirty
          ? 'Umyj kufle przy zlewie.'
          : n.empties.length
            ? 'Zbierz puste kufle ze stołów.'
            : n.shards.length
              ? 'Pozamiataj szkło.'
              : n.loose.length > 1
                ? 'Podnieś odstawione kufle.'
                : n.loose.length
                  ? 'Podnieś odstawiony kufel.'
                  : n.reserveUsed ? 'Poczekaj na puste kufle.' : 'Kredens po lewej · +2 kufle',
        1.55,
      )
      return
    }
    if (kind === 'zero' && n.prepared !== kind) {
      n.prep = { at: n.t, kind, total: 0.48 }
      n.p.goal = Math.PI
      return
    }
    if (n.prepared === kind) n.prepared = null
    n.clean--
    n.hands[i] = mug(false, 0, kind)
    if (personal && personal.order.kind === kind) {
      n.personalMug = n.hands[i]
      n.personalMug.engraved = true
    }
    if (n.clean <= 2) {
      n.effect('stuk', 1)
      n.stockAlert = n.t + 3
    }
  }
  const m = n.hands[i]
  m.mixing = m.kind === 'half' || m.kind === 'blend'
  n.pourHead = !m.engraved && m.kind === kind ? plan.find((r) => !r.ready && r.order.kind === kind && r.order.head)?.order.head : null
  n.splitPour =
    !m.engraved &&
    kind === 'light' &&
    m.kind === 'light' &&
    plan.some((r) => !r.ready && r.order.kind === 'blend') &&
    !n.hands.some((h) => h?.kind === 'half')
  n.tapKind = kind
  n.pouring = i
  // The glass fills visually once. Only releasing commits a dose, so a
  // second sweep cannot drain a half, duplicate syrup or spend another mug.
  n.pourTiming = { ...beginTiming(n), fresh, floor: syrup ? 0 : m.fill, preview: { ...m } }
  n.intro = false
  n.notice = null
  n.p.goal = Math.PI
  n.effect('tap', 0.9, tap)
  n.effect('nalewanie', 1)
}

export function pourWindow(n) {
  if (n.pouring < 0 || n.pourFix) return null
  const syrup = n.tapKind === 'berry'
  const timing = n.pourTiming
  const power = sweep((n.t - timing.at) * n.spout.rate, timing.floor)
  const split = n.splitPour
  const half = split && power < 0.595
  const full = targetBand(n, timing, power, n.tapKind, syrup ? 0.71 : 0.805)
  const first = split ? targetBand(n, timing, power, 'half', 0.46) : null
  const foamTarget = headTargets[n.pourHead] ?? null
  const foamHint = foamNames[n.pourHead] || ''
  return { ...(half ? first : full), half, split, other: half ? full : first, foamHint, foamTarget }
}
// Cancelling a hold leaves the original drink alone. A correction that has
// already started belongs to the tap and survives a pause or another press.
export function cancelTap(n) {
  if (n.pouring < 0 || n.pourFix) return
  if (n.pourTiming?.fresh) {
    if (n.hands[n.pouring].engraved) n.personalMug = null
    n.hands[n.pouring] = null
    n.clean++
  }
  n.pouring = -1
}

export function finishTap(n) {
  const shot = n.activePour
  if (!shot) return
  if (Math.abs(shot.error) <= shot.width) {
    if (shot.perfect) n.effect('pourPerfect')
    return commitPour(n, shot, false)
  }

  // Keep the selected dose (including a half or syrup) fixed on release.
  // Measure from green to the end of the rail on the missed side.
  // An overshoot has much less space on the dial than an early stop.
  const high = shot.error > 0
  const span = (high ? 1 - shot.center : shot.center) - shot.width
  const miss = clamp((Math.abs(shot.error) - shot.width) / span)
  n.pourFix = { at: n.t, total: 1.5 + Math.round(20 * miss) / 10, high, shot }
  Object.assign(n.p, { vx: 0, vz: 0, speed: 0, intendedX: 0, intendedZ: 0, dashUntil: 0 })
  n.effect(high ? 'splash' : 'stuk', 0.6)
  n.effect('pourMiss')
}

function commitPour(n, shot, corrected) {
  const i = n.pouring
  const m = n.hands[i]
  const syrup = n.tapKind === 'berry'
  n.pouring = -1
  n.pourFix = null
  if (!syrup) m.fill = corrected ? shot.center : shot.power
  m.foam = 0
  m.perfect = !corrected && shot.perfect
  m.ready = !shot.half
  m.head = !corrected && n.pourHead && Math.abs(shot.power - shot.foamTarget) <= 0.05 ? n.pourHead : null
  if (shot.half) {
    m.kind = 'half'
    n.effect('toast', 0.5)
    n.note('½ jasnego → ciemne', 1.7)
    return
  }
  if (syrup) {
    m.kind = n.mixture
    m.fill = Math.min(0.94, m.fill + 0.045)
  } else if (m.mixing) m.kind = 'blend'
  if (m.perfect) {
    n.chain()
    n.effect('perfect')
  }
  if (!syrup && syrupStep(n)?.hand === i) n.note('Dolej sok · różowy kran', 1.65)
  else if (m.head) n.note('★ ' + foamNames[m.head] + '!', 1.2)
  else if (!n.lesson && (corrected || syrup)) n.note('✓ ' + recipes[m.kind].label, 1)
  n.effect('toast', 0.32)
  if (!corrected && !n.lesson) springTap(n, m)
}
export function filling(n, dt) {
  tickLeak(n)
  if (n.prep) {
    const { at, total, kind } = n.prep
    if (distance(n.p, recipes[kind]) > recipes[kind].reach) n.prep = null
    else if (n.t >= at + total) {
      n.prep = null
      n.prepared = kind
      n.effect(kind === 'zero' ? 'cap' : 'toast', kind === 'zero' ? 1 : 0.45)
      n.note('Butelka otwarta', 1.3)
    }
  }
  if (n.pouring < 0) return
  const { preview } = n.pourTiming
  if (n.pourFix) {
    const { at, total, high, shot } = n.pourFix
    const u = clamp((n.t - at) / total)
    if (n.tapKind !== 'berry') {
      preview.fill = shot.power + (shot.center - shot.power) * u
      if (high) preview.foam = 0.44 * (1 - u)
    }
    if (u >= 1 - 1e-9) commitPour(n, shot, true)
    return
  }
  const w = n.activePour
  if (n.tapKind !== 'berry') preview.fill = Math.max(preview.fill, Math.min(0.9, w.power))
  cueEntry(n, n.pourTiming, w)
  if (distance(n.p, n.spout) > n.spout.reach) n.finishPour()
}
