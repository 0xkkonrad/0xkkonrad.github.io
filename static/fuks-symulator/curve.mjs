import { clamp } from './map.mjs'

// The learning curve. A night starts as plain service: pour, carry, serve,
// collect, wash. The director adds the extras one at a time, in this order,
// each once the fuks has shown this much attention to spare since the last.
// Nothing here counts mugs: a fuks who is only just keeping up stays on the
// basics, and one who is ahead of the room moves on after a few of them.
const ladder = [
  ['toast', 2.8], // a guest offers the fuks a drink
  ['catch', 0.85], // an empty mug comes sliding back along the table
  ['foam', 1], // a ticket asks for a tall or a flat head
  ['block', 0.75], // an argument closes an aisle
  ['stroll', 0.75], // a guest gets up and walks the aisle
  ['song', 1], // a guest wants to sing, then the page call
  ['round', 1.5], // a whole table orders at once
]
const rung = Object.fromEntries(ladder.map(([what], i) => [what, i]))

// The night as it was before the curve: every extra from the start and no
// spill warning. For tests, which drive one mechanic at a time.
const before = { foam: 3, block: 3 }
let plain = false
export function veteran() {
  plain = true
  leniency.spills = 0
}

export const open = (n, what) => (plain && !n.preset ? n.served >= (before[what] || 0) : n.director.rung > rung[what])

// One mug handed over by the fuks. `slack` is the director's own reading of
// it: how much of the guest's clock was left, plus timing. A mug that only
// just beat the clock earns nothing, and a boiling room (many tickets, a mess,
// thin patience) halves what a good one earns.
export function earn(n, slack) {
  const d = n.director
  if (d.rung >= ladder.length) return
  d.spare += clamp(slack + 0.5) * clamp(1.5 - d.heat)
  if (d.spare < ladder[d.rung][1]) return
  d.opened[ladder[d.rung][0]] = n.served
  d.rung++
  d.spare = 0
}

// A lost order, a broken mug, the wall: attention ran out. What is already
// open stays open, and the next extra moves further off.
export function slip(d) {
  d.spare = Math.max(0, d.spare - 1)
}

// A beer thrown over a guest at a run earns this many warnings a night from
// the Olderman. After that it is the wall, as before.
export const leniency = { spills: 1 }

export function warned(n, reason) {
  if (n.preset?.id === 'major' || n.warnings >= leniency.spills) return false
  n.warnings++
  n.say(n.people[0], 'Fuksie, uważaj! Następnym razem eks!', 3.6)
  n.note(reason + '  ·  Ostrzeżenie', 3, 3)
  n.effect('stuk', 1)
  return true
}
