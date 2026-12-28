import { translate } from './localize.js'
import { teaHint, secondPot } from './tea.mjs'
import { recipes, drinks, recipeHint, prepPlan, porcelainTap, porcelainBonus } from './service.mjs'
import { clamp, stations } from './map.mjs'
import { icon, iconFile, iconNames } from './icons.mjs'
import { drinkPin, fitTags } from './tags.mjs'

const $ = (id) => document.getElementById(id)
const words = (el, text) => {
  text = translate(text)
  if (el.textContent !== text) el.textContent = text
}
// Fetch every picture before the first ticket or tap tag needs it.
for (const name of iconNames) new Image().src = iconFile(name)
const cup = (d) => icon(d.id, 'cup ' + d.id)
// Stroke the cut-out itself, with a second, pale edge where it floats over the room.
const outline = (id, dark, light) => `
  <filter id="${id}" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB">
    <feMorphology in="SourceAlpha" operator="dilate" radius="${dark}" result="outer"/>
    <feFlood flood-color="#062728"/><feComposite in2="outer" operator="in" result="pine"/>
    <feMorphology in="SourceAlpha" operator="dilate" radius="${light}" result="inner"/>
    <feFlood flood-color="#fff5ce"/><feComposite in2="inner" operator="in" result="cream"/>
    <feMerge><feMergeNode in="pine"/><feMergeNode in="cream"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`
document.body.insertAdjacentHTML('beforeend', `<svg aria-hidden="true" style="position:absolute;width:0;height:0">
  <defs>${outline('drink-outline', 2.45, 1.3)}${outline('card-outline', .99, .1)}</defs>
</svg>`)
const chevron = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#ffd46a" stroke="#05282a" stroke-width="2.3" d="M1 6 12 9 23 6 12 20z"/></svg>'
const check = '<svg aria-hidden="true" viewBox="0 0 16 16"><path stroke-width="2.5" d="M3 8l3.5 3.5L13 4"/></svg>'
const star = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M12 1L15.3 8.3 23 9.1 17.4 14.6 18.9 22.3 12 18.4 5.1 22.3 6.6 14.6 1 9.1 8.7 8.3Z"/></svg>'
// Where a guest's portrait sits on the shared sheet of faces.
export const faceAt = (g) => (g.model % 5) * 25 + '% ' + (Math.floor(g.model / 5) * 100) / 3 + '%'
function portrait(g) {
  return (
    '<span class="face" style="background-position:' +
    faceAt(g) +
    '"><i class="direction" aria-hidden="true"></i></span>'
  )
}
function at(el, point) {
  el.style.left = point.x + '%'
  el.style.top = point.y + '%'
}
const runner = document.createElement('span')
runner.className = 'runnerCall'
runner.hidden = true
$('tags').append(runner)
// Reading viewport sizes between moving labels forces mobile browsers to lay
// out the page again for each label. Refresh them together on resize.
let width = innerWidth, height = innerHeight
// Keep projected bubbles below the HUD even as long recipes wrap on phones.
let rail = { left: 0, right: 0, top: 0, bottom: 0 }
const strip = $('tickets')
const pinArea = document.createElement('div')
pinArea.id = 'drinkBounds'
$('tags').append(pinArea)
let bounds
const measureStrip = new ResizeObserver(() => {
  rail = strip.getBoundingClientRect()
  bounds = pinArea.getBoundingClientRect()
  document.documentElement.style.setProperty('--ticket-bottom', Math.ceil(rail.bottom) + 'px')
})
measureStrip.observe(pinArea)
measureStrip.observe(strip)
measureStrip.observe(document.documentElement)
const safeTop = () => Math.max(rail.bottom + 6, height <= 500 ? 70 : 102)
// At the sides of the strip there is still room above the guests. Allow
// for the outline and, on the selected guest, the chevron (tiles.css).
function markerFits(point, selected, approaching) {
  const size = clamp(width * 0.023, 27, 44)
  const x = point.x * width / 100
  const half = size * (approaching ? 1 : .5) + 4
  if (x < half || x > width - half) return false
  const top = x + half < rail.left || x - half > rail.right ? rail.top : rail.bottom + 6
  return point.y * height / 100 >= top + size * (selected ? 1.7 : 1.33) + 3
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
function placeDrink(item, point, pin) {
  const { badge, edge } = item
  badge.classList.toggle('pinned', !!pin)
  badge.toggleAttribute('hidden', !pin && !point)
  if (pin) {
    if (!edge || edge.x !== pin.x) badge.style.left = pin.x + 'px'
    if (!edge || edge.y !== pin.y) badge.style.top = pin.y + 'px'
    if (!edge || edge.heading !== item.heading) badge.style.setProperty('--bearing', item.heading + 'deg')
    item.handoff?.cancel()
    item.handoff = null
    pin.heading = item.heading
  } else if (point) {
    at(badge, point)
    // Animate only the handoff. Tracking the guest stays in sync with the camera.
    if (edge && !reducedMotion.matches) {
      const dx = edge.x - point.x * width / 100
      const dy = edge.y - point.y * height / 100 + 24
      const from = Math.hypot(dx, dy) < 160 ? { translate: dx + 'px ' + dy + 'px' } : { opacity: 0 }
      item.handoff = badge.animate([from, { translate: '0px 0px', opacity: 1 }], { duration: 155, easing: 'ease-out' })
    }
  }
  item.edge = pin
}
const nap = document.createElement('span')
nap.className = 'state sleepy nap'
nap.innerHTML = '<b>Zzz</b>'
nap.hidden = true
$('tags').append(nap)
const states = new Map()
const zeroSeal = '<span class="zeroSeal" aria-label="Podaj piwo bezalkoholowe">0,0%</span>'
// Put the seal on the side opposite the speech balloon, unless it
// would cross the edge of the screen.
const callSide = (point) => (point.x > 58 ? -1 : 1)
const sealMargin = () => 5 * clamp(width * 0.011, 13, 21)
function showGuestStates(n, room) {
  const sofa = n.p.z < -6.7 && n.drinks && !n.rested && !n.cantus && !n.eks && room.project(stations.sofa, 1.4)
  nap.toggleAttribute('hidden', !sofa || (sofa.y * height) / 100 < safeTop())
  if (!nap.hidden) at(nap, sofa)
  const f = n.helper
  const speech = !n.lesson && f.until > n.t && !n.charge && !n.cantus && !n.eks && n.pouring < 0 &&
    $('serviceSignal').hidden && (f.job?.helpUntil > n.t || !(n.people[n.lastCall]?.until > n.t))
  const pos = speech && room.project(f, 2.15)
  runner.toggleAttribute('hidden', !pos || pos.y < 30 || pos.y > 77 || pos.y * height / 100 < safeTop() + 74)
  if (!runner.hidden) {
    words(runner, f.words)
    at(runner, { x: clamp(pos.x, 18, 82), y: pos.y })
  }
  for (const [g, label] of states) {
    if (n.people[g.id] !== g || (g.buzz < 2 && g.sleepUntil <= n.t)) {
      label.remove()
      states.delete(g)
    }
  }
  for (const g of n.people) {
    if (g.buzz < 2 && g.sleepUntil <= n.t) continue
    let label = states.get(g)
    if (!label) {
      label = document.createElement('span')
      label.innerHTML = '<i></i>'.repeat(6) + '<b>Zzz</b>' + zeroSeal
      $('tags').append(label)
      states.set(g, label)
    }
    const point = room.project(g, (g.sleepUntil > n.t ? 1.36 : 1.77) + (g.stand ? 0.31 : 0))
    label.toggleAttribute('hidden', !point || !!n.eks || !n.visible?.has(g.id))
    if (point) {
      const sleeping = g.sleepUntil > n.t
      let className = sleeping ? 'state sleepy' : 'state bubbles'
      if (!sleeping && g.order?.soberOnly) {
        const onLeft = callSide(point) === 1 && (point.x * width) / 100 >= sealMargin()
        className += onLeft ? ' needsZero sealLeft' : ' needsZero'
      }
      if (label.className !== className) label.className = className
      at(label, point)
    }
  }
}
// The camera is free to orbit the fuks. Positive screen angles turn clockwise.
const headingTo = (n, g) => Math.round(((Math.atan2(g.x - n.p.x, n.p.z - g.z) + n.p.orbit) * 36) / Math.PI) * 5
// A guest who wants to sing shares the rail with the orders: the same
// portrait and bearing, and a bar for how long he is still willing to wait.
let singing
function showSinger(n, room) {
  const s = n.singer
  if (singing && singing.call !== s) {
    singing.ticket.remove()
    singing.badge.remove()
    singing = null
  }
  if (!s) return
  const g = s.g
  if (!singing) {
    const ticket = document.createElement('div')
    ticket.className = 'ticket song'
    ticket.innerHTML = portrait(g) + '<div><strong>♪ Pieśń</strong><small>Woła Cię</small></div><b></b>'
    $('tickets').append(ticket)
    const badge = document.createElement('div')
    badge.className = 'badge song'
    badge.innerHTML = '<strong>♪</strong>'
    $('tags').append(badge)
    singing = { call: s, ticket, badge, arrow: ticket.querySelector('.direction'), line: ticket.querySelector('b') }
  }
  const heading = headingTo(n, g)
  if (singing.heading !== heading) {
    singing.heading = heading
    singing.arrow.style.transform = 'rotate(' + heading + 'deg)'
  }
  singing.ticket.classList.toggle('late', s.nudged)
  singing.line.style.transform = 'scaleX(' + clamp((s.until - n.t) / s.limit) + ')'
  const point = room.screenPoint(g)
  const speaking = g.until > n.t && g.id === n.lastCall
  singing.badge.toggleAttribute('hidden', !point || (point.y * height) / 100 < safeTop() + 46 || speaking || !!n.charge)
  if (!singing.badge.hidden) at(singing.badge, point)
}
const tickets = new Map()
const tags = new Map()
for (const tap of [...drinks, secondPot, stations.sink, stations.cupboard].sort((a, b) => a.x - b.x)) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'tapName'
  const cupboard = tap === stations.cupboard
  el.dataset.recipe = tap === secondPot ? 'secondPot' : cupboard ? 'cupboard' : tap.id || 'sink'
  const syrup = tap.id === 'berry'
  if (cupboard) {
    el.innerHTML = icon('shelf') + '+2'
    el.setAttribute('aria-label', 'Kredens · weź dwa czyste kufle')
  } else el.innerHTML = icon(syrup ? 'syrup' : tap.id || 'sink') + (syrup ? 'Sok' : tap.label || 'Zlew')
  el.style.setProperty('--swatch', tap.rim || '#b7e5df')
  el.hidden = true
  $('tags').append(el)
  tags.set(tap, el)
}
export function stationFor(button) {
  if (button.dataset.recipe === 'secondPot') return secondPot
  return recipes[button.dataset.recipe] || stations[button.dataset.recipe]
}
// On a short landscape screen the taps stand too close together: only the tap in use shows its picture.
const shortScreen = matchMedia('(max-height: 540px) and (orientation: landscape)')
// How far each tag reaches to the left and right of its tap, with its picture and without. The tags scale with the
// window, so a new size measures them again.
let reach = null
let tight = shortScreen.matches
addEventListener('resize', () => {
  width = innerWidth
  height = innerHeight
  tight = shortScreen.matches
  reach = null
})
document.fonts.ready.then(() => { reach = null })
function measure() {
  const all = [...tags.values()]
  const read = (bare) => {
    for (const el of all) {
      el.hidden = false
      el.classList.toggle('bare', bare)
    }
    return all.map((el) => {
      const box = el.getBoundingClientRect()
      const picture = el.firstElementChild.getBoundingClientRect()
      const middle = (box.left + box.right) / 2
      const shown = picture.width ? picture : box
      return box.width && [middle - Math.min(box.left, shown.left), Math.max(box.right, shown.right) - middle, box.height]
    })
  }
  const before = all.map((el) => el.classList.contains('bare'))
  const wide = read(false),
    bare = read(true)
  for (const [i, el] of all.entries()) el.classList.toggle('bare', before[i])
  // Nothing has a size while the HUD is not laid out. Try again on the next frame.
  if (!bare.every(Boolean)) return null
  return new Map(all.map((el, i) => [el, { wide: wide[i], bare: bare[i] }]))
}
let lastAnnouncement
const mood = $('mood'),
  moodTitle = mood.querySelector('span'),
  bar = mood.querySelector('i')
const stock = $('stock')
const clean = document.createElement('span')
clean.className = 'cleanMugs'
clean.title = 'Czyste kufle'
clean.innerHTML = icon('mugClean') + '<b></b>'
stock.append(clean)

// Each block represents one carried empty.
const returns = document.createElement('span')
returns.setAttribute('role', 'meter')
returns.setAttribute('aria-label', 'Kufle do zlewu')
returns.setAttribute('aria-valuemin', '0')
returns.setAttribute('aria-valuemax', '4')
returns.innerHTML = icon('mugDirty') + '<span>' + '<i></i>'.repeat(4) + '</span>'
const marks = returns.lastElementChild.children
stock.append(returns)

export function orders(n, room, aim) {
  showGuestStates(n, room)
  const level = Math.ceil(n.patience)
  if (mood.getAttribute('aria-valuenow') !== String(level)) {
    mood.setAttribute('aria-valuenow', level)
    bar.style.transform = 'scaleX(' + level / 100 + ')'
    mood.classList.toggle('low', level < 35)
  }
  const hit = n.patienceLoss
  const recentlyLost = hit && n.t - hit.at < 1.65 && level < hit.before
  mood.toggleAttribute('hidden', level >= 35 && !recentlyLost)
  mood.classList.toggle('hit', !!recentlyLost)
  if (recentlyLost) {
    const end = Math.ceil(hit.before) + '%'
    if (mood.style.getPropertyValue('--before') !== end) mood.style.setProperty('--before', end)
  }
  words(moodTitle, recentlyLost ? '−' + hit.cost : 'Cierpliwość')
  if (clean.lastElementChild.textContent !== String(n.clean)) {
    clean.lastElementChild.textContent = n.clean
    clean.setAttribute('aria-label', 'Czyste kufle: ' + n.clean)
  }
  if (returns.getAttribute('aria-valuenow') !== String(n.dirty)) {
    returns.hidden = !n.dirty
    returns.setAttribute('aria-valuenow', n.dirty)
    for (let i = 0; i < marks.length; i++) marks[i].classList.toggle('filled', i < n.dirty)
  }
  stock.classList.toggle('low', n.clean <= 2)
  stock.classList.toggle('alert', n.t < n.stockAlert)
  stock.classList.toggle('none', !n.clean)
  stock.toggleAttribute('hidden', n.p.z <= 5.85 && !(n.t < n.stockAlert))
  for (const [g, item] of tickets) {
    if (n.people[g.id] !== g || !g.order || item.order !== g.order) {
      item.badge.remove()
      item.ticket.remove()
      tickets.delete(g)
    }
  }
  const waiting = n.waiting
  const assigned = n.helper.job?.g
  const plan = prepPlan(n, waiting)
  // Waiting is in deadline order. All three carried drinks can turn gold,
  // but reserve edge space for just the first two missing from view.
  let firstPin, pins = 0
  const atBar = !n.afterparty && !n.eks && n.p.z > 5.85 && n.pouring < 0
  strip.classList.toggle('atBar', atBar)
  for (const [index, g] of waiting.entries()) {
    const o = g.order,
      d = recipes[o.requested ?? o.kind]
    let item = tickets.get(g)
    if (!item) {
      const ticket = document.createElement('div')
      ticket.className = 'ticket'
      ticket.innerHTML = portrait(g) + '<div>' + cup(recipes[o.kind]) + '<strong>' + d.label + '</strong><small></small></div>' +
        '<span class="orderMark" aria-hidden="true">' + check + star + '</span><b></b>'
      $('tickets').append(ticket)
      const badge = document.createElement('div')
      badge.className = 'badge'
      if (n.partner) {
        ticket.dataset.guest = g.id
        badge.dataset.guest = g.id
      }
      if (o.porcelain) {
        const label = d.label + ' w porcelanowym kuflu +' + porcelainBonus
        ticket.title = label
        ticket.setAttribute('aria-label', label)
      }
      if (o.kind === 'zero') ticket.querySelector('div').insertAdjacentHTML('beforeend', zeroSeal)
      ticket.classList.toggle('sober', o.soberOnly)
      $('tags').append(badge)
      ticket.classList.toggle('round', !!o.round)
      item = {
        ticket,
        badge,
        arrow: ticket.querySelector('.direction'),
        steps: ticket.querySelector('small'),
        order: o,
        line: ticket.querySelector('b'),
      }
      tickets.set(g, item)
    }
    const remember = o.repeat && o.level === 0 && !o.revealed
    const approaching = !!g.roaming?.angry && !g.roaming.returning
    if (item.remember !== remember || item.approaching !== approaching) {
      item.remember = remember
      item.approaching = approaching
      item.ticket.classList.toggle('memory', remember)
      item.ticket.querySelector('strong').textContent = remember ? 'To samo' : d.label
      item.badge.classList.toggle('approaching', approaching)
      const face = approaching ? '<span class="face" style="background-position:' + faceAt(g) + '"></span>' : ''
      item.badge.innerHTML = face + (remember ? '<strong>?</strong>' : cup(recipes[o.kind])) + chevron
    }
    const step = plan[index]
    const claimed = assigned === g || !!step.partner
    const cover = assigned === g && n.helper.job.helpUntil > n.t
    if (n.partner) {
      // Ticket actions target the guest or the next actual dispenser. Do
      // not expose a memory order's answer before it has been revealed.
      const half = n.hands.some(m => m?.kind === 'half' || (m?.kind === 'blend' && m.fill < .66))
      const recipe = recipes[o.kind]
      const tap = recipe.base ? (step.hand >= 0 ? 'berry' : recipe.base) :
        o.kind === 'blend' ? (half ? 'dark' : 'light') : o.kind
      if (remember || claimed || step.ready) delete item.ticket.dataset.recipe
      else if (item.ticket.dataset.recipe !== tap) item.ticket.dataset.recipe = tap
    }
    const heading = headingTo(n, cover ? n.helper : g)
    if (item.heading !== heading) {
      item.heading = heading
      item.arrow.style.transform = 'rotate(' + heading + 'deg)'
    }
    item.ticket.classList.toggle('runner', claimed || n.helper.split?.g === g)
    item.ticket.classList.toggle('cover', cover)
    let instruction
    if (claimed) instruction = cover ? 'Przejmij!' : 'W drodze'
    else if (remember) instruction = '+100 pkt'
    else if (o.kind === 'tea') {
      const earlier = plan.slice(0, index).filter(row => row.order.kind === 'tea' && !row.ready)
      instruction = teaHint(n, step.ready, earlier.length)
    } else instruction = recipeHint(n, step) || (o.round && !o.soberOnly ? 'Runda' : '')
    words(item.steps, instruction)
    const ready = step.ready && !claimed && !remember
    item.ticket.classList.toggle('ready', ready)
    item.ticket.classList.toggle('bonus', !!o.head && !claimed && (!ready || n.hands[step.hand]?.head !== o.head))
    item.ticket.classList.toggle('cue', claimed || remember || !!o.porcelain || !!o.round ||
      (o.kind === 'tea' && !step.ready && (n.kettle.phase !== 'idle' || !!n.secondKettle)))
    item.ticket.classList.toggle('needs-juice', !remember && !!d.base && !step.ready && step.hand >= 0)
    item.ticket.classList.toggle('wants-foam', !!o.head || !!o.porcelain)
    item.ticket.classList.toggle('porcelain', !!o.porcelain && !claimed)
    item.badge.classList.toggle('porcelain', !!o.porcelain)
    const selected = aim?.obj === g
    const { badge, ticket, line } = item
    ticket.classList.toggle('selected', selected)
    badge.classList.toggle('selected', selected)
    ticket.classList.toggle('draining', !!o.draining && o.level < 2)
    ticket.classList.toggle('urgent', o.level === 2)
    line.style.transform = 'scaleX(' + clamp((o.end - n.t) / o.limit) + ')'
    const point = room.screenPoint(g)
    const visible = point && markerFits(point, selected, approaching)
    const show = !claimed && !n.eks && !n.charge && n.t >= .5
    let pin
    if (show && ready && !visible && pins < 2 && bounds?.width && n.phase === 'play' && !n.afterparty) {
      pin = drinkPin(bounds, heading, height * .577, firstPin)
      // In landscape the ticket row occupies only the left part of the screen.
      if (pin.x >= rail.left - 34 && pin.x <= rail.right + 34 && pin.y < rail.bottom + 34) {
        const top = Math.min(bounds.bottom - 4, rail.bottom + 35)
        pin = drinkPin({ left: bounds.left, right: bounds.right, top, bottom: bounds.bottom }, heading, height * .577, firstPin)
      }
      firstPin ??= pin
      pins++
    }
    // The seal lives with the bubbles, even while the guest is speaking
    // or selected. Don't float a contradictory regular beer above his head.
    const speaking = g.until > n.t && g.id === n.lastCall
    placeDrink(item, show && visible && !o.soberOnly && !speaking ? point : null, pin)
  }
  showSinger(n, room)
  if (!atBar) {
    for (const el of tags.values()) el.toggleAttribute('hidden', true)
    return
  }
  reach ??= measure()
  const available = n.taps
  const top = width <= 620 ? 110 : height <= 500 ? 48 : 68
  const row = []
  for (const [tap, el] of tags) {
    const show = n.lesson
      ? (n.lessonAction === 'tap' || n.lesson.demo) && available.includes(tap)
      : tap === stations.sink || (tap === stations.cupboard && !n.reserveUsed) || available.includes(tap)
    const syrup = tap.id === 'berry'
    const twin = n.secondKettle && tap.id === 'tea'
    const pos = show && (twin ? room.project(tap, 1.95)
      : room.project({ x: tap.x + (syrup ? 0.18 : 0), z: 10.18 }, 1.06))
    const x = pos && (pos.x * width) / 100
    const aimed = aim?.obj === tap
    const form = reach?.get(el) || { wide: [0, 0, 0], bare: [0, 0, 0] }
    const plain = tight && !aimed
    el.toggleAttribute('hidden', !pos || pos.y > 92 || (pos.y * height) / 100 < top)
    // Away from short screens a tag without a picture had no room for it a frame ago.
    const was = !tight && el.classList.contains('bare')
    if (!el.hidden) {
      // Keep the kettle visible above its touch target.
      const y = tap.id === 'tea' && !twin ? Math.min(92, pos.y + 5) : pos.y
      row.push({ el, tap, x, y, ...form, aimed, plain, was })
    }
  }
  const stein = porcelainTap(n, plan)
  for (const [i, { x, bare }] of fitTags(row, width).entries()) {
    const { el, tap, y, aimed } = row[i]
    // Looking straight at the taps on a short phone can project the label
    // into the cards. Keep that tap's touch target just below their edge.
    const [left, right, tall] = bare ? row[i].bare : row[i].wide
    const below = x + right > rail.left && x - left < rail.right
    const labelY = below ? Math.max(y, (rail.bottom + 5 + tall) * 100 / height) : y
    at(el, { x: (x * 100) / width, y: labelY })
    el.classList.toggle('bare', bare)
    el.classList.toggle('selected', aimed)
    if (n.leak?.tap === tap) {
      const seconds = Math.max(1, Math.ceil(n.leak.until - n.t))
      const alert = n.leak.overflowAt === null ? seconds + ' s' : 'Zakręć'
      if (el.dataset.leak !== alert) el.dataset.leak = alert
    } else if (el.dataset.leak) delete el.dataset.leak
    el.classList.toggle('porcelain', !!stein && tap.id === stein && n.leak?.tap !== tap)
    if (tap.id === 'berry')
      el.classList.toggle(
        'needed',
        plan.some((r) => !r.ready && r.hand >= 0),
      )
  }
}

// The summons and song keypad already show the call.
export function call(n, room, summoned = false) {
  const el = $('call'),
    g = n.outside ? n.visitors?.find(guest => guest.id === n.lastCall) : n.people[n.lastCall]
  const announcingSong = n.cantus?.answer === null && g === n.cantus.caller
  if (summoned || n.eks || announcingSong || !g || g.until <= n.t || n.phase !== 'play' || !runner.hidden || !$('serviceSignal').hidden) {
    el.toggleAttribute('hidden', true)
    return
  }
  const point = room.screenPoint(g)
  const left = (g.x - n.p.x) * Math.cos(n.p.orbit) - (g.z - n.p.z) * Math.sin(n.p.orbit) < 0
  const topEdge = safeTop()
  const high = point && (point.y * height) / 100 < topEdge + 78
  const side = point ? callSide(point) : left ? -1 : 1
  const bubbleWidth = Math.min(width * 0.84, 400)
  // With a narrow viewport there may be no clear side for a high call.
  // Place those words below the guest, leaving the bubbles and face clear.
  const space = high && ((side > 0 ? 100 - point.x : point.x) * width) / 100
  const below = high && g.order?.soberOnly && (space < bubbleWidth + 36 || width - space < sealMargin())
  const margin = ((bubbleWidth / 2 + 6) * 100) / width
  let y = point
    ? Math.max(((topEdge + (high ? 49 : 15)) * 100) / height, point.y + (high ? 8 : -1))
    : Math.max(22, ((topEdge + 52) * 100) / height)
  if (below) y = Math.max(y, room.project(g, g.stand ? 1.32 : 1.01)?.y ?? point.y + 20)
  // A high call normally sits beside the guest. When the rail pushes the words
  // well below him, or a narrow screen leaves no room at his side, hang them
  // straight under him with the tail pointing back up.
  const aside = high && clamp(point.x + (side * (bubbleWidth * 0.5 + 30) * 100) / width, margin, 100 - margin)
  const pushed = high && topEdge + 49 - ((point.y + 8) * height) / 100 > 34
  const squeezed = high && (Math.abs(aside - point.x) * width) / 100 < bubbleWidth * 0.5 + 8
  const under = !below && (pushed || squeezed)
  const center = !point ? 50 : high && !below && !under ? aside : clamp(point.x, margin, 100 - margin)
  el.hidden = false
  const className = below ? 'below' : point ? (high ? (under ? 'side under' : 'side') : 'above') : 'away'
  if (el.className !== className) el.className = className
  words(el, point ? g.words : (left ? '‹  ' : '') + g.words + (left ? '' : '  ›'))
  if (lastAnnouncement !== g.until) {
    lastAnnouncement = g.until
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate([{ scale: '.78' }, { scale: '1.06', offset: 0.65 }, { scale: '1' }], { duration: 185 })
  }
  if (point)
    el.style.setProperty(
      '--tail',
      clamp(((point.x - center) * width) / 100, -bubbleWidth * 0.4, bubbleWidth * 0.4) + 'px',
    )
  at(el, { x: center, y: Math.min(y, n.cantus ? 48 : summoned ? 54 : 75) })
}
