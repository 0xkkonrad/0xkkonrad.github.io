// The learning curve. The first mugs are plain service: pour, carry, serve,
// collect, wash. Each extra opens only once the fuks has served this many mugs,
// so nothing new lands before the basics have been tried. Tune the numbers here.
export const opens = {
  toast: 6, // a guest offers the fuks a drink
  catch: 7, // an empty mug comes sliding back along the table
  foam: 8, // a ticket asks for a tall or a flat head
  block: 9, // an argument closes an aisle
  stroll: 9, // a guest gets up and walks the aisle
  song: 11, // a guest wants to sing, then the page call
  round: 14, // a whole table orders at once
}

export const open = (n, what) => n.served >= opens[what]

// The night as it was before the curve: every extra from the start and no
// spill warning. For tests, which drive one mechanic at a time.
export function veteran() {
  Object.assign(opens, { toast: 0, catch: 0, foam: 3, block: 3, stroll: 0, song: 0, round: 0 })
  leniency.spills = 0
}

// A beer thrown over a guest at a run earns this many warnings a night from
// the Olderman. After that it is the wall, as before.
export const leniency = { spills: 1 }

export function warned(n, reason) {
  if (n.warnings >= leniency.spills) return false
  n.warnings++
  n.say(n.people[0], 'Fuksie, uważaj! Następnym razem eks!', 3.6)
  n.note(reason + '  ·  Ostrzeżenie', 3, 3)
  n.effect('stuk', 1)
  return true
}
