import { duration } from './evening.mjs'
import { distance, stopRadius } from './map.mjs'

const traySeconds = 6

// One incident on a quiet service run. The player can take the finished
// drink to its guest now, or use the same tap again with both hands full.
export function springTap(n, mug) {
  if (
    n.leakSeen || n.lastOrders || n.elapsed >= duration - 30 ||
    n.served < 4 || n.elapsed < 45 || n.patience <= 40 ||
    n.t < n.director.recoverUntil || n.director.heat >= 0.9 ||
    n.eks || n.pendingEks || n.cantus || n.singer || n.finalePending || n.story || n.block || n.roamer ||
    n.shards.length || n.puddles.length || n.kettle.phase !== 'idle' ||
    (mug.kind !== 'light' && mug.kind !== 'dark') ||
    !n.waiting.some((g) => g.order.kind === mug.kind && !!g.order.engraved === !!mug.engraved)
  ) return
  const tap = n.spout
  n.leakSeen = true
  n.leak = { tap, at: n.t, until: n.t + traySeconds, side: tap.x > 0 ? 1 : -1, overflowAt: null }
  n.note(tap.id === 'light' ? 'Cieknie kran z jasnym!' : 'Cieknie kran z ciemnym!', 2, 2)
  n.effect('tap', 1, tap)
  n.effect('nalewanie', 0.54, tap)
}

export function closeTap(n) {
  const { tap, overflowAt } = n.leak
  n.leak = null
  n.effect('tap', 1, tap)
  if (overflowAt === null) n.medals.add('Suchą stopą')
  n.note(n.puddles.some((m) => m.leak) ? 'Kran zakręcony · Wytrzyj podłogę' : 'Kran zakręcony', 1.6, 2)
}

export function tickLeak(n) {
  const leak = n.leak
  if (!leak || n.t < leak.until) return
  // Follow one side of the kitchen doorway. Keep the opposite lane and
  // the other taps accessible. A wiped patch can refill until shut-off.
  for (const [offset, z] of [[0.8, 7.62], [2.08, 8.14]]) {
    const mark = { x: offset * leak.side, z, y: 0.12, at: n.t, kind: leak.tap.id, spill: true, leak: true }
    const nearby = (o) => distance(o, mark) < 1.3
    if (distance(n.p, mark) < stopRadius || n.puddles.some(nearby) || n.shards.some(nearby)) continue
    n.puddles.push(mark)
    if (leak.overflowAt === null) {
      leak.overflowAt = n.t
      n.note('Piwo na podłodze! Zakręć kran', 2, 2)
    }
    leak.until = n.t + 5
    n.effect('splash', 1, mark)
    return
  }
  leak.until = n.t + 0.5
}
