import { recipes, drinks, recipeHint, prepPlan } from './service.mjs'
import { atCounter, clamp, stations } from './map.mjs'

const $ = (id) => document.getElementById(id)
const words = (el, text) => {
  if (el.textContent !== text) el.textContent = text
}
function cup(d) {
  return '<span class="cup ' + d.id + '" style="--drink:' + d.rim + '"><i></i></span>'
}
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
// Keep projected bubbles below the HUD even as long recipes wrap on phones.
let ticketBottom = 0
const row = $('tickets')
new ResizeObserver(() => {
  ticketBottom = row.getBoundingClientRect().bottom
}).observe(row)
const safeTop = () => Math.max(ticketBottom + 6, innerHeight <= 500 ? 70 : 102)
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
const sealMargin = () => 5 * clamp(innerWidth * 0.011, 13, 21)
function showGuestStates(n, room) {
  const sofa = n.p.z < -6.7 && n.drinks && !n.rested && !n.cantus && !n.eks && room.project(stations.sofa, 1.4)
  nap.hidden = !sofa || (sofa.y * innerHeight) / 100 < safeTop()
  if (!nap.hidden) at(nap, sofa)
  const f = n.helper
  const speech = f.until > n.t && !n.charge && !n.cantus && !n.eks && n.pouring < 0 && !(n.people[n.lastCall]?.until > n.t)
  const pos = speech && room.project(f, 2.15)
  runner.hidden = !pos || pos.y < 30 || pos.y > 77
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
    label.hidden = !point || !!n.eks || !n.visible?.has(g.id)
    if (point) {
      const sleeping = g.sleepUntil > n.t
      let className = sleeping ? 'state sleepy' : 'state bubbles'
      if (!sleeping && g.order?.soberOnly) {
        const onLeft = callSide(point) === 1 && (point.x * innerWidth) / 100 >= sealMargin()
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
    ticket.innerHTML = portrait(g) + '<div><strong>Chce śpiewać</strong><small>Podejdź do niego</small></div><b></b>'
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
  singing.badge.hidden = !point || (point.y * innerHeight) / 100 < safeTop() + 46 || speaking || !!n.charge
  if (!singing.badge.hidden) at(singing.badge, point)
}
const tickets = new Map()
const tags = new Map()
for (const tap of [...drinks, stations.sink]) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'tapName'
  el.dataset.recipe = tap.id || 'sink'
  el.textContent = tap.id === 'berry' ? 'Sok' : tap.label || 'Zlew'
  el.style.setProperty('--swatch', tap.rim || '#b7e5df')
  el.hidden = true
  $('tags').append(el)
  tags.set(tap, el)
}
export function stationFor(button) {
  return recipes[button.dataset.recipe] || stations.sink
}
let previousCombo = -1,
  lastAnnouncement
const mood = $('mood'),
  moodTitle = mood.querySelector('span'),
  bar = mood.querySelector('i')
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
  mood.classList.toggle('hit', !!recentlyLost)
  if (recentlyLost) {
    const end = Math.ceil(hit.before) + '%'
    if (mood.style.getPropertyValue('--before') !== end) mood.style.setProperty('--before', end)
  }
  words(moodTitle, recentlyLost ? '−' + hit.cost : 'Cierpliwość')
  const stock = $('stock')
  const supply =
    n.clean === 0
      ? 'Brak czystych kufli'
      : n.clean === 1
        ? 'Ostatni kufel'
        : n.clean === 2
          ? '2 czyste kufle'
          : 'Czyste ' + n.clean
  const stored = n.slots.filter((s) => s.m)
  const text =
    supply + (n.dirty ? '  ·  Do zlewu ' + n.dirty + '/4' : '') + (stored.length ? '  ·  Blat ' + stored.length + '/4' : '')
  words(stock, text)
  stock.classList.toggle('low', n.clean <= 2)
  stock.classList.toggle('alert', n.t < n.stockAlert)
  stock.classList.toggle('none', !n.clean)
  const chain = $('chain')
  if (n.combo !== previousCombo) {
    chain.hidden = n.combo < 2
    chain.innerHTML = '<small>Seria ' + n.combo + '</small> ×' + n.multiplier
    if (n.combo > previousCombo && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      chain.animate([{ transform: 'scale(1.33) rotate(-8deg)' }, { transform: 'scale(1)' }], { duration: 270 })
    previousCombo = n.combo
  }
  for (const [g, item] of tickets) {
    if (n.people[g.id] !== g || !g.order || item.order !== g.order) {
      item.badge.remove()
      item.ticket.remove()
      tickets.delete(g)
    }
  }
  const waiting = n.waiting
  const plan = prepPlan(n, waiting)
  for (const [index, g] of waiting.entries()) {
    const o = g.order,
      d = recipes[o.requested ?? o.kind]
    let item = tickets.get(g)
    if (!item) {
      const ticket = document.createElement('div')
      ticket.className = 'ticket'
      ticket.innerHTML = portrait(g) + '<div>' + cup(d) + '<strong>' + d.label + '</strong><small></small></div><b></b>'
      $('tickets').append(ticket)
      const badge = document.createElement('div')
      badge.className = 'badge'
      badge.innerHTML = cup(d)
      if (o.soberOnly) {
        ticket.classList.add('sober')
        ticket.querySelector('.face').insertAdjacentHTML('beforeend', '<span class="fizz" aria-hidden="true"></span>')
        ticket.querySelector('div').insertAdjacentHTML('beforeend', zeroSeal)
      }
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
    if (item.remember !== remember) {
      item.remember = remember
      item.ticket.classList.toggle('memory', remember)
      item.ticket.querySelector('strong').textContent = remember ? 'To samo' : d.label
      item.badge.innerHTML = remember ? '<strong>?</strong>' : cup(d)
    }
    const heading = headingTo(n, g)
    if (item.heading !== heading) {
      item.heading = heading
      item.arrow.style.transform = 'rotate(' + heading + 'deg)'
    }
    const step = plan[index]
    const shelf = step.ready ? -1 : stored.findIndex((s) => s.m.kind === o.kind)
    if (shelf >= 0) stored.splice(shelf, 1)
    words(
      item.steps,
      remember
        ? '+100 pkt'
        : shelf >= 0 && !o.soberOnly
          ? 'Na blacie'
          : recipeHint(n, step) || (o.round && !o.soberOnly ? 'Runda' : ''),
    )
    item.ticket.classList.toggle('needs-juice', !remember && shelf < 0 && !!d.base && !step.ready && step.hand >= 0)
    item.ticket.classList.toggle('wants-foam', !!o.head)
    const selected = aim?.obj === g
    const { badge, ticket, line } = item
    ticket.classList.toggle('selected', selected)
    ticket.classList.toggle('draining', !!o.draining && o.level < 2)
    ticket.classList.toggle('urgent', o.level === 2)
    line.style.transform = 'scaleX(' + clamp((o.end - n.t) / o.limit) + ')'
    const point = room.screenPoint(g)
    // The seal lives with the bubbles, even while the guest is speaking
    // or selected. Don't float a contradictory regular beer above his head.
    badge.hidden =
      o.soberOnly ||
      !!n.eks ||
      !point ||
      (point.y * innerHeight) / 100 < safeTop() + 46 ||
      n.t < 0.5 ||
      selected ||
      (g.until > n.t && g.id === n.lastCall) ||
      !!n.charge
    if (!badge.hidden) at(badge, point)
  }
  showSinger(n, room)
  const available = n.taps
  for (const [tap, el] of tags) {
    const show = !n.eks && n.p.z > 5.85 && n.pouring < 0 && (tap === stations.sink || available.includes(tap))
    const syrup = tap.id === 'berry'
    const pos = show && room.project({ x: tap.x + (syrup ? 0.18 : 0), z: 10.18 }, 1.06)
    const top = innerWidth <= 620 ? 110 : innerHeight <= 500 ? 48 : 68
    el.hidden = !pos || pos.y > 92 || (pos.y * innerHeight) / 100 < top
    // Don't pull a clipped syrup tag inwards over the rightmost mug.
    const margin = (!syrup && tap.label?.length > 6 ? 3900 : 2400) / innerWidth
    if (syrup && atCounter(n.p) && pos?.x > 100 - margin) el.hidden = true
    if (!el.hidden) {
      at(el, { x: clamp(pos.x, margin, 100 - margin), y: pos.y })
      el.classList.toggle('selected', aim?.obj === tap)
      if (syrup)
        el.classList.toggle(
          'needed',
          plan.some((r) => !r.ready && r.hand >= 0),
        )
    }
  }
}

// An eks silences the bubbles, except for the call that announces it.
export function call(n, room, summoned = false) {
  const el = $('call'),
    g = n.people[n.lastCall]
  if ((n.eks && !summoned) || !g || g.until <= n.t || n.phase !== 'play') {
    el.hidden = true
    return
  }
  const point = room.screenPoint(g)
  const left = (g.x - n.p.x) * Math.cos(n.p.orbit) - (g.z - n.p.z) * Math.sin(n.p.orbit) < 0
  const topEdge = safeTop()
  const high = point && (point.y * innerHeight) / 100 < topEdge + 78
  const side = point ? callSide(point) : left ? -1 : 1
  const bubbleWidth = Math.min(innerWidth * 0.84, 400)
  // With a narrow viewport there may be no clear side for a high call.
  // Place those words below the guest, leaving the bubbles and face clear.
  const space = high && ((side > 0 ? 100 - point.x : point.x) * innerWidth) / 100
  const below = high && g.order?.soberOnly && (space < bubbleWidth + 36 || innerWidth - space < sealMargin())
  const margin = ((bubbleWidth / 2 + 6) * 100) / innerWidth
  let y = point
    ? Math.max(((topEdge + (high ? 49 : 15)) * 100) / innerHeight, point.y + (high ? 8 : -1))
    : Math.max(22, ((topEdge + 52) * 100) / innerHeight)
  if (below) y = Math.max(y, room.project(g, g.stand ? 1.32 : 1.01)?.y ?? point.y + 20)
  // A high call normally sits beside the guest. When the rail pushes the words
  // well below him, or a narrow screen leaves no room at his side, hang them
  // straight under him with the tail pointing back up.
  const aside = high && clamp(point.x + (side * (bubbleWidth * 0.5 + 30) * 100) / innerWidth, margin, 100 - margin)
  const pushed = high && topEdge + 49 - ((point.y + 8) * innerHeight) / 100 > 34
  const squeezed = high && (Math.abs(aside - point.x) * innerWidth) / 100 < bubbleWidth * 0.5 + 8
  const under = !below && (pushed || squeezed)
  const center = !point ? 50 : high && !below && !under ? aside : clamp(point.x, margin, 100 - margin)
  el.hidden = false
  el.className = below ? 'below' : point ? (high ? (under ? 'side under' : 'side') : 'above') : 'away'
  words(el, point ? g.words : (left ? '‹  ' : '') + g.words + (left ? '' : '  ›'))
  if (lastAnnouncement !== g.until) {
    lastAnnouncement = g.until
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate([{ scale: '.78' }, { scale: '1.06', offset: 0.65 }, { scale: '1' }], { duration: 185 })
  }
  if (point)
    el.style.setProperty(
      '--tail',
      clamp(((point.x - center) * innerWidth) / 100, -bubbleWidth * 0.4, bubbleWidth * 0.4) + 'px',
    )
  at(el, { x: center, y: Math.min(y, n.cantus ? 48 : summoned ? 54 : 75) })
}
