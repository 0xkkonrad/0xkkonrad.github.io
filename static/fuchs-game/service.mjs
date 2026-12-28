// Coordinates are shared by the brass fittings, picking and pour animation.
export const drinks = [
  { id: 'light', label: 'Jasne', x: 0, color: 0xef971a, rim: '#ffbd40', rate: 0.69, after: 0 },
  { id: 'dark', label: 'Ciemne', x: 1.16, color: 0x552015, rim: '#8b4126', rate: 0.58, after: 2 },
  { id: 'zero', label: '0,0%', x: -1.42, color: 0xe6bc4c, rim: '#44bffd', rate: 0.65, after: 4 },
  { id: 'berry', label: 'Malinowe', base: 'light', x: -2.94, color: 0xd32359, rim: '#f74478', rate: 0.94, after: 6 },
  { id: 'tea', label: 'Herbata', x: 2.32, color: 0xb85a16, rim: '#f1b85d', after: 8 },
].map((d) => ({ ...d, y: 1.58, z: 9.55, reach: 2.55 }))
export const recipes = {
  ...Object.fromEntries(drinks.map((d) => [d.id, d])),
  blend: { id: 'blend', label: 'Pół na pół', color: 0x9c461a, rim: '#b66b2b' },
  half: { id: 'half', label: '½ jasnego', color: 0xef971a, rim: '#ffbd40' },
  darkBerry: { id: 'darkBerry', label: 'Ciemne malinowe', base: 'dark', color: 0x7d1831, rim: '#8b2346' },
}
export const drinkLimit = 3
export function canCarry(hands, kind) {
  return hands.includes(null) && !hands.some((m) => m && (m.kind === 'tea' || kind === 'tea'))
}
export function alcoholic(kind) {
  return ['light', 'dark', 'berry', 'darkBerry', 'blend'].includes(kind)
}
export const porcelainBonus = 100
// A fresh pour at the marked tap takes the stein. A prepared glass
// can always go straight to the guest, even after the story ends.
export function porcelainTap(n, plan) {
  if (!n.clean || n.personalMug) return null
  return plan.find(row => row.order.porcelain && (!row.ready || row.hand >= 0))?.order.kind ?? null
}
export function riskyHand(hands, order) {
  if (!order?.soberOnly || hands.some((m) => m?.kind === 'zero')) return -1
  return hands.findIndex((m) => m && alcoholic(m.kind) && m.fill >= 0.66 && m.foam <= 0.19)
}
export function ingredient(order) {
  return order?.kind ?? null
}
// Prefer the requested finish, but any full glass of the right drink works.
export function drinkHand(hands, order, readyOnly = false) {
  if (!order) return -1
  let ready = -1, partial = -1
  for (const [i, m] of hands.entries()) {
    if (!m || m.kind !== order.kind) continue
    if (m.fill < 0.66 || m.foam > 0.19) {
      partial = i
      continue
    }
    if (order.head ? m.head === order.head : !!order.porcelain === !!m.porcelain) return i
    if (ready < 0) ready = i
  }
  return ready >= 0 || readyOnly ? ready : partial
}
export const foamNames = { flat: 'Bez piany', tall: 'Z pianą' }

// Assign each filled mug once. First honour preferences, then complete
// drinks, then bases still needing syrup. Never bind a mug to a guest.
export function prepPlan(n, waiting = n.waiting) {
  // Both screens allocate the same mugs in seat order. A teammate's slot
  // is never a usable index in the local hands.
  const second = n.partner && (n.human || n.second)
  const players = !n.partner ? [n] : second ? [n.partner, n] : [n, n.partner]
  const available = players.flatMap(player => player.hands.map(m => m && m.fill >= 0.66 ? m : null))
  // The runner's mug is already promised. It needs no second copy from the bar.
  const plan = waiting.map(g => ({ order: g.order, hand: -1, ready: g === n.helper?.job?.g }))
  const claim = (row, slot, complete) => {
    if (players[Math.floor(slot / drinkLimit)] === n) row.hand = slot % drinkLimit
    else row.partner = true
    row.ready = complete
    available[slot] = null
  }
  if (n.partner) {
    for (const [seat, player] of players.entries()) {
      const charge = player.charge
      if (!charge) continue
      const row = plan[waiting.indexOf(charge.obj)]
      const slot = seat * drinkLimit + charge.hand
      if (row && available[slot]?.kind === row.order.kind) claim(row, slot, true)
    }
  }
  if (!available.some(Boolean)) return plan
  for (const preference of ['porcelain', 'head', null]) {
    for (const row of plan) {
      if (row.ready || (preference && !row.order[preference])) continue
      const i = available.findIndex((m) =>
        m?.kind === row.order.kind && (!preference || m[preference] === row.order[preference]))
      if (i < 0) continue
      claim(row, i, true)
    }
  }
  for (const row of plan) {
    const base = recipes[row.order.kind].base
    if (row.ready || !base) continue
    const i = available.findIndex((m) => m?.kind === base)
    if (i < 0) continue
    claim(row, i, false)
  }
  return plan
}
// The sink keeps each order's drink or base, including a half that can
// still be finished. A spilled tea needs a fresh brew.
export function unwantedHands(n) {
  const plan = prepPlan(n)
  const pending = plan.filter((r) => !r.ready && !r.partner && r.hand < 0)
  const unwanted = []
  for (const [i, m] of n.hands.entries()) {
    if (!m || plan.some((r) => r.hand === i)) continue
    const kind = m.kind === 'half' ? 'blend' : m.kind
    const ticket = pending.findIndex(({ order }) => order.kind === kind || recipes[order.kind].base === kind)
    if (kind === 'tea' || ticket < 0) unwanted.push(i)
    else pending.splice(ticket, 1)
  }
  return unwanted
}

export function syrupStep(n, plan = prepPlan(n)) {
  const pending = plan.filter((r) => !r.ready && !r.partner && recipes[r.order.kind].base)
  const spare = pending.find((r) => r.hand >= 0)
  if (spare) return spare
  // A single mug can still be mixed by explicitly using the syrup tap,
  // even when a second guest wants that base drink without syrup.
  for (const row of pending) {
    const i = n.hands.findIndex((m) => m?.kind === recipes[row.order.kind].base && m.fill >= 0.66)
    if (i >= 0) return { order: row.order, hand: i }
  }
  return pending[0]
}
const baseDrink = { light: 'jasnego', dark: 'ciemnego' }
export function syrupHint(n, hold = '') {
  const plan = prepPlan(n)
  const step = syrupStep(n, plan)
  if (!step) return plan.some((r) => recipes[r.order.kind].base) ? 'Sok już dolany' : 'Brak zamówień z sokiem'
  const d = recipes[step.order.kind]
  if (step.hand < 0) return 'Najpierw nalej ' + baseDrink[d.base]
  return (hold ? hold + '  ·  ' : '') + 'Sok → ' + d.label.toLowerCase()
}
export function recipeHint(n, row) {
  const { order, ready, hand } = row
  if (order.porcelain) return '+' + porcelainBonus
  if (order.soberOnly) return ''
  if (order.head)
    return ready && n.hands[hand]?.head === order.head ? '✓ ' + foamNames[order.head] : '★ ' + foamNames[order.head]
  const base = recipes[order.kind].base
  if (base) {
    if (ready) return '✓ Gotowe'
    if (hand >= 0) return 'Dolej soku'
    if (n.hands.some((m) => m?.kind === order.kind && m.fill < 0.66)) return 'Dolej ' + baseDrink[base]
    return recipes[base].label + ' → sok'
  }
  if (order.kind === 'blend') {
    if (ready) return '✓ Gotowe'
    return n.hands.some((m) => m?.kind === 'half' || (m?.kind === 'blend' && m.fill < 0.66))
      ? '½ · dolej ciemnego'
      : '½ jasnego + ciemne'
  }
  if (order.kind === 'zero') {
    const action = 'Otwórz'
    return ready ? '✓ Gotowe' : n.prepared === order.kind ? '✓ Nalej' : action + ' → nalej'
  }
  return ''
}
export const inventory = 8
export const pick = (items) => items[Math.floor(Math.random() * items.length)]
export const complaints = [
  ['Za moich czasów piwo już stało na stole…', '…a dziś człowiek musi sam podnosić rękę!'],
  ['Kiedyś to fuks znał wszystkie zwrotki.', 'A teraz? Do śpiewnika zagląda przy refrenie!'],
  ['Kiedyś na tej kwaterze śpiewali do rana.', 'Teraz ledwie dziesiąta, a już pytają o tramwaj.'],
  ['Za moich czasów kufle były większe.', 'Albo ręce mniejsze.'],
  ['Kiedyś to była piana, fuksie!', 'Można było na niej położyć dekiel.'],
]
export function requestLine(g, kind, opening) {
  const name = recipes[kind].label
  if (opening) return 'Luby fuksie, piwo!'
  if (g.order?.head === 'tall') return name + ' z pianą!'
  if (g.order?.head === 'flat') return name + ' bez piany!'
  if (kind === 'tea') return 'Gorącą, proszę!'
  if (g.rank === 'filister') return name + ', jak dawniej.'
  if (g.role === 'pianist') return name + ' w rytmie walca!'
  if (g.corporation === 'arkonia') return 'Niech będzie ' + name.toLowerCase() + '.'
  if (g.corporation === 'polonia') return name + ', jeśli łaska.'
  return name + ', fuksie!'
}
export function remind(g, stage) {
  if (g.order?.soberOnly) return stage === 3 ? 'Może jednak odpocznę…' : 'Czk! Co zamawiałem?'
  if (g.rank === 'filister') return ['Za moich czasów…', 'Już piłbym drugie!', 'Dawniej było szybciej.'][stage - 1]
  const lines = {
    welecja: ['Usycham…', 'Zaraz refren!', 'Na parkiet!'],
    polonia: ['Fuksie?', 'Zdążymy przed toastem?', 'Może następnym razem.'],
    arkonia: ['W drodze?', 'Wciąż czekam.', 'Innym razem.'],
  }
  return lines[g.corporation][stage - 1]
}
export function cheers(g, kind, perfect) {
  if (kind === 'tea') return 'O, jeszcze parzy. Dziękuję!'
  if (g.rank === 'filister')
    return pick([
      'No, prawie jak dawniej.',
      'Kufle coraz mniejsze…',
      'Podanie pierwsza klasa!',
    ])
  if (g.beers > 1 && g.corporation === 'polonia') return 'Pamiętałeś!'
  if (g.corporation === 'arkonia') return perfect ? 'Przyznaję, całkiem zgrabnie.' : 'Dziękuję. W sam raz.'
  if (g.corporation === 'polonia')
    return pick(['Twoje zdrowie, fuksie!', 'Za gospodarzy!', 'Dziękuję najserdeczniej.'])
  return perfect
    ? pick(['Kruca fuks, co za podanie!', 'Motyla noga, w samą dłoń!', 'Brawo, fuksie!'])
    : pick(['Na zdrowie!', 'Dziękuję, fuksie!', 'Wiwat! Teraz polka!', 'Oby tak dalej, fuksie!'])
}
