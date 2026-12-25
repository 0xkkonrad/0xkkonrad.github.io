// Coordinates are shared by the brass fittings, picking and pour animation.
export const drinks = [
  { id: 'light', label: 'Jasne', x: 0, color: 0xef971a, rim: '#ffbd40', rate: 0.69, after: 0 },
  { id: 'dark', label: 'Ciemne', x: 1.16, color: 0x552015, rim: '#8b4126', rate: 0.58, after: 2 },
  { id: 'zero', label: '0,0%', x: -1.16, color: 0xe6bc4c, rim: '#44bffd', rate: 0.65, after: 4 },
  { id: 'berry', label: 'Malinowe', base: 'light', x: -2.32, color: 0xd32359, rim: '#f74478', rate: 0.94, after: 6 },
  { id: 'tea', label: 'Herbata', x: 2.32, color: 0xb85a16, rim: '#f1b85d', after: 8 },
].map((d) => ({ ...d, y: 1.58, z: 9.55, reach: 2.55 }))
export const recipes = {
  ...Object.fromEntries(drinks.map((d) => [d.id, d])),
  blend: { id: 'blend', label: 'Pół na pół', color: 0x9c461a, rim: '#b66b2b' },
  half: { id: 'half', label: '½ jasnego', color: 0xef971a, rim: '#ffbd40' },
  darkBerry: { id: 'darkBerry', label: 'Ciemne malinowe', base: 'dark', color: 0x7d1831, rim: '#8b2346' },
}
export function canCarry(hands, kind) {
  return hands.includes(null) && !hands.some((m) => m && (m.kind === 'tea' || kind === 'tea'))
}
export function alcoholic(kind) {
  return ['light', 'dark', 'berry', 'darkBerry', 'blend'].includes(kind)
}
export function riskyHand(hands, order) {
  if (!order?.soberOnly || hands.some((m) => m?.kind === 'zero')) return -1
  return hands.findIndex((m) => m && !m.engraved && !m.water && alcoholic(m.kind) && m.fill >= 0.66 && m.foam <= 0.19)
}
export function ingredient(order) {
  return order?.kind ?? null
}
// A foam preference only breaks ties between otherwise matching mugs.
export function drinkHand(hands, order, readyOnly = false) {
  if (!order) return -1
  let ready = -1,
    partial = -1
  for (let i = 0; i < hands.length; i++) {
    const mug = hands[i]
    if (!mug || mug.water || mug.kind !== order.kind || !!mug.engraved !== !!order.engraved) continue
    if (mug.fill >= 0.66 && mug.foam <= 0.19) {
      if (mug.head === order.head) return i
      if (ready < 0) ready = i
    } else partial = i
  }
  return ready >= 0 || readyOnly ? ready : partial
}
export const foamNames = { flat: 'Bez piany', tall: 'Z pianą' }

// Assign each filled mug once. First honour foam requests, then complete
// drinks, then bases still needing syrup. Never bind a mug to a guest.
export function prepPlan(n, waiting = n.waiting) {
  const available = n.hands.map((m) => (m && !m.water && m.fill >= 0.66 ? m : null))
  const plan = waiting.map(({ order }) => ({ order, hand: -1, ready: false }))
  if (!available.some(Boolean)) return plan
  for (const exact of [true, false]) {
    for (const row of plan) {
      if (row.ready || (exact && !row.order.head)) continue
      const i = available.findIndex((m) =>
        m?.kind === row.order.kind && !!m.engraved === !!row.order.engraved && (!exact || m.head === row.order.head))
      if (i < 0) continue
      row.hand = i
      row.ready = true
      available[i] = null
    }
  }
  for (const row of plan) {
    const base = recipes[row.order.kind].base
    if (row.ready || !base) continue
    const i = available.findIndex((m) => m?.kind === base && !m.engraved)
    if (i < 0) continue
    row.hand = i
    available[i] = null
  }
  return plan
}
export function syrupStep(n, plan = prepPlan(n)) {
  const pending = plan.filter((r) => !r.ready && recipes[r.order.kind].base)
  const spare = pending.find((r) => r.hand >= 0)
  if (spare) return spare
  // A single mug can still be mixed by explicitly using the syrup tap,
  // even when a second guest wants that base drink without syrup.
  for (const row of pending) {
    const i = n.hands.findIndex((m) => m?.kind === recipes[row.order.kind].base && !m.water && !m.engraved && m.fill >= 0.66)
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
// If both hands are full, keep the drink for the most urgent ticket.
export function storageHand(n) {
  const valid = (m) => m && !m.water && m.kind !== 'half' && m.fill >= 0.66 && m.foam <= 0.19
  const [a, b] = n.hands
  if (!valid(a)) return valid(b) ? 1 : -1
  if (!valid(b)) return 0
  const first = prepPlan(n).find((row) => row.ready)
  return first ? 1 - first.hand : 0
}
export function slotHint(n, slot, use) {
  const hand = storageHand(n)
  if (slot.m && n.hands.some((m) => m && (m.kind === 'tea' || slot.m.kind === 'tea'))) return 'Herbatę niesiesz osobno'
  if (slot.m && !n.hands.includes(null)) return n.slots.every((s) => s.m) ? 'Blat pełny' : 'Najpierw odłóż jeden kufel'
  if (!slot.m && hand < 0) {
    if (n.hands.some((m) => m?.foam > 0.19)) return 'Poczekaj, aż piana opadnie.'
    if (n.hands.some((m) => m?.kind === 'half')) return 'Najpierw dolej ciemnego.'
    return n.hands.some(Boolean) ? 'Dolej do zielonego pola przy kranie.' : 'Miejsce na pełny kufel'
  }
  const m = slot.m || n.hands[hand]
  const label = recipes[m.kind].label + (m.head ? ' · ' + foamNames[m.head].toLowerCase() : '')
  return (use ? use + ' · ' : '') + (slot.m ? 'Weź ' : 'Odłóż ') + label.toLowerCase()
}

export function recipeHint(n, row) {
  const { order, ready, hand } = row
  if (order.engraved) {
    if (ready) return '✓ Kufel F'
    if (n.personalMug === 'dirty') return 'F → zlew'
    if (n.personalMug && n.personalMug === n.helper.job) return 'F w zmywaniu'
    if (n.empties.includes(n.personalMug)) return 'Zbierz F'
    if (n.shards.includes(n.personalMug)) return 'Zamieć szkło'
    if (n.loose.some((o) => o.m.engraved)) return 'Podnieś F'
    return 'Kufel F'
  }
  if (order.soberOnly) return ''
  if (order.head)
    return ready && n.hands[hand].head === order.head ? '✓ ' + foamNames[order.head] : '★ ' + foamNames[order.head]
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
  ['Za moich czasów kufle były większe.', 'Albo ręce miałem mniejsze. Tak czy owak, było lepiej.'],
  ['Kiedyś to była piana, fuksie!', 'Można było na niej położyć dekiel.'],
]
const requests = {
  welecja: [
    (n) => 'Luby fuksie, ' + n + ' na dobry początek!',
    (n) => 'Fuksie, czy mógłbym prosić o ' + n + '? Zaraz tańczymy!',
    (n) => 'Dla mnie ' + n + ', proszę. Do rana jeszcze tyle zwrotek!',
    (n) => 'Jeszcze jeden walc i ' + n + ', luby fuksie!',
  ],
  polonia: [
    (n) => 'Jeśli łaska, fuksie, poproszę ' + n + '.',
    (n) => 'Będę wdzięczny za ' + n + '. Chciałbym wznieść toast!',
    (n) => 'Fuksie, dla mnie ' + n + ', jeśli można.',
  ],
  arkonia: [
    (n) => 'Dla mnie ' + n + '. O ile już podają.',
    (n) => 'Hm. Może być ' + n + ', dziękuję.',
    (n) => 'Sądzę, że ' + n + ' będzie w sam raz.',
  ],
}
export function requestLine(g, kind, opening) {
  const name = recipes[kind].label.toLowerCase()
  if (opening) return 'Luby fuksie, poprosiłbym piwo.'
  if (g.order?.head === 'tall') return 'Fuksie, ' + name + ' z porządną pianą, jeśli łaska!'
  if (g.order?.head === 'flat') return 'Luby fuksie, ' + name + '. Najlepiej bez piany!'
  if (kind === 'tea') return 'Herbatę poproszę. Gorącą!'
  if (g.rank === 'filister')
    return pick([
      'Za moich czasów piło się ' + name + '. Poproszę!',
      'No dobrze, fuksie. Poproszę ' + name + ', jak dawniej.',
    ])
  if (g.beers >= 2 && g.corporation === 'welecja')
    return 'Jeszcze ' + name + ', luby fuksie. Tylko cicho, bo znów każą mi śpiewać solo!'
  if (g.role === 'pianist') return 'Fuksie, ' + name + ' w rytmie walca!'
  return pick(requests[g.corporation])(name)
}
export function remind(g, stage) {
  if (g.order?.soberOnly) return stage === 3 ? 'Może jednak odpocznę…' : 'Czk! Przypomnisz mi, co zamawiałem?'
  if (g.rank === 'filister')
    return [
      'Dawniej kufle przychodziły same…',
      'Kiedyś człowiek zdążył i wypić, i zaśpiewać.',
      'Za moich czasów już byłoby po drugim.',
    ][stage - 1]
  const lines = {
    welecja: ['Luby fuksie, uschło mi w gardle…', 'Zaraz refren! Zdążymy, fuksie?', 'To ja tymczasem na parkiet!'],
    polonia: ['Fuksie, polecam się pamięci.', 'Czy zdążymy przed toastem?', 'Dziękuję. Może przy następnym toaście.'],
    arkonia: [
      'Hm. Mój kufel jest jeszcze w drodze?',
      'Wciąż czekam. Z pewnym zaciekawieniem.',
      'Zostawmy to na inną okazję.',
    ],
  }
  return lines[g.corporation][stage - 1]
}
export function cheers(g, kind, perfect) {
  if (kind === 'tea') return 'O, jeszcze parzy. Dziękuję!'
  if (g.rank === 'filister')
    return pick([
      'No, prawie jak dawniej.',
      'Piana jak za moich czasów! Tylko kufle mniejsze.',
      'Kiedyś piwo było lepsze. Ale podanie pierwsza klasa!',
    ])
  if (g.beers > 1 && g.corporation === 'polonia') return 'Pamiętasz, co piję, fuksie! Moje uszanowanie.'
  if (g.corporation === 'arkonia') return perfect ? 'Przyznaję, całkiem zgrabnie.' : 'Dziękuję. W sam raz.'
  if (g.corporation === 'polonia')
    return pick(['Twoje zdrowie, fuksie!', 'Z przyjemnością wzniosę toast za gospodarzy!', 'Dziękuję najserdeczniej.'])
  return perfect
    ? pick(['Kruca fuks, co za podanie!', 'Motyla noga, w samą dłoń!', 'Brawo, fuksie!'])
    : pick(['Na zdrowie!', 'Dziękuję, fuksie!', 'Wiwat! Teraz polka!', 'Oby tak dalej, fuksie!'])
}
