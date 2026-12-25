import { mug } from './physics.mjs'

export const heatSeconds = 12
export const boilSeconds = 9

export function kettleAction(n) {
  switch (n.kettle.phase) {
    case 'heating': return 'Grzeje się'
    case 'ready': return n.hands.some(Boolean) || !n.clean ? 'Wyłącz' : 'Weź herbatę'
    case 'steeped': return 'Weź herbatę'
    case 'dirty': return 'Wyczyść'
    default: return 'Wstaw wodę'
  }
}

export function teaHint(n, ready) {
  if (ready) return '✓ Gotowa'
  const k = n.kettle
  if (k.phase === 'heating') return '♨ ' + Math.max(0, Math.ceil(k.readyAt - n.t)) + ' s'
  if (k.phase === 'ready') return 'Zdejmij · ' + Math.max(0, Math.ceil(k.boilAt - n.t)) + ' s'
  if (k.phase === 'steeped') return 'Do odbioru'
  if (k.phase === 'dirty') return 'Wyczyść kuchenkę'
  return 'Wstaw wodę'
}

export function useKettle(n, tap) {
  const k = n.kettle
  if (k.phase === 'dirty') {
    n.recovery = { type: 'kettleClean', obj: tap, at: n.t, total: 3 }
    n.effect('wipe', .75, tap)
  } else if (k.phase === 'idle') {
    if (!n.waiting.some((g) => g.order.kind === 'tea')) { n.note('Brak zamówień na herbatę', 1.4); return }
    const alreadyMade = [...n.hands, ...n.slots.map((s) => s.m), ...n.loose.map((s) => s.m), n.helper.job?.m].some((m) => m?.kind === 'tea')
    if (alreadyMade) { n.note('Herbata już gotowa', 1.4); return }
    Object.assign(k, { phase: 'heating', errand: false, readyAt: n.t + heatSeconds, boilAt: n.t + heatSeconds + boilSeconds, served: n.served })
    n.effect('setdown', .85, tap)
    n.note('Woda się grzeje', 1.5)
  } else if (k.phase === 'heating') {
    n.note(teaHint(n, false), 1)
  } else {
    k.phase = 'steeped'
    if (n.hands.some(Boolean) || !n.clean || (!n.personalMug && n.clean === 1 && n.waiting.some((g) => g.order.engraved))) {
      n.note(n.hands.some(Boolean) ? 'Odłóż napoje · czajnik wyłączony' : 'Przynieś czysty kufel', 1.6)
      return
    }
    n.clean--
    n.hands[0] = { ...mug(false, .89, 'tea'), ready: true, steepedDuringService: k.errand }
    k.phase = 'idle'
    n.effect('pickup', .8, tap)
  }
}

export function tickKettle(n, tap) {
  const k = n.kettle
  if (k.phase === 'heating') {
    if (n.served > k.served) k.errand = true
    if (n.t < k.readyAt) return
    k.phase = 'ready'
    n.effect('whistle', 1, tap)
    n.note('Zdejmij czajnik!', 2, 2)
  }
  if (k.phase === 'ready' && n.t >= k.boilAt) {
    Object.assign(k, { phase: 'dirty', errand: false })
    n.effect('splash', 1, tap)
    n.note('Wykipiało! Wyczyść kuchenkę', 3, 2)
  }
}
