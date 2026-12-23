import { forgetStreak } from './service-beats.mjs'
import { beginTiming, targetBand } from './timing.mjs'
import { mug } from './physics.mjs'
import { distance } from './map.mjs'
import { recipes, foamNames, prepPlan, syrupHint, syrupStep } from './service.mjs'

const headTargets = { flat: 0.748, tall: 0.862 }

export function startTap(n, tap) {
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
    n.dose = 0
  } else {
    i = kind === 'dark' ? n.hands.findIndex((m) => m?.kind === 'half' || (m?.kind === 'blend' && m.fill < 0.66)) : -1
    if (i < 0)
      i = n.hands.findIndex((m) => m && !m.water && m.fill < 0.66 && (m.kind === kind || recipes[m.kind].base === kind))
    if (i < 0) i = n.hands.indexOf(null)
    if (i < 0) {
      n.note(
        n.slots.some((s) => !s.m)
          ? 'Masz już dwa kufle. Odłóż jeden na blat obok soku.'
          : 'Zanieś jeden z kufli albo opróżnij go w zlewie.',
        1.5,
      )
      return
    }
  }
  if (!n.hands[i]) {
    if (!n.clean) {
      n.note(
        n.dirty
          ? 'Umyj kufle przy zlewie.'
          : n.slots.some((s) => s.m)
            ? 'Gotowe napoje czekają na blacie obok soku.'
            : n.empties.length
              ? 'Zbierz puste kufle ze stołów.'
              : n.shards.length
                ? 'Pozamiataj szkło.'
                : 'Poczekaj na puste kufle.',
        1.55,
      )
      return
    }
    if ((kind === 'milk' || kind === 'zero') && n.prepared !== kind) {
      n.prep = { at: n.t, kind, total: kind === 'milk' ? 0.78 : 0.48 }
      n.p.goal = Math.PI
      if (kind === 'milk') n.effect('shake', 0.95, tap)
      return
    }
    if (n.prepared === kind) n.prepared = null
    n.clean--
    n.hands[i] = mug(false, 0, kind)
    if (n.clean <= 2) {
      n.effect('stuk', 1)
      n.stockAlert = n.t + 3
    }
  }
  const m = n.hands[i]
  m.cued = false
  m.mixing = m.kind === 'half' || m.kind === 'blend'
  n.pourHead = m.kind === kind ? plan.find((r) => !r.ready && r.order.kind === kind && r.order.head)?.order.head : null
  n.splitPour =
    kind === 'light' &&
    m.kind === 'light' &&
    plan.some((r) => !r.ready && r.order.kind === 'blend') &&
    !n.hands.some((h) => h?.kind === 'half')
  n.tapKind = kind
  n.pouring = i
  n.pourTiming = beginTiming(n)
  n.intro = false
  n.notice = null
  n.p.goal = Math.PI
  n.effect('tap', 0.9, tap)
  n.effect('nalewanie', 1)
}

export function pourWindow(n) {
  if (n.pouring < 0) return null
  const syrup = n.tapKind === 'berry'
  const power = syrup ? n.dose : n.hands[n.pouring].fill
  const split = n.splitPour
  const half = split && power < 0.595
  const timing = (n.pourTiming ??= beginTiming(n))
  const full = targetBand(n, timing, power, n.tapKind, syrup ? 0.71 : 0.805)
  const first = split ? targetBand(n, timing, power, 'half', 0.46) : null
  const foamTarget = headTargets[n.pourHead] ?? null
  const foamHint = foamNames[n.pourHead] || ''
  return { ...(half ? first : full), half, split, other: half ? full : first, foamHint, foamTarget }
}
export function finishTap(n) {
  const shot = n.activePour,
    m = n.hands[n.pouring]
  const syrup = n.tapKind === 'berry'
  // Syrup is measured separately. Cancelling or releasing early leaves
  // the original mug intact and available to finish at the same tap.
  n.pouring = -1
  if (syrup && shot.error < -shot.width) {
    n.note('Za mało soku! Spróbuj jeszcze raz.', 1.4)
    return
  }
  m.perfect = shot.perfect
  m.ready = shot.error >= -shot.width && !shot.half
  if (shot.half && Math.abs(shot.error) <= shot.width) {
    m.kind = 'half'
    n.effect('toast', 0.5)
    n.note('Pół kufla! Teraz dolej ciemne.', 1.7)
  } else if (!m.ready) n.note('Jeszcze trochę! Dolej do zielonego pola.', 1.4)
  else {
    if (syrup) {
      m.kind = n.mixture
      m.fill = Math.min(0.94, m.fill + 0.045)
    } else if (m.mixing) m.kind = 'blend'
    if (shot.error > shot.width) {
      m.foam = 0.44
      m.fill = 0.91
      n.combo = n.streak = 0
      forgetStreak(n)
      n.effect('splash', 0.72)
      n.note(syrup ? 'Za dużo soku!' : n.tapKind === 'milk' ? 'Mleko wykipiało!' : 'Za dużo piany! Poczekaj chwilę.', 1.55)
    } else {
      m.head = n.pourHead && Math.abs(shot.power - shot.foamTarget) <= 0.05 ? n.pourHead : null
      if (m.perfect) {
        n.chain()
        n.effect('perfect')
      }
      if (syrup) n.note(recipes[m.kind].label + ' gotowe!', 1.4)
      else if (syrupStep(n)?.hand === n.hands.indexOf(m)) n.note('Teraz dolej soku przy różowym kranie.', 1.65)
      else if (m.head) n.note('★ ' + foamNames[m.head] + '!', 1.2)
      n.effect('toast', 0.32)
    }
  }
}
export function filling(n, dt) {
  if (n.prep) {
    const { at, total, kind } = n.prep
    if (distance(n.p, recipes[kind]) > recipes[kind].reach) n.prep = null
    else if (n.t >= at + total) {
      n.prep = null
      n.prepared = kind
      n.effect(kind === 'zero' ? 'cap' : 'toast', kind === 'zero' ? 1 : 0.45)
      n.note('Gotowe! Przytrzymaj, żeby nalać.', 1.3)
    }
  }
  if (n.pouring < 0) return
  const m = n.hands[n.pouring]
  const wasHalf = n.splitPour && m.fill < 0.595
  if (n.tapKind === 'berry') n.dose = Math.min(1, n.dose + dt * n.spout.rate)
  else m.fill = Math.min(1, m.fill + dt * n.spout.rate)
  const w = n.activePour
  if (!m.cued && w.error >= -w.width) {
    m.cued = true
    n.effect('ready')
  }
  if (wasHalf && !w.half) m.cued = false
  if (w.power === 1 || distance(n.p, n.spout) > n.spout.reach) n.finishPour()
}
